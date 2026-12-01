"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertCanManage, requireBusiness, type BusinessSession } from "../auth";
import { logAudit } from "../audit";
import { deleteImageByUrl, ImageError, uploadImage } from "../images";
import { createClient } from "../supabase/server";
import { idListSchema, itemSchema } from "../validation";
import type { FormState } from "./auth";
import type { ActionResult } from "./categories";

function refresh(slug: string) {
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/${slug}`);
}

function parseItemForm(formData: FormData) {
  return itemSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    ingredients: formData.get("ingredients") ?? "",
    price: formData.get("price") ?? "",
    categoryId: formData.get("categoryId"),
    isAvailable: formData.get("isAvailable") === "on",
    isVisible: formData.get("isVisible") === "on",
    isFeatured: formData.get("isFeatured") === "on",
    tags: formData.getAll("tags"),
    allergens: formData.getAll("allergens"),
  });
}

async function replaceTags(
  session: BusinessSession,
  itemId: string,
  tags: string[],
  allergens: string[],
) {
  const supabase = await createClient();
  await supabase.from("item_tags").delete().eq("item_id", itemId);
  const rows = [
    ...tags.map((code) => ({ kind: "dietary", code })),
    ...allergens.map((code) => ({ kind: "allergen", code })),
  ].map((r) => ({ ...r, item_id: itemId, business_id: session.business.id }));
  if (rows.length > 0) await supabase.from("item_tags").insert(rows);
}

async function ensureCategoryBelongs(
  session: BusinessSession,
  categoryId: string,
): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("categories")
    .select("id")
    .eq("id", categoryId)
    .eq("business_id", session.business.id)
    .is("deleted_at", null)
    .maybeSingle();
  return Boolean(data);
}

/** יצירה (ללא id) או עדכון (עם id) של מנה. בהצלחה מפנה לרשימת המנות. */
export async function saveItemAction(
  itemId: string | null,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireBusiness();
  assertCanManage(session);

  const parsed = parseItemForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "פרטים לא תקינים" };
  }
  const v = parsed.data;

  if (!(await ensureCategoryBelongs(session, v.categoryId))) {
    return { error: "הקטגוריה שנבחרה לא נמצאה" };
  }

  const supabase = await createClient();

  // תמונה (אופציונלית)
  let imageUrl: string | undefined;
  const file = formData.get("image");
  const removeImage = formData.get("removeImage") === "on";
  let oldImage: string | null = null;

  if (itemId) {
    const { data: existing } = await supabase
      .from("menu_items")
      .select("image_url")
      .eq("id", itemId)
      .eq("business_id", session.business.id)
      .maybeSingle();
    if (!existing) return { error: "המנה לא נמצאה" };
    oldImage = existing.image_url;
  }

  if (file instanceof File && file.size > 0) {
    try {
      imageUrl = await uploadImage(supabase, session.business.id, file, "item");
    } catch (e) {
      return { error: e instanceof ImageError ? e.message : "העלאת התמונה נכשלה" };
    }
  }

  const base = {
    name: v.name,
    description: v.description,
    ingredients: v.ingredients,
    price_agorot: v.price,
    category_id: v.categoryId,
    is_available: v.isAvailable,
    is_visible: v.isVisible,
    is_featured: v.isFeatured,
  };

  let savedId = itemId;
  if (itemId) {
    const patch: Record<string, unknown> = { ...base };
    if (imageUrl) patch.image_url = imageUrl;
    else if (removeImage) patch.image_url = null;

    const { error } = await supabase
      .from("menu_items")
      .update(patch)
      .eq("id", itemId)
      .eq("business_id", session.business.id);
    if (error) return { error: "השמירה נכשלה. נסה שוב." };

    if ((imageUrl || removeImage) && oldImage) {
      // עותקי מנה יכולים לשתף את אותו קובץ. מוחקים רק אם אף מנה אחרת לא משתמשת בו.
      const { count } = await supabase
        .from("menu_items")
        .select("id", { count: "exact", head: true })
        .eq("business_id", session.business.id)
        .eq("image_url", oldImage)
        .neq("id", itemId);
      if (!count) {
        await deleteImageByUrl(supabase, session.business.id, oldImage);
      }
    }
  } else {
    const { data: last } = await supabase
      .from("menu_items")
      .select("sort_order")
      .eq("business_id", session.business.id)
      .eq("category_id", v.categoryId)
      .is("deleted_at", null)
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    const { data, error } = await supabase
      .from("menu_items")
      .insert({
        ...base,
        business_id: session.business.id,
        image_url: imageUrl ?? null,
        sort_order: (last?.sort_order ?? 0) + 1,
      })
      .select("id")
      .single();
    if (error) return { error: "השמירה נכשלה. נסה שוב." };
    savedId = data.id;
  }

  await replaceTags(session, savedId!, v.tags, v.allergens);

  await logAudit({
    actorId: session.userId,
    businessId: session.business.id,
    action: itemId ? "item.update" : "item.create",
    entity: "item",
    entityId: savedId!,
    after: base,
  });
  refresh(session.business.slug);
  redirect("/dashboard/items");
}

export async function duplicateItemAction(id: string): Promise<ActionResult> {
  const session = await requireBusiness();
  assertCanManage(session);
  const supabase = await createClient();

  const { data: src } = await supabase
    .from("menu_items")
    .select("*")
    .eq("id", id)
    .eq("business_id", session.business.id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!src) return { ok: false, error: "המנה לא נמצאה" };

  const { data: copy, error } = await supabase
    .from("menu_items")
    .insert({
      business_id: src.business_id,
      category_id: src.category_id,
      name: `${src.name} (עותק)`.slice(0, 80),
      description: src.description,
      price_agorot: src.price_agorot,
      image_url: src.image_url, // אותה תמונה; מחיקת אחת לא נוגעת בקובץ המשותף (ראו deleteItemAction)
      ingredients: src.ingredients,
      is_available: src.is_available,
      is_visible: false, // עותק מוסתר עד שהמנהל מאשר
      is_featured: false,
      sort_order: src.sort_order + 1,
    })
    .select("id")
    .single();
  if (error) return { ok: false, error: "השכפול נכשל" };

  const { data: tags } = await supabase
    .from("item_tags")
    .select("kind, code")
    .eq("item_id", id);
  if (tags && tags.length > 0) {
    await supabase.from("item_tags").insert(
      tags.map((t) => ({
        ...t,
        item_id: copy.id,
        business_id: session.business.id,
      })),
    );
  }

  await logAudit({
    actorId: session.userId,
    businessId: session.business.id,
    action: "item.duplicate",
    entity: "item",
    entityId: copy.id,
  });
  refresh(session.business.slug);
  return { ok: true };
}

/** מחיקה רכה. הקובץ בתמונה לא נמחק כי עותקים יכולים להשתמש באותה תמונה. */
export async function deleteItemAction(id: string): Promise<ActionResult> {
  const session = await requireBusiness();
  assertCanManage(session);
  const supabase = await createClient();

  const { error } = await supabase
    .from("menu_items")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id)
    .eq("business_id", session.business.id);
  if (error) return { ok: false, error: "המחיקה נכשלה" };

  await logAudit({
    actorId: session.userId,
    businessId: session.business.id,
    action: "item.delete",
    entity: "item",
    entityId: id,
  });
  refresh(session.business.slug);
  return { ok: true };
}

/** החלפה מהירה של זמינות / נראות / המלצה. זמינות מותרת גם לעובד (עתידי). */
export async function toggleItemFlagAction(
  id: string,
  flag: "isAvailable" | "isVisible" | "isFeatured",
  value: boolean,
): Promise<ActionResult> {
  const session = await requireBusiness();
  if (flag !== "isAvailable") assertCanManage(session);

  const column = {
    isAvailable: "is_available",
    isVisible: "is_visible",
    isFeatured: "is_featured",
  }[flag];

  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_items")
    .update({ [column]: value })
    .eq("id", id)
    .eq("business_id", session.business.id);
  if (error) return { ok: false, error: "העדכון נכשל" };

  await logAudit({
    actorId: session.userId,
    businessId: session.business.id,
    action: `item.${flag}`,
    entity: "item",
    entityId: id,
    after: { [column]: value },
  });
  refresh(session.business.slug);
  return { ok: true };
}

export async function reorderItemsAction(
  categoryId: string,
  ids: string[],
): Promise<ActionResult> {
  const session = await requireBusiness();
  assertCanManage(session);

  const parsed = idListSchema.safeParse(ids);
  if (!parsed.success) return { ok: false, error: "בקשה לא תקינה" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("reorder_items", {
    p_business: session.business.id,
    p_category: categoryId,
    p_ids: parsed.data,
  });
  if (error) return { ok: false, error: "שמירת הסדר נכשלה" };

  refresh(session.business.slug);
  return { ok: true };
}
