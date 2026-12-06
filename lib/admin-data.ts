import "server-only";
import type { AdminSession } from "./admin";
import type { BusinessRow } from "./db-types";

export interface BusinessStats {
  business_id: string;
  items: number;
  categories: number;
  views_total: number;
  views_30d: number;
}

/** סטטיסטיקות לכל עסק, מחושבות במסד הנתונים. מחזיר מפה לפי מזהה עסק. */
export async function loadBusinessStats(
  admin: AdminSession,
): Promise<Map<string, BusinessStats>> {
  const { data, error } = await admin.supabase.rpc("admin_business_stats");
  if (error) {
    console.error("[admin] admin_business_stats failed:", error.code, error.message);
  }
  const map = new Map<string, BusinessStats>();
  for (const r of (data ?? []) as BusinessStats[]) {
    map.set(r.business_id, {
      business_id: r.business_id,
      items: Number(r.items),
      categories: Number(r.categories),
      views_total: Number(r.views_total),
      views_30d: Number(r.views_30d),
    });
  }
  return map;
}

export interface MemberRow {
  business_id: string;
  user_id: string;
  role: "owner" | "manager" | "staff";
}

export async function loadMembers(admin: AdminSession): Promise<MemberRow[]> {
  const { data } = await admin.supabase
    .from("business_members")
    .select("business_id, user_id, role")
    .order("created_at");
  return (data ?? []) as MemberRow[];
}

export async function loadAllBusinesses(admin: AdminSession): Promise<BusinessRow[]> {
  const { data } = await admin.supabase
    .from("businesses")
    .select("*")
    .order("created_at", { ascending: false });
  return (data ?? []) as BusinessRow[];
}

export const STATUS_LABELS = {
  active: "פעיל",
  suspended: "מושבת",
  frozen: "מוקפא",
} as const;

export function formatDate(iso: string | null): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("he-IL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Jerusalem",
  });
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("he-IL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jerusalem",
  });
}
