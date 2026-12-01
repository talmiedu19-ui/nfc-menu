import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  BusinessRow,
  CategoryRow,
  HoursRow,
  ItemRow,
  TagRow,
} from "./db-types";
import type {
  Allergen,
  Business,
  Category,
  DietaryTag,
  MenuItem,
  PublicMenu,
} from "./types";

export function mapBusiness(row: BusinessRow, hours: HoursRow[]): Business {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    address: row.address,
    phone: row.phone,
    instagramUrl: row.instagram_url,
    websiteUrl: row.website_url,
    logoUrl: row.logo_url,
    coverUrl: row.cover_url,
    primaryColor: row.primary_color,
    secondaryColor: row.secondary_color,
    defaultLanguage: row.default_language === "en" ? "en" : "he",
    status: row.status,
    hours: [...hours]
      .sort((a, b) => a.day_of_week - b.day_of_week)
      .map((h) => ({
        day: h.day_of_week,
        open: h.open_time ? h.open_time.slice(0, 5) : null,
        close: h.close_time ? h.close_time.slice(0, 5) : null,
        closed: h.is_closed,
      })),
  };
}

/**
 * טוען את התפריט של עסק כפי שהלקוח רואה אותו: רק קטגוריות ומנות גלויות ולא מחוקות.
 * הלקוח שמועבר קובע את ההרשאות (אנונימי לציבור, או משתמש מחובר), והסינון כאן
 * קיים בנוסף למדיניות ה-RLS ולא במקומה.
 */
export async function loadMenu(
  client: SupabaseClient,
  business: BusinessRow,
): Promise<PublicMenu> {
  const [hoursRes, catRes, itemRes, tagRes] = await Promise.all([
    client.from("business_hours").select("*").eq("business_id", business.id),
    client
      .from("categories")
      .select("*")
      .eq("business_id", business.id)
      .eq("is_visible", true)
      .is("deleted_at", null)
      .order("sort_order"),
    client
      .from("menu_items")
      .select("*")
      .eq("business_id", business.id)
      .eq("is_visible", true)
      .is("deleted_at", null)
      .order("sort_order"),
    client.from("item_tags").select("*").eq("business_id", business.id),
  ]);

  const tagsByItem = new Map<string, TagRow[]>();
  for (const t of (tagRes.data ?? []) as TagRow[]) {
    const list = tagsByItem.get(t.item_id) ?? [];
    list.push(t);
    tagsByItem.set(t.item_id, list);
  }

  const items = ((itemRes.data ?? []) as ItemRow[]).map<MenuItem>((i) => {
    const tags = tagsByItem.get(i.id) ?? [];
    return {
      id: i.id,
      categoryId: i.category_id,
      name: i.name,
      description: i.description,
      priceAgorot: i.price_agorot,
      imageUrl: i.image_url,
      ingredients: i.ingredients,
      tags: tags.filter((t) => t.kind === "dietary").map((t) => t.code as DietaryTag),
      allergens: tags
        .filter((t) => t.kind === "allergen")
        .map((t) => t.code as Allergen),
      isAvailable: i.is_available,
      isVisible: i.is_visible,
      isFeatured: i.is_featured,
      sortOrder: i.sort_order,
    };
  });

  const categories = ((catRes.data ?? []) as CategoryRow[]).map<Category>((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    imageUrl: c.image_url,
    isVisible: c.is_visible,
    sortOrder: c.sort_order,
    items: items.filter((i) => i.categoryId === c.id),
  }));

  return {
    business: mapBusiness(business, (hoursRes.data ?? []) as HoursRow[]),
    categories,
  };
}
