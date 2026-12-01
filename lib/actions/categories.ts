"use server";

import { revalidatePath } from "next/cache";
import { assertCanManage, requireBusiness } from "../auth";
import { logAudit } from "../audit";
import { createClient } from "../supabase/server";
import { categorySchema, idListSchema } from "../validation";
import type { FormState } from "./auth";

export interface ActionResult {
  ok: boolean;
  error?: string;
}

function refresh(slug: string) {
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/${slug}`);
}

export async function createCategoryAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireBusiness();
  assertCanManage(session);

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    isVisible: true,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "פרטים לא תקינים" };
  }

  const supabase = await createClient();
  const { data: last } = await supabase
    .from("categories")
    .select("sort_order")
    .eq("business_id", session.business.id)
    .is("deleted_at", null)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase
    .from("categories")
    .insert({
      business_id: session.business.id,
      name: parsed.data.name,
      description: parsed.data.description,
      sort_order: (last?.sort_order ?? 0) + 1,
    })
    .select("id")
    .single();
  if (error) return { error: "לא הצלחנו להוסיף את הקטגוריה. נסה שוב." };

  await logAudit({
    actorId: session.userId,
    businessId: session.business.id,
    action: "category.create",
    entity: "category",
    entityId: data.id,
    after: parsed.data,
  });
  refresh(session.business.slug);
  return { message: "הקטגוריה נוספה" };
}

export async function updateCategoryAction(
  id: string,
  patch: { name?: string; description?: string | null; isVisible?: boolean },
): Promise<ActionResult> {
  const session = await requireBusiness();
  assertCanManage(session);

  const merged = categorySchema.partial().safeParse({
    ...patch,
    description: patch.description ?? undefined,
  });
  if (!merged.success) {
    return { ok: false, error: merged.error.issues[0]?.message ?? "פרטים לא תקינים" };
  }

  const update: Record<string, unknown> = {};
  if (merged.data.name !== undefined) update.name = merged.data.name;
  if (patch.description !== undefined) update.description = merged.data.description ?? null;
  if (merged.data.isVisible !== undefined) update.is_visible = merged.data.isVisible;

  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .update(update)
    .eq("id", id)
    .eq("business_id", session.business.id);
  if (error) return { ok: false, error: "העדכון נכשל" };

  await logAudit({
    actorId: session.userId,
    businessId: session.business.id,
    action: "category.update",
    entity: "category",
    entityId: id,
    after: update,
  });
  refresh(session.business.slug);
  return { ok: true };
}

/** מחיקה רכה של קטגוריה ושל כל המנות שבה. */
export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  const session = await requireBusiness();
  assertCanManage(session);

  const supabase = await createClient();
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("categories")
    .update({ deleted_at: now })
    .eq("id", id)
    .eq("business_id", session.business.id);
  if (error) return { ok: false, error: "המחיקה נכשלה" };

  await supabase
    .from("menu_items")
    .update({ deleted_at: now })
    .eq("category_id", id)
    .eq("business_id", session.business.id);

  await logAudit({
    actorId: session.userId,
    businessId: session.business.id,
    action: "category.delete",
    entity: "category",
    entityId: id,
  });
  refresh(session.business.slug);
  return { ok: true };
}

export async function reorderCategoriesAction(ids: string[]): Promise<ActionResult> {
  const session = await requireBusiness();
  assertCanManage(session);

  const parsed = idListSchema.safeParse(ids);
  if (!parsed.success) return { ok: false, error: "בקשה לא תקינה" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("reorder_categories", {
    p_business: session.business.id,
    p_ids: parsed.data,
  });
  if (error) return { ok: false, error: "שמירת הסדר נכשלה" };

  refresh(session.business.slug);
  return { ok: true };
}
