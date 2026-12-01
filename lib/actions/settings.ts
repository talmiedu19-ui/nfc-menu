"use server";

import { revalidatePath } from "next/cache";
import { assertCanManage, requireBusiness } from "../auth";
import { logAudit } from "../audit";
import { deleteImageByUrl, ImageError, uploadImage } from "../images";
import { createClient } from "../supabase/server";
import { designSchema, hoursSchema, settingsSchema } from "../validation";
import type { FormState } from "./auth";
import type { ActionResult } from "./categories";

function refresh(slug: string) {
  revalidatePath("/dashboard", "layout");
  revalidatePath(`/${slug}`);
}

export async function updateSettingsAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireBusiness();
  assertCanManage(session);

  const parsed = settingsSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    address: formData.get("address") ?? "",
    phone: formData.get("phone") ?? "",
    instagramUrl: formData.get("instagramUrl") ?? "",
    websiteUrl: formData.get("websiteUrl") ?? "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "פרטים לא תקינים" };
  }

  const supabase = await createClient();
  const patch: Record<string, unknown> = {
    name: parsed.data.name,
    description: parsed.data.description,
    address: parsed.data.address,
    phone: parsed.data.phone,
    instagram_url: parsed.data.instagramUrl,
    website_url: parsed.data.websiteUrl,
  };

  // לוגו וקאבר
  for (const [field, kind, column] of [
    ["logo", "logo", "logo_url"],
    ["cover", "cover", "cover_url"],
  ] as const) {
    const file = formData.get(field);
    const remove = formData.get(`remove_${field}`) === "on";
    const old = (session.business as unknown as Record<string, string | null>)[column];

    if (file instanceof File && file.size > 0) {
      try {
        patch[column] = await uploadImage(supabase, session.business.id, file, kind);
        await deleteImageByUrl(supabase, session.business.id, old);
      } catch (e) {
        return { error: e instanceof ImageError ? e.message : "העלאת התמונה נכשלה" };
      }
    } else if (remove) {
      patch[column] = null;
      await deleteImageByUrl(supabase, session.business.id, old);
    }
  }

  const { error } = await supabase
    .from("businesses")
    .update(patch)
    .eq("id", session.business.id);
  if (error) return { error: "השמירה נכשלה. נסה שוב." };

  await logAudit({
    actorId: session.userId,
    businessId: session.business.id,
    action: "business.update",
    entity: "business",
    entityId: session.business.id,
    after: { ...patch, logo_url: undefined, cover_url: undefined },
  });
  refresh(session.business.slug);
  return { message: "ההגדרות נשמרו" };
}

export async function updateHoursAction(hours: unknown): Promise<ActionResult> {
  const session = await requireBusiness();
  assertCanManage(session);

  const parsed = hoursSchema.safeParse(hours);
  if (!parsed.success) return { ok: false, error: "שעות לא תקינות" };

  for (const h of parsed.data) {
    if (!h.closed && (!h.open || !h.close)) {
      return { ok: false, error: "יש להזין שעת פתיחה וסגירה או לסמן סגור" };
    }
  }

  const supabase = await createClient();
  const rows = parsed.data.map((h) => ({
    business_id: session.business.id,
    day_of_week: h.day,
    is_closed: h.closed,
    open_time: h.closed ? null : h.open,
    close_time: h.closed ? null : h.close,
  }));
  const { error } = await supabase
    .from("business_hours")
    .upsert(rows, { onConflict: "business_id,day_of_week" });
  if (error) return { ok: false, error: "שמירת השעות נכשלה" };

  await logAudit({
    actorId: session.userId,
    businessId: session.business.id,
    action: "business.hours",
    entity: "business",
    entityId: session.business.id,
  });
  refresh(session.business.slug);
  return { ok: true };
}

export async function updateDesignAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireBusiness();
  assertCanManage(session);

  const parsed = designSchema.safeParse({
    primaryColor: formData.get("primaryColor"),
    secondaryColor: formData.get("secondaryColor"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "צבע לא תקין" };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("businesses")
    .update({
      primary_color: parsed.data.primaryColor,
      secondary_color: parsed.data.secondaryColor,
    })
    .eq("id", session.business.id);
  if (error) return { error: "השמירה נכשלה. נסה שוב." };

  await logAudit({
    actorId: session.userId,
    businessId: session.business.id,
    action: "business.design",
    entity: "business",
    entityId: session.business.id,
    after: parsed.data,
  });
  refresh(session.business.slug);
  return { message: "העיצוב נשמר" };
}
