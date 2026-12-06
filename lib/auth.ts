import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isPlatformAdmin } from "./admin";
import { SUPPORT_COOKIE, UUID_RE } from "./support";
import { createClient } from "./supabase/server";
import type { BusinessRow } from "./db-types";

export interface BusinessSession {
  userId: string;
  email: string;
  role: "owner" | "manager" | "staff";
  business: BusinessRow;
  /** מנהל מערכת שנכנס לעסק במצב תמיכה (הפעולות נרשמות ביומן על שמו) */
  support: boolean;
}

/**
 * מחזיר את המשתמש המחובר והעסק שלו, או מפנה להתחברות.
 * נקרא בראש כל עמוד ופעולת שרת באזור הניהול, כי ה-middleware בודק רק שיש סשן.
 * ההרשאה האמיתית נאכפת גם ב-RLS, כך שגם עקיפה של הבדיקה הזו לא חושפת עסק אחר.
 */
export async function requireBusiness(): Promise<BusinessSession> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // מצב תמיכה: מנהל מערכת שבחר להיכנס לעסק. ה-cookie לא מספיק לבדו,
  // ההרשאה נבדקת מחדש בכל בקשה מול platform_admins.
  const supportId = (await cookies()).get(SUPPORT_COOKIE)?.value;
  const admin = await isPlatformAdmin(supabase, user.id);
  if (admin && supportId && UUID_RE.test(supportId)) {
    const { data: supported } = await supabase
      .from("businesses")
      .select("*")
      .eq("id", supportId)
      .maybeSingle();
    if (supported) {
      return {
        userId: user.id,
        email: user.email ?? "",
        role: "owner",
        business: supported as BusinessRow,
        support: true,
      };
    }
  }

  // שתי שאילתות פשוטות במקום join, כדי לקבל שגיאה ברורה בכל שלב
  const { data: membership, error: memberError } = await supabase
    .from("business_members")
    .select("role, business_id")
    .eq("user_id", user.id)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (memberError) {
    console.error("[auth] business_members query failed:", memberError.code, memberError.message);
  }
  if (!membership) {
    // מנהל מערכת בלי עסק משלו שייך לממשק הניהול, לא לדשבורד של עסק
    if (admin) redirect("/admin");
    console.error("[auth] no membership row visible for user", user.id);
    redirect("/login?error=no_business");
  }

  const { data: businessData, error: businessError } = await supabase
    .from("businesses")
    .select("*")
    .eq("id", membership.business_id)
    .maybeSingle();
  if (businessError) {
    console.error("[auth] businesses query failed:", businessError.code, businessError.message);
  }
  const business = (businessData ?? null) as BusinessRow | null;
  if (!business) {
    console.error("[auth] business not visible for membership", membership.business_id);
    redirect("/login?error=no_business");
  }

  if (business.status !== "active") redirect("/login?error=inactive");

  return {
    userId: user.id,
    email: user.email ?? "",
    role: membership.role as BusinessSession["role"],
    business,
    support: false,
  };
}

/** פעולות עריכה מותרות לבעלים ולמנהל בלבד (עובד עתידי מוגבל לזמינות). */
export function assertCanManage(session: BusinessSession) {
  if (session.role === "staff") {
    throw new Error("אין הרשאה לפעולה זו");
  }
}
