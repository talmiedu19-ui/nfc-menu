import "server-only";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "./supabase/server";
import { createServiceClient } from "./supabase/service";

export interface AdminSession {
  userId: string;
  email: string;
  /** לקוח בשם המנהל המחובר (כפוף ל-RLS, שמאפשר למנהל מערכת לראות הכול) */
  supabase: Awaited<ReturnType<typeof createClient>>;
}

/** האם המשתמש המחובר הוא מנהל מערכת. */
export async function isPlatformAdmin(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  return Boolean(data);
}

/**
 * נקרא בראש כל עמוד ופעולת שרת של מנהל המערכת. משתמש שאינו מנהל מקבל הפניה
 * להתחברות. כך שגם אם מישהו ידע את הכתובת או יזייף בקשה, השרת יחסום.
 */
export async function requireAdmin(): Promise<AdminSession> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  if (!(await isPlatformAdmin(supabase, user.id))) {
    redirect("/admin/login?error=forbidden");
  }
  return { userId: user.id, email: user.email ?? "", supabase };
}

/** לקוח עם הרשאות מלאות לניהול משתמשים. זמין רק אחרי requireAdmin. */
export function getServiceOrThrow() {
  const service = createServiceClient();
  if (!service) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY חסר ב-.env.local. הוא נדרש לניהול משתמשים.",
    );
  }
  return service;
}

export interface AuthUserInfo {
  id: string;
  email: string;
  fullName: string | null;
  createdAt: string;
  lastSignInAt: string | null;
  confirmed: boolean;
}

/** כל המשתמשים ב-Auth (עד 20,000). דורש הרשאת שירות. */
export async function listAuthUsers(): Promise<AuthUserInfo[]> {
  const service = getServiceOrThrow();
  const out: AuthUserInfo[] = [];
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await service.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error) throw new Error("טעינת המשתמשים נכשלה: " + error.message);
    const users: User[] = data.users;
    for (const u of users) {
      out.push({
        id: u.id,
        email: u.email ?? "",
        fullName:
          typeof u.user_metadata?.full_name === "string"
            ? u.user_metadata.full_name
            : null,
        createdAt: u.created_at,
        lastSignInAt: u.last_sign_in_at ?? null,
        confirmed: Boolean(u.email_confirmed_at),
      });
    }
    if (users.length < 1000) break;
  }
  return out;
}
