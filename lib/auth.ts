import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";
import type { BusinessRow } from "./db-types";

export interface BusinessSession {
  userId: string;
  email: string;
  role: "owner" | "manager" | "staff";
  business: BusinessRow;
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

  const { data: membership } = await supabase
    .from("business_members")
    .select("role, businesses(*)")
    .eq("user_id", user.id)
    .order("created_at")
    .limit(1)
    .maybeSingle();

  const business = (membership?.businesses ?? null) as BusinessRow | null;
  if (!membership || !business) redirect("/login?error=no_business");

  if (business.status !== "active") redirect("/login?error=inactive");

  return {
    userId: user.id,
    email: user.email ?? "",
    role: membership.role as BusinessSession["role"],
    business,
  };
}

/** פעולות עריכה מותרות לבעלים ולמנהל בלבד (עובד עתידי מוגבל לזמינות). */
export function assertCanManage(session: BusinessSession) {
  if (session.role === "staff") {
    throw new Error("אין הרשאה לפעולה זו");
  }
}
