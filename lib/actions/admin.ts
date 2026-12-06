"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getServiceOrThrow, listAuthUsers, requireAdmin } from "../admin";
import { logAudit } from "../audit";
import { rateLimit } from "../rate-limit";
import { slugSchema } from "../slug";
import { SUPPORT_COOKIE, SUPPORT_MAX_AGE_SEC, UUID_RE } from "../support";
import { createPublicClient } from "../supabase/public";
import { STORAGE_BUCKET } from "../supabase/env";
import { settingsSchema } from "../validation";
import type { FormState } from "./auth";
import type { ActionResult } from "./categories";

const passwordSchema = z
  .string()
  .min(8, "הסיסמה חייבת להכיל לפחות 8 תווים")
  .max(72, "הסיסמה ארוכה מדי (עד 72 תווים)");

const uuid = z.string().regex(UUID_RE, "מזהה לא תקין");

const businessCreateSchema = z.object({
  name: z.string().trim().min(1, "יש להזין שם עסק").max(80, "עד 80 תווים"),
  slug: slugSchema,
  phone: settingsSchema.shape.phone,
  ownerName: z.string().trim().min(1, "יש להזין שם מנהל העסק").max(80),
  ownerEmail: z.string().trim().toLowerCase().email("כתובת דוא״ל לא תקינה"),
  password: passwordSchema,
});

function siteOrigin(h: Headers): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
    h.get("origin") ??
    "http://localhost:3000"
  );
}

function refreshAdmin() {
  revalidatePath("/admin", "layout");
}

/** האם הכתובת פנויה: לא בשימוש כעסק, וגם לא ככינוי ישן של עסק אחר. */
async function slugIsFree(
  service: ReturnType<typeof getServiceOrThrow>,
  slug: string,
  ownBusinessId?: string,
): Promise<boolean> {
  const { data: biz } = await service
    .from("businesses")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (biz && biz.id !== ownBusinessId) return false;

  const { data: alias } = await service
    .from("slug_aliases")
    .select("business_id")
    .eq("slug", slug)
    .maybeSingle();
  if (alias && alias.business_id !== ownBusinessId) return false;
  return true;
}

// ---------------------------------------------------------------- עסקים

export async function createBusinessAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const service = getServiceOrThrow();

  const parsed = businessCreateSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    phone: formData.get("phone") ?? "",
    ownerName: formData.get("ownerName"),
    ownerEmail: formData.get("ownerEmail"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "פרטים לא תקינים" };
  }
  const v = parsed.data;

  if (!(await slugIsFree(service, v.slug))) {
    return { error: "הכתובת כבר בשימוש. יש לבחור כתובת אחרת." };
  }

  const { data: created, error: userError } = await service.auth.admin.createUser({
    email: v.ownerEmail,
    password: v.password,
    email_confirm: true,
    user_metadata: { full_name: v.ownerName },
  });
  if (userError || !created.user) {
    if (userError?.code === "email_exists") {
      return {
        error:
          "כתובת הדוא״ל כבר רשומה. אפשר ליצור את העסק ואז לשייך אליו את המשתמש הקיים במסך המשתמשים.",
      };
    }
    console.error("[admin] createUser failed:", userError?.code, userError?.message);
    return { error: "יצירת המשתמש נכשלה. נסה שוב." };
  }
  const userId = created.user.id;

  const rollback = async (businessId?: string) => {
    if (businessId) await service.from("businesses").delete().eq("id", businessId);
    await service.auth.admin.deleteUser(userId);
  };

  const { data: business, error: bizError } = await service
    .from("businesses")
    .insert({ slug: v.slug, name: v.name, phone: v.phone })
    .select("id")
    .single();
  if (bizError || !business) {
    console.error("[admin] insert business failed:", bizError?.code, bizError?.message);
    await rollback();
    return { error: "יצירת העסק נכשלה. נסה שוב." };
  }

  const { error: memberError } = await service
    .from("business_members")
    .insert({ business_id: business.id, user_id: userId, role: "owner" });
  if (memberError) {
    console.error("[admin] insert member failed:", memberError.code, memberError.message);
    await rollback(business.id);
    return { error: "שיוך המשתמש לעסק נכשל. נסה שוב." };
  }

  await service.from("profiles").upsert({ id: userId, full_name: v.ownerName });

  await logAudit({
    actorId: admin.userId,
    businessId: business.id,
    action: "business.create",
    entity: "business",
    entityId: business.id,
    after: { slug: v.slug, name: v.name, ownerEmail: v.ownerEmail },
  });
  refreshAdmin();
  redirect(`/admin/businesses/${business.id}`);
}

export async function updateBusinessAction(
  businessId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const service = getServiceOrThrow();
  if (!UUID_RE.test(businessId)) return { error: "עסק לא תקין" };

  const parsed = settingsSchema
    .extend({ slug: slugSchema })
    .safeParse({
      name: formData.get("name"),
      slug: formData.get("slug"),
      description: formData.get("description") ?? "",
      address: formData.get("address") ?? "",
      phone: formData.get("phone") ?? "",
      instagramUrl: formData.get("instagramUrl") ?? "",
      websiteUrl: formData.get("websiteUrl") ?? "",
    });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "פרטים לא תקינים" };
  }
  const v = parsed.data;

  const { data: current } = await service
    .from("businesses")
    .select("*")
    .eq("id", businessId)
    .maybeSingle();
  if (!current) return { error: "העסק לא נמצא" };

  const slugChanged = v.slug !== current.slug;
  if (slugChanged && !(await slugIsFree(service, v.slug, businessId))) {
    return { error: "הכתובת כבר בשימוש. יש לבחור כתובת אחרת." };
  }

  const { error } = await service
    .from("businesses")
    .update({
      name: v.name,
      slug: v.slug,
      description: v.description,
      address: v.address,
      phone: v.phone,
      instagram_url: v.instagramUrl,
      website_url: v.websiteUrl,
    })
    .eq("id", businessId);
  if (error) {
    console.error("[admin] update business failed:", error.code, error.message);
    return { error: "השמירה נכשלה. נסה שוב." };
  }

  if (slugChanged) {
    // הכתובת הישנה ממשיכה לעבוד (הפניה), כדי שתגי NFC ו-QR קיימים לא יישברו
    await service.from("slug_aliases").delete().eq("slug", v.slug);
    await service
      .from("slug_aliases")
      .upsert({ slug: current.slug, business_id: businessId });
  }

  await logAudit({
    actorId: admin.userId,
    businessId,
    action: "business.update",
    entity: "business",
    entityId: businessId,
    before: { name: current.name, slug: current.slug },
    after: { name: v.name, slug: v.slug },
  });
  revalidatePath(`/${current.slug}`);
  revalidatePath(`/${v.slug}`);
  refreshAdmin();
  return {
    message: slugChanged
      ? "נשמר. הכתובת הישנה ממשיכה להפנות לכתובת החדשה."
      : "נשמר",
  };
}

export async function setBusinessStatusAction(
  businessId: string,
  status: "active" | "suspended" | "frozen",
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const service = getServiceOrThrow();

  const ok = uuid.safeParse(businessId).success &&
    z.enum(["active", "suspended", "frozen"]).safeParse(status).success;
  if (!ok) return { ok: false, error: "בקשה לא תקינה" };

  const { data: business, error } = await service
    .from("businesses")
    .update({ status })
    .eq("id", businessId)
    .select("slug")
    .maybeSingle();
  if (error || !business) return { ok: false, error: "העדכון נכשל" };

  await logAudit({
    actorId: admin.userId,
    businessId,
    action: "business.status",
    entity: "business",
    entityId: businessId,
    after: { status },
  });
  revalidatePath(`/${business.slug}`);
  refreshAdmin();
  return { ok: true };
}

/** מחיקה סופית של עסק: כל התפריט, החיבורים והתמונות שלו. אי אפשר לשחזר. */
export async function deleteBusinessAction(
  businessId: string,
  confirmSlug: string,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const service = getServiceOrThrow();
  if (!UUID_RE.test(businessId)) return { ok: false, error: "בקשה לא תקינה" };

  const { data: business } = await service
    .from("businesses")
    .select("id, slug, name")
    .eq("id", businessId)
    .maybeSingle();
  if (!business) return { ok: false, error: "העסק לא נמצא" };
  if (confirmSlug.trim() !== business.slug) {
    return { ok: false, error: "הכתובת שהוקלדה אינה תואמת. המחיקה בוטלה." };
  }

  // מחיקת התמונות מהאחסון (על כישלון לא עוצרים: עדיף עסק מחוק עם קבצים יתומים)
  const { data: files } = await service.storage
    .from(STORAGE_BUCKET)
    .list(businessId, { limit: 1000 });
  if (files && files.length > 0) {
    await service.storage
      .from(STORAGE_BUCKET)
      .remove(files.map((f) => `${businessId}/${f.name}`));
  }

  const { error } = await service.from("businesses").delete().eq("id", businessId);
  if (error) {
    console.error("[admin] delete business failed:", error.code, error.message);
    return { ok: false, error: "המחיקה נכשלה" };
  }

  await logAudit({
    actorId: admin.userId,
    // לא מקשרים לעסק, כי הוא כבר נמחק (המפתח הזר היה נכשל). הפרטים נשמרים ב-entityId וב-before.
    action: "business.delete",
    entity: "business",
    entityId: businessId,
    before: { slug: business.slug, name: business.name },
  });
  revalidatePath(`/${business.slug}`);
  refreshAdmin();
  return { ok: true };
}

// ---------------------------------------------------------------- מצב תמיכה

export async function startSupportAction(
  businessId: string,
  _formData?: FormData,
): Promise<void> {
  const admin = await requireAdmin();
  if (!UUID_RE.test(businessId)) redirect("/admin/businesses");

  const { data: business } = await admin.supabase
    .from("businesses")
    .select("id")
    .eq("id", businessId)
    .maybeSingle();
  if (!business) redirect("/admin/businesses");

  (await cookies()).set(SUPPORT_COOKIE, businessId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SUPPORT_MAX_AGE_SEC,
  });

  await logAudit({
    actorId: admin.userId,
    businessId,
    action: "support.enter",
    entity: "business",
    entityId: businessId,
  });
  redirect("/dashboard");
}

export async function endSupportAction(_formData?: FormData): Promise<void> {
  const admin = await requireAdmin();
  const store = await cookies();
  const businessId = store.get(SUPPORT_COOKIE)?.value;
  store.delete(SUPPORT_COOKIE);

  if (businessId && UUID_RE.test(businessId)) {
    await logAudit({
      actorId: admin.userId,
      businessId,
      action: "support.exit",
      entity: "business",
      entityId: businessId,
    });
    redirect(`/admin/businesses/${businessId}`);
  }
  redirect("/admin");
}

// ---------------------------------------------------------------- משתמשים

export async function addUserToBusinessAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const service = getServiceOrThrow();

  const parsed = z
    .object({
      businessId: uuid,
      email: z.string().trim().toLowerCase().email("כתובת דוא״ל לא תקינה"),
      fullName: z.string().trim().max(80),
      password: z.string(),
      role: z.enum(["owner", "manager"]),
    })
    .safeParse({
      businessId: formData.get("businessId"),
      email: formData.get("email"),
      fullName: formData.get("fullName") ?? "",
      password: formData.get("password") ?? "",
      role: formData.get("role"),
    });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "פרטים לא תקינים" };
  }
  const v = parsed.data;

  const users = await listAuthUsers();
  const existing = users.find((u) => u.email.toLowerCase() === v.email);

  let userId: string;
  let createdNew = false;
  if (existing) {
    userId = existing.id;
  } else {
    const pw = passwordSchema.safeParse(v.password);
    if (!pw.success) {
      return {
        error: "זה משתמש חדש, ולכן צריך להגדיר לו סיסמה (לפחות 8 תווים).",
      };
    }
    const { data, error } = await service.auth.admin.createUser({
      email: v.email,
      password: v.password,
      email_confirm: true,
      user_metadata: v.fullName ? { full_name: v.fullName } : undefined,
    });
    if (error || !data.user) {
      console.error("[admin] createUser failed:", error?.code, error?.message);
      return { error: "יצירת המשתמש נכשלה. נסה שוב." };
    }
    userId = data.user.id;
    createdNew = true;
    if (v.fullName) {
      await service.from("profiles").upsert({ id: userId, full_name: v.fullName });
    }
  }

  const { error: memberError } = await service
    .from("business_members")
    .upsert(
      { business_id: v.businessId, user_id: userId, role: v.role },
      { onConflict: "business_id,user_id" },
    );
  if (memberError) {
    console.error("[admin] upsert member failed:", memberError.code, memberError.message);
    if (createdNew) await service.auth.admin.deleteUser(userId);
    return { error: "שיוך המשתמש לעסק נכשל. נסה שוב." };
  }

  await logAudit({
    actorId: admin.userId,
    businessId: v.businessId,
    action: "user.add_to_business",
    entity: "user",
    entityId: userId,
    after: { email: v.email, role: v.role, createdNew },
  });
  refreshAdmin();
  return {
    message: existing
      ? "המשתמש הקיים שויך לעסק (הסיסמה שלו לא שונתה)"
      : "המשתמש נוצר ושויך לעסק",
  };
}

export async function setUserPasswordAction(
  userId: string,
  password: string,
): Promise<ActionResult> {
  const admin = await requireAdmin();
  const service = getServiceOrThrow();

  if (!UUID_RE.test(userId)) return { ok: false, error: "בקשה לא תקינה" };
  const pw = passwordSchema.safeParse(password);
  if (!pw.success) {
    return { ok: false, error: pw.error.issues[0]?.message ?? "סיסמה לא תקינה" };
  }

  const { error } = await service.auth.admin.updateUserById(userId, { password });
  if (error) {
    console.error("[admin] set password failed:", error.code, error.message);
    return { ok: false, error: "עדכון הסיסמה נכשל" };
  }

  // הסיסמה עצמה לא נשמרת ביומן
  await logAudit({
    actorId: admin.userId,
    action: "user.password_set",
    entity: "user",
    entityId: userId,
  });
  return { ok: true };
}

export async function sendResetLinkAction(userId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  const service = getServiceOrThrow();
  if (!UUID_RE.test(userId)) return { ok: false, error: "בקשה לא תקינה" };

  if (!rateLimit(`admin-reset:${admin.userId}`, 20, 15 * 60_000).ok) {
    return { ok: false, error: "יותר מדי בקשות. נסה שוב בעוד כמה דקות." };
  }

  const { data, error } = await service.auth.admin.getUserById(userId);
  const email = data?.user?.email;
  if (error || !email) return { ok: false, error: "המשתמש לא נמצא" };

  const origin = siteOrigin(await headers());
  const { error: sendError } = await createPublicClient().auth.resetPasswordForEmail(
    email,
    { redirectTo: `${origin}/auth/callback?next=/reset-password` },
  );
  if (sendError) {
    console.error("[admin] reset link failed:", sendError.code, sendError.message);
    return {
      ok: false,
      error:
        "שליחת המייל נכשלה (שירות המייל החינמי של Supabase מוגבל מאוד). אפשר להגדיר סיסמה זמנית במקום.",
    };
  }

  await logAudit({
    actorId: admin.userId,
    action: "user.reset_link",
    entity: "user",
    entityId: userId,
  });
  return { ok: true };
}

export async function deleteUserAction(userId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  const service = getServiceOrThrow();

  if (!UUID_RE.test(userId)) return { ok: false, error: "בקשה לא תקינה" };
  if (userId === admin.userId) {
    return { ok: false, error: "אי אפשר למחוק את המשתמש שאתה מחובר איתו." };
  }

  const { data } = await service.auth.admin.getUserById(userId);
  const { error } = await service.auth.admin.deleteUser(userId);
  if (error) {
    console.error("[admin] delete user failed:", error.code, error.message);
    return { ok: false, error: "המחיקה נכשלה" };
  }

  await logAudit({
    actorId: admin.userId,
    action: "user.delete",
    entity: "user",
    entityId: userId,
    before: { email: data?.user?.email ?? null },
  });
  refreshAdmin();
  return { ok: true };
}
