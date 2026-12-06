import Link from "next/link";
import { notFound } from "next/navigation";
import { listAuthUsers, requireAdmin } from "@/lib/admin";
import { formatDate, formatDateTime } from "@/lib/admin-data";
import { UUID_RE } from "@/lib/support";
import {
  deleteBusinessAction,
  startSupportAction,
  updateBusinessAction,
} from "@/lib/actions/admin";
import type { BusinessRow } from "@/lib/db-types";
import { ActionForm, Field, SubmitButton } from "@/components/admin/Form";
import { StatusSwitcher } from "@/components/admin-panel/StatusSwitcher";
import { TypedDeleteButton } from "@/components/admin-panel/TypedDeleteButton";

export default async function EditBusinessPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();

  const admin = await requireAdmin();
  const db = admin.supabase;

  const { data } = await db.from("businesses").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const b = data as BusinessRow;

  const [membersRes, itemsRes, catsRes, viewsRes, lastEditRes, users] = await Promise.all([
    db.from("business_members").select("user_id, role").eq("business_id", id).order("created_at"),
    db.from("menu_items").select("id", { count: "exact", head: true }).eq("business_id", id).is("deleted_at", null),
    db.from("categories").select("id", { count: "exact", head: true }).eq("business_id", id).is("deleted_at", null),
    db
      .from("menu_views")
      .select("id", { count: "exact", head: true })
      .eq("business_id", id)
      .is("category_id", null),
    db
      .from("audit_log")
      .select("action, created_at")
      .eq("business_id", id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    listAuthUsers(),
  ]);

  const userById = new Map(users.map((u) => [u.id, u]));
  const members = (membersRes.data ?? []) as { user_id: string; role: string }[];
  const ROLE_LABELS: Record<string, string> = { owner: "בעלים", manager: "מנהל", staff: "עובד" };

  return (
    <main className="dash-main">
      <header className="dash-head dash-head-row">
        <div>
          <h1>{b.name}</h1>
          <p className="muted">
            הצטרף ב-{formatDate(b.created_at)} ·{" "}
            <a href={`/${b.slug}`} target="_blank" rel="noreferrer" dir="ltr">
              /{b.slug}
            </a>
          </p>
        </div>
        <div className="row-actions">
          <StatusSwitcher businessId={b.id} initial={b.status} />
          <form action={startSupportAction.bind(null, b.id)}>
            <button type="submit" className="btn btn-primary">
              כניסה לניהול העסק
            </button>
          </form>
        </div>
      </header>

      <section className="stat-grid" aria-label="נתוני העסק">
        <div className="stat">
          <span className="stat-num">{itemsRes.count ?? 0}</span>
          <span className="stat-label">מנות</span>
        </div>
        <div className="stat">
          <span className="stat-num">{catsRes.count ?? 0}</span>
          <span className="stat-label">קטגוריות</span>
        </div>
        <div className="stat">
          <span className="stat-num">{viewsRes.count ?? 0}</span>
          <span className="stat-label">צפיות בסך הכול</span>
        </div>
        <div className="stat">
          <span className="stat-label">פעולה אחרונה ביומן</span>
          <span>
            {lastEditRes.data
              ? `${lastEditRes.data.action} · ${formatDateTime(lastEditRes.data.created_at)}`
              : "-"}
          </span>
        </div>
      </section>

      <ActionForm action={updateBusinessAction.bind(null, b.id)} className="card">
        <h2 className="card-title">פרטי העסק</h2>
        <div className="form-grid">
          <Field label="שם העסק" name="name">
            <input id="name" name="name" defaultValue={b.name} required maxLength={80} />
          </Field>
          <Field
            label="כתובת התפריט"
            name="slug"
            hint="שינוי הכתובת לא שובר תגי NFC או QR קיימים: הכתובת הישנה ממשיכה להפנות."
          >
            <input id="slug" name="slug" defaultValue={b.slug} required dir="ltr" maxLength={60} />
          </Field>
          <Field label="טלפון" name="phone">
            <input id="phone" name="phone" defaultValue={b.phone ?? ""} dir="ltr" inputMode="tel" />
          </Field>
          <Field label="כתובת העסק" name="address">
            <input id="address" name="address" defaultValue={b.address ?? ""} maxLength={150} />
          </Field>
          <Field label="אינסטגרם" name="instagramUrl">
            <input id="instagramUrl" name="instagramUrl" defaultValue={b.instagram_url ?? ""} dir="ltr" />
          </Field>
          <Field label="אתר" name="websiteUrl">
            <input id="websiteUrl" name="websiteUrl" defaultValue={b.website_url ?? ""} dir="ltr" />
          </Field>
        </div>
        <Field label="תיאור" name="description">
          <textarea id="description" name="description" rows={3} maxLength={400} defaultValue={b.description ?? ""} />
        </Field>
        <SubmitButton>שמירה</SubmitButton>
      </ActionForm>

      <section className="card">
        <h2 className="card-title">משתמשי העסק</h2>
        {members.length === 0 ? (
          <p className="empty-state">אין משתמשים משויכים לעסק הזה.</p>
        ) : (
          <ul className="plain-list">
            {members.map((m) => {
              const u = userById.get(m.user_id);
              return (
                <li key={m.user_id}>
                  <span>
                    {u?.fullName ? `${u.fullName} · ` : ""}
                    <span dir="ltr">{u?.email ?? m.user_id}</span>
                  </span>
                  <span className="muted">
                    {ROLE_LABELS[m.role] ?? m.role} · כניסה אחרונה: {formatDateTime(u?.lastSignInAt ?? null)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <p className="field-hint">
          להוספת משתמש, לאיפוס סיסמה או למחיקה: <Link href="/admin/users">מסך המשתמשים</Link>.
        </p>
      </section>

      <section className="card danger-zone">
        <h2 className="card-title">אזור מסוכן</h2>
        <p className="muted">
          מחיקה סופית מוחקת את העסק, התפריט והתמונות שלו. המשתמשים נשארים במערכת, ואפשר למחוק אותם בנפרד.
        </p>
        <TypedDeleteButton
          slug={b.slug}
          name={b.name}
          redirectTo="/admin/businesses"
          onDelete={deleteBusinessAction.bind(null, b.id)}
        />
      </section>
    </main>
  );
}
