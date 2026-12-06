// בדיקת קצה לקצה מול ה-Supabase האמיתי שלך.
// בודקת שכל שינוי שמנהל עסק עושה מופיע מיד בתפריט הציבורי, ושהפרדת הנתונים בין עסקים נאכפת.
//
// הרצה (מתיקיית הפרויקט):
//   node --env-file=.env.local scripts/verify-e2e.mjs
//
// הבדיקה יוצרת שני עסקים ושני משתמשים זמניים (e2e-...@example.com), ומוחקת אותם בסוף.
// היא לא נוגעת בנתונים הקיימים שלך. אם היא נעצרת באמצע, אפשר להריץ שוב: היא מנקה אחרי עצמה.

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!url || !anonKey || !serviceKey) {
  console.error("חסרים משתני סביבה. מריצים עם: node --env-file=.env.local scripts/verify-e2e.mjs");
  process.exit(1);
}

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const svc = createClient(url, serviceKey, opts);
const anon = createClient(url, anonKey, opts);

const stamp = Date.now().toString(36);
const emailA = `e2e-a-${stamp}@example.com`;
const emailB = `e2e-b-${stamp}@example.com`;
const password = `E2e-${stamp}-${Math.random().toString(36).slice(2, 10)}`;
const slugA = `e2e-a-${stamp}`;
const slugB = `e2e-b-${stamp}`;

const results = [];
function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`  ${ok ? "✔" : "✘"} ${name}${ok || !detail ? "" : `   [${detail}]`}`);
}
async function step(name, fn) {
  try {
    const out = await fn();
    if (out === true) record(name, true);
    else record(name, false, typeof out === "string" ? out : "התוצאה לא תאמה את הצפוי");
  } catch (e) {
    record(name, false, e?.message ?? String(e));
  }
}

const created = { userIds: [], businessIds: [], files: [] };

// תמונת PNG של פיקסל אחד
const PNG_1PX = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="),
  (c) => c.charCodeAt(0),
);

async function publicMenu(slug) {
  const { data: business } = await anon.from("businesses").select("id, name, status").eq("slug", slug).maybeSingle();
  if (!business) return { business: null, categories: [], items: [] };
  const { data: categories } = await anon
    .from("categories").select("id, name").eq("business_id", business.id)
    .eq("is_visible", true).is("deleted_at", null);
  const { data: items } = await anon
    .from("menu_items").select("id, name, price_agorot, is_available").eq("business_id", business.id)
    .eq("is_visible", true).is("deleted_at", null);
  return { business, categories: categories ?? [], items: items ?? [] };
}

async function cleanup() {
  for (const f of created.files) {
    await svc.storage.from("menu-images").remove([f]).catch(() => {});
  }
  for (const id of created.businessIds) {
    await svc.from("businesses").delete().eq("id", id);
  }
  for (const id of created.userIds) {
    await svc.auth.admin.deleteUser(id);
  }
}

console.log("\nמכין נתוני בדיקה...");
try {
  const mkUser = async (email) => {
    const { data, error } = await svc.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw new Error("יצירת משתמש בדיקה נכשלה: " + error.message);
    created.userIds.push(data.user.id);
    return data.user.id;
  };
  const mkBusiness = async (slug, name, userId) => {
    const { data, error } = await svc.from("businesses").insert({ slug, name }).select("id").single();
    if (error) throw new Error("יצירת עסק בדיקה נכשלה: " + error.message);
    created.businessIds.push(data.id);
    const { error: me } = await svc.from("business_members").insert({ business_id: data.id, user_id: userId, role: "owner" });
    if (me) throw new Error("שיוך משתמש לעסק נכשל: " + me.message);
    return data.id;
  };

  const userA = await mkUser(emailA);
  const userB = await mkUser(emailB);
  const bizA = await mkBusiness(slugA, "E2E A", userA);
  const bizB = await mkBusiness(slugB, "E2E B", userB);

  const clientA = createClient(url, anonKey, opts);
  const { error: signErr } = await clientA.auth.signInWithPassword({ email: emailA, password });
  if (signErr) throw new Error("התחברות משתמש בדיקה נכשלה: " + signErr.message);

  // B שולח מנה פרטית של עצמו, לבדיקת הפרדה
  const { data: catB } = await svc.from("categories").insert({ business_id: bizB, name: "B-cat" }).select("id").single();
  const { data: itemB } = await svc
    .from("menu_items").insert({ business_id: bizB, category_id: catB.id, name: "B-item", price_agorot: 2000 })
    .select("id").single();

  console.log("\nניהול ← תפריט ציבורי");

  let catId, itemId;
  await step("מנהל העסק מוסיף קטגוריה", async () => {
    const { data, error } = await clientA.from("categories")
      .insert({ business_id: bizA, name: "ראשונות", sort_order: 1 }).select("id").single();
    if (error) return error.message;
    catId = data.id;
    return true;
  });
  await step("מנהל העסק מוסיף מנה", async () => {
    const { data, error } = await clientA.from("menu_items")
      .insert({ business_id: bizA, category_id: catId, name: "מרגריטה", price_agorot: 5600, sort_order: 1 })
      .select("id").single();
    if (error) return error.message;
    itemId = data.id;
    return true;
  });
  await step("המנה מופיעה מיד בתפריט הציבורי (ללא התחברות)", async () => {
    const m = await publicMenu(slugA);
    return m.items.some((i) => i.id === itemId && i.price_agorot === 5600) || "המנה לא נמצאה";
  });
  await step("עריכת מחיר מופיעה מיד בתפריט", async () => {
    const { error } = await clientA.from("menu_items").update({ price_agorot: 5900 }).eq("id", itemId);
    if (error) return error.message;
    const m = await publicMenu(slugA);
    return m.items.find((i) => i.id === itemId)?.price_agorot === 5900 || "המחיר בתפריט לא התעדכן";
  });
  await step("הסתרת מנה מסירה אותה מהתפריט", async () => {
    await clientA.from("menu_items").update({ is_visible: false }).eq("id", itemId);
    const m = await publicMenu(slugA);
    return !m.items.some((i) => i.id === itemId) || "המנה עדיין מוצגת";
  });
  await step("החזרת מנה מוסתרת מחזירה אותה", async () => {
    await clientA.from("menu_items").update({ is_visible: true }).eq("id", itemId);
    const m = await publicMenu(slugA);
    return m.items.some((i) => i.id === itemId) || "המנה לא חזרה";
  });
  await step("סימון 'אזלה' נשמר, והמנה נשארת בתפריט", async () => {
    await clientA.from("menu_items").update({ is_available: false }).eq("id", itemId);
    const m = await publicMenu(slugA);
    return m.items.find((i) => i.id === itemId)?.is_available === false || "הסימון לא נשמר";
  });
  await step("מחיקה רכה מסירה את המנה מהתפריט", async () => {
    await clientA.from("menu_items").update({ deleted_at: new Date().toISOString() }).eq("id", itemId);
    const m = await publicMenu(slugA);
    return !m.items.some((i) => i.id === itemId) || "המנה עדיין מוצגת";
  });
  await step("הסתרת קטגוריה מסירה אותה מהתפריט", async () => {
    await clientA.from("categories").update({ is_visible: false }).eq("id", catId);
    const m = await publicMenu(slugA);
    return !m.categories.some((c) => c.id === catId) || "הקטגוריה עדיין מוצגת";
  });
  await step("שינוי שם העסק מופיע מיד", async () => {
    const { error } = await clientA.from("businesses").update({ name: "E2E A (עודכן)" }).eq("id", bizA);
    if (error) return error.message;
    const m = await publicMenu(slugA);
    return m.business?.name === "E2E A (עודכן)" || "השם לא התעדכן";
  });

  console.log("\nהפרדת נתונים בין עסקים");

  await step("אי אפשר להוסיף קטגוריה לעסק אחר", async () => {
    const { error } = await clientA.from("categories").insert({ business_id: bizB, name: "hack" });
    return Boolean(error) || "ההוספה הצליחה (חור אבטחה)";
  });
  await step("אי אפשר להוסיף מנה לעסק אחר", async () => {
    const { error } = await clientA.from("menu_items")
      .insert({ business_id: bizB, category_id: catB.id, name: "hack", price_agorot: 1 });
    return Boolean(error) || "ההוספה הצליחה (חור אבטחה)";
  });
  await step("אי אפשר לעדכן מנה של עסק אחר", async () => {
    const { data } = await clientA.from("menu_items").update({ price_agorot: 1 }).eq("id", itemB.id).select("id");
    const { data: check } = await svc.from("menu_items").select("price_agorot").eq("id", itemB.id).single();
    return ((data ?? []).length === 0 && check.price_agorot === 2000) || "המחיר של עסק אחר השתנה (חור אבטחה)";
  });
  await step("אי אפשר לעדכן את העסק של מישהו אחר", async () => {
    const { data } = await clientA.from("businesses").update({ name: "hacked" }).eq("id", bizB).select("id");
    return (data ?? []).length === 0 || "העסק של אחר עודכן (חור אבטחה)";
  });
  await step("בעל עסק לא יכול לשנות את הסטטוס של עצמו (דורש מיגרציה 0005)", async () => {
    const { error } = await clientA.from("businesses").update({ status: "suspended" }).eq("id", bizA);
    const { data } = await svc.from("businesses").select("status").eq("id", bizA).single();
    return (Boolean(error) && data.status === "active") || "הסטטוס השתנה. יש להריץ את מיגרציה 0005";
  });
  await step("בעל עסק לא יכול לשנות את הכתובת (slug) של עצמו (דורש מיגרציה 0005)", async () => {
    const { error } = await clientA.from("businesses").update({ slug: "stolen-" + stamp }).eq("id", bizA);
    const { data } = await svc.from("businesses").select("slug").eq("id", bizA).single();
    return (Boolean(error) && data.slug === slugA) || "הכתובת השתנתה. יש להריץ את מיגרציה 0005";
  });
  await step("אי אפשר להעביר מנה לקטגוריה של עסק אחר (דורש מיגרציה 0005)", async () => {
    const { data: tmp } = await clientA.from("menu_items")
      .insert({ business_id: bizA, category_id: catId, name: "tmp", price_agorot: 1 }).select("id").single();
    const { error } = await clientA.from("menu_items").update({ category_id: catB.id }).eq("id", tmp.id);
    return Boolean(error) || "ההעברה הצליחה. יש להריץ את מיגרציה 0005";
  });
  await step("משתמש לא יכול לזייף צפיות או יומן פעולות", async () => {
    const v = await clientA.from("menu_views").insert({ business_id: bizA });
    const a = await clientA.from("audit_log").insert({ action: "forged" });
    return (Boolean(v.error) && Boolean(a.error)) || "הכתיבה הצליחה (חור אבטחה)";
  });
  await step("משתמש לא יכול להפוך את עצמו למנהל מערכת", async () => {
    const { error } = await clientA.from("platform_admins").insert({ user_id: userA });
    return Boolean(error) || "ההוספה הצליחה (חור אבטחה)";
  });
  await step("ציבור לא מחובר לא קורא חברויות, פרופילים ויומן", async () => {
    const a = await anon.from("business_members").select("user_id");
    const b = await anon.from("profiles").select("id");
    const c = await anon.from("audit_log").select("id");
    const empty = (r) => Boolean(r.error) || (r.data ?? []).length === 0;
    return (empty(a) && empty(b) && empty(c)) || "ציבור קורא נתונים פרטיים (חור אבטחה)";
  });

  console.log("\nתמונות (Storage)");

  const fileA = `${bizA}/e2e-${stamp}.png`;
  await step("העלאת תמונה לתיקיית העסק", async () => {
    const { error } = await clientA.storage.from("menu-images").upload(fileA, PNG_1PX, { contentType: "image/png" });
    if (error) return error.message;
    created.files.push(fileA);
    return true;
  });
  await step("התמונה נגישה לציבור לפי הכתובת הציבורית", async () => {
    const { data } = anon.storage.from("menu-images").getPublicUrl(fileA);
    const res = await fetch(data.publicUrl);
    return res.status === 200 || `סטטוס ${res.status}`;
  });
  await step("אי אפשר להעלות תמונה לתיקייה של עסק אחר", async () => {
    const path = `${bizB}/hack-${stamp}.png`;
    const { error } = await clientA.storage.from("menu-images").upload(path, PNG_1PX, { contentType: "image/png" });
    if (!error) created.files.push(path);
    return Boolean(error) || "ההעלאה הצליחה (חור אבטחה)";
  });

  console.log("\nהקפאת עסק");

  await step("עסק מוקפא נעלם לגמרי מהתפריט הציבורי", async () => {
    await svc.from("businesses").update({ status: "frozen" }).eq("id", bizA);
    await clientA.from("categories").update({ is_visible: true }).eq("id", catId);
    const m = await publicMenu(slugA);
    return (m.business === null && m.categories.length === 0 && m.items.length === 0) || "עסק מוקפא עדיין נראה";
  });
  await step("הפעלה מחדש מחזירה את התפריט", async () => {
    await svc.from("businesses").update({ status: "active" }).eq("id", bizA);
    const m = await publicMenu(slugA);
    return m.business !== null || "העסק לא חזר";
  });
} catch (e) {
  record("הכנת הבדיקה", false, e?.message ?? String(e));
} finally {
  console.log("\nמנקה נתוני בדיקה...");
  await cleanup().catch((e) => console.error("ניקוי חלקי:", e?.message ?? e));
}

const failed = results.filter((r) => !r.ok).length;
console.log(`\nסיכום: ${results.length - failed} עברו, ${failed} נכשלו`);
process.exit(failed === 0 ? 0 : 1);
