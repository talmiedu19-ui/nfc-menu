import "server-only";
import { createClient } from "./supabase/server";
import { mapBusiness } from "./menu-queries";
import type { BusinessSession } from "./auth";
import type { CategoryRow, HoursRow, ItemRow, TagRow } from "./db-types";

/** כל הקטגוריות (כולל מוסתרות) והמנות של העסק לעריכה. ללא מחוקות. */
export async function loadAdminMenu(session: BusinessSession) {
  const supabase = await createClient();
  const [cats, items, tags] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .eq("business_id", session.business.id)
      .is("deleted_at", null)
      .order("sort_order"),
    supabase
      .from("menu_items")
      .select("*")
      .eq("business_id", session.business.id)
      .is("deleted_at", null)
      .order("sort_order"),
    supabase.from("item_tags").select("*").eq("business_id", session.business.id),
  ]);

  return {
    categories: (cats.data ?? []) as CategoryRow[],
    items: (items.data ?? []) as ItemRow[],
    tags: (tags.data ?? []) as TagRow[],
  };
}

export async function loadHours(session: BusinessSession) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("business_hours")
    .select("*")
    .eq("business_id", session.business.id);
  return mapBusiness(session.business, (data ?? []) as HoursRow[]).hours;
}

export async function loadStats(session: BusinessSession) {
  const supabase = await createClient();
  const id = session.business.id;
  const since7 = new Date(Date.now() - 7 * 86_400_000).toISOString();

  const [items, cats, total, week] = await Promise.all([
    supabase
      .from("menu_items")
      .select("id", { count: "exact", head: true })
      .eq("business_id", id)
      .eq("is_visible", true)
      .is("deleted_at", null),
    supabase
      .from("categories")
      .select("id", { count: "exact", head: true })
      .eq("business_id", id)
      .is("deleted_at", null),
    supabase
      .from("menu_views")
      .select("id", { count: "exact", head: true })
      .eq("business_id", id)
      .is("category_id", null),
    supabase
      .from("menu_views")
      .select("id", { count: "exact", head: true })
      .eq("business_id", id)
      .is("category_id", null)
      .gte("viewed_at", since7),
  ]);

  return {
    activeItems: items.count ?? 0,
    categories: cats.count ?? 0,
    totalViews: total.count ?? 0,
    weekViews: week.count ?? 0,
  };
}
