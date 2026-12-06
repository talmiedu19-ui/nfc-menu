"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { rateLimit } from "../rate-limit";
import { safeNextPath } from "../slug";
import { SUPPORT_COOKIE } from "../support";
import { hasSupabaseEnv } from "../supabase/env";
import { createClient } from "../supabase/server";

export interface FormState {
  error?: string;
  message?: string;
}

const loginSchema = z.object({
  email: z.string().trim().email("כתובת דוא״ל לא תקינה"),
  password: z.string().min(1, "יש להזין סיסמה"),
});

async function clientKey(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    h.get("x-real-ip") ??
    "unknown"
  );
}

type Authenticated =
  | { ok: true; supabase: Awaited<ReturnType<typeof createClient>> }
  | { ok: false; error: string };

/** התחברות בסיסמה עם ולידציה, הגבלת קצב ודיווח מדויק על סוג הכשל. */
async function authenticate(
  formData: FormData,
  scope: "login" | "admin",
): Promise<Authenticated> {
  if (!hasSupabaseEnv()) {
    return { ok: false, error: "המערכת עדיין לא מחוברת לבסיס הנתונים." };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "פרטים לא תקינים" };
  }

  // כניסת מנהל מערכת מוגבלת בצורה הדוקה יותר
  const maxPerEmail = scope === "admin" ? 5 : 6;
  const ip = await clientKey();
  const byIp = rateLimit(`${scope}:ip:${ip}`, 20, 10 * 60_000);
  const byEmail = rateLimit(
    `${scope}:email:${parsed.data.email.toLowerCase()}`,
    maxPerEmail,
    10 * 60_000,
  );
  if (!byIp.ok || !byEmail.ok) {
    const wait = Math.max(byIp.retryAfterSec, byEmail.retryAfterSec);
    return {
      ok: false,
      error: `יותר מדי ניסיונות התחברות. אפשר לנסות שוב בעוד ${Math.ceil(wait / 60)} דקות.`,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // הסיבה האמיתית נרשמת בלוג השרת (הטרמינל), כדי שאפשר יהיה לאבחן.
    console.error(`[${scope}] signInWithPassword failed:`, error.code, error.status, error.message);

    if (error.code === "email_not_confirmed") {
      return { ok: false, error: "הדוא״ל טרם אושר. ב-Supabase יש לאשר את המשתמש (Auto Confirm)." };
    }
    if (error.code === "invalid_credentials") {
      // הודעה זהה לכל כשל בפרטים, כדי לא לחשוף אילו כתובות רשומות
      return { ok: false, error: "הדוא״ל או הסיסמה שגויים" };
    }
    // כל שאר הכשלים הם בעיית הגדרה או חיבור, לא טעות של המשתמש
    return {
      ok: false,
      error: `בעיית חיבור לשרת ההתחברות (${error.code ?? error.status ?? "שגיאה"}). בדקו את הגדרות Supabase ב-.env.local.`,
    };
  }
  return { ok: true, supabase };
}

/** עוגיה קצרת חיים שמסמנת ללשונית הנוכחית שההתחברות הייתה בה (ראו TabGuard). */
async function markFreshLogin() {
  (await cookies()).set("fresh_login", "1", {
    maxAge: 60,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    httpOnly: false,
  });
}

export async function loginAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await authenticate(formData, "login");
  if (!result.ok) return { error: result.error };

  await markFreshLogin();
  // חזרה לקישור שהמשתמש ניסה לפתוח לפני ההזדהות (רק כתובת פנימית ומאומתת)
  redirect(safeNextPath(formData.get("next")) ?? "/dashboard");
}

/** כניסת מנהל מערכת: אותו סשן, אבל נדרש שורה ב-platform_admins. */
export async function adminLoginAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await authenticate(formData, "admin");
  if (!result.ok) return { error: result.error };

  const {
    data: { user },
  } = await result.supabase.auth.getUser();
  const { data: admin } = user
    ? await result.supabase
        .from("platform_admins")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle()
    : { data: null };

  if (!admin) {
    // לא חושפים אם זה משתמש תקין בלי הרשאה, ומנתקים אותו מיד
    await result.supabase.auth.signOut();
    return { error: "אין הרשאת ניהול למשתמש הזה" };
  }

  await markFreshLogin();
  redirect(safeNextPath(formData.get("next")) ?? "/admin");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  (await cookies()).delete(SUPPORT_COOKIE); // מצב תמיכה לא שורד התנתקות
  (await cookies()).delete("fresh_login");
  redirect("/login");
}

const emailSchema = z.object({
  email: z.string().trim().email("כתובת דוא״ל לא תקינה"),
});

export async function requestPasswordResetAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!hasSupabaseEnv()) {
    return { error: "המערכת עדיין לא מחוברת לבסיס הנתונים." };
  }

  const parsed = emailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "פרטים לא תקינים" };
  }

  const ip = await clientKey();
  const limited = rateLimit(`reset:${ip}`, 5, 15 * 60_000);
  if (!limited.ok) {
    return { error: "יותר מדי בקשות. אפשר לנסות שוב בעוד כמה דקות." };
  }

  const h = await headers();
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL ?? h.get("origin") ?? "http://localhost:3000";

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });

  // תשובה זהה בין אם הכתובת קיימת ובין אם לא
  return {
    message: "אם הכתובת רשומה במערכת, נשלח אליה קישור לאיפוס הסיסמה.",
  };
}

const newPasswordSchema = z
  .object({
    password: z.string().min(8, "הסיסמה חייבת להכיל לפחות 8 תווים"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "הסיסמאות אינן זהות",
    path: ["confirm"],
  });

export async function setNewPasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!hasSupabaseEnv()) {
    return { error: "המערכת עדיין לא מחוברת לבסיס הנתונים." };
  }

  const parsed = newPasswordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "פרטים לא תקינים" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "הקישור פג תוקף. יש לבקש קישור חדש." };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) return { error: "לא הצלחנו לעדכן את הסיסמה. נסה שוב." };

  redirect("/dashboard");
}
