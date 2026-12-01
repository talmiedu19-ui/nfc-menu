import { demoBusinesses, getDemoCategories } from "./demo-data";
import type { BusinessRow } from "./db-types";
import { loadMenu } from "./menu-queries";
import { hasSupabaseEnv } from "./supabase/env";
import { createPublicClient } from "./supabase/public";
import { createServiceClient } from "./supabase/service";
import type { MenuLookupResult } from "./types";

/**
 * נקודת הכניסה היחידה של התפריט הציבורי לנתונים.
 * כשמשתני Supabase מוגדרים היא קוראת מבסיס הנתונים, אחרת מחזירה נתוני דמה
 * (כך אפשר להריץ את העיצוב מקומית בלי חשבון).
 */
export async function getPublicMenu(slug: string): Promise<MenuLookupResult> {
  if (!hasSupabaseEnv()) return getDemoMenu(slug);

  const anon = createPublicClient();

  const { data: business } = await anon
    .from("businesses")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (business) {
    const menu = await loadMenu(anon, business as BusinessRow);
    return { kind: "ok", menu };
  }

  // כינוי ישן של כתובת: הפניה לכתובת הנוכחית
  const { data: alias } = await anon
    .from("slug_aliases")
    .select("business_id")
    .eq("slug", slug)
    .maybeSingle();
  if (alias) {
    const { data: current } = await anon
      .from("businesses")
      .select("slug")
      .eq("id", alias.business_id)
      .maybeSingle();
    if (current && current.slug !== slug) {
      return { kind: "redirect", slug: current.slug };
    }
  }

  // עסק קיים אך לא פעיל: ה-RLS מסתיר אותו מהציבור, לכן בודקים עם הרשאת שירות
  const service = createServiceClient();
  if (service) {
    const { data: hidden } = await service
      .from("businesses")
      .select("name, status")
      .eq("slug", slug)
      .maybeSingle();
    if (hidden && hidden.status !== "active") {
      return { kind: "inactive", businessName: hidden.name };
    }
  }

  return { kind: "not_found" };
}

function getDemoMenu(slug: string): MenuLookupResult {
  const business = demoBusinesses.find((b) => b.slug === slug);
  if (!business) return { kind: "not_found" };
  if (business.status !== "active") {
    return { kind: "inactive", businessName: business.name };
  }

  const categories = getDemoCategories(business.id)
    .filter((c) => c.isVisible)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => ({
      ...c,
      items: c.items
        .filter((i) => i.isVisible)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    }));

  return { kind: "ok", menu: { business, categories } };
}
