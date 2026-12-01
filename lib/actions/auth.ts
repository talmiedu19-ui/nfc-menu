"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { rateLimit } from "../rate-limit";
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

export async function loginAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!hasSupabaseEnv()) {
    return { error: "המערכת עדיין לא מחוברת לבסיס הנתונים." };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "פרטים לא תקינים" };
  }

  const ip = await clientKey();
  const byIp = rateLimit(`login:ip:${ip}`, 20, 10 * 60_000);
  const byEmail = rateLimit(`login:email:${parsed.data.email.toLowerCase()}`, 6, 10 * 60_000);
  if (!byIp.ok || !byEmail.ok) {
    const wait = Math.max(byIp.retryAfterSec, byEmail.retryAfterSec);
    return {
      error: `יותר מדי ניסיונות התחברות. אפשר לנסות שוב בעוד ${Math.ceil(wait / 60)} דקות.`,
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // הודעה זהה לכל כשל, כדי לא לחשוף אילו כתובות רשומות
    return { error: "הדוא״ל או הסיסמה שגויים" };
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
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
