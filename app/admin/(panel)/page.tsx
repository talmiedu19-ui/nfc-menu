import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { STATUS_LABELS, formatDate } from "@/lib/admin-data";

export default async function AdminHome() {
  const admin = await requireAdmin();
  const db = admin.supabase;
  const since30 = new Date(Date.now() - 30 * 86_400_000).toISOString();

  const count = (q: PromiseLike<{ count: number | null }>) =>
    Promise.resolve(q).then((r) => r.count ?? 0);

  const [total, active, frozen, suspended, items, views, views30, new30, recent] =
    await Promise.all([
      count(db.from("businesses").select("id", { count: "exact", head: true })),
      count(db.from("businesses").select("id", { count: "exact", head: true }).eq("status", "active")),
      count(db.from("businesses").select("id", { count: "exact", head: true }).eq("status", "frozen")),
      count(db.from("businesses").select("id", { count: "exact", head: true }).eq("status", "suspended")),
      count(db.from("menu_items").select("id", { count: "exact", head: true }).is("deleted_at", null)),
      count(db.from("menu_views").select("id", { count: "exact", head: true }).is("category_id", null)),
      count(
        db
          .from("menu_views")
          .select("id", { count: "exact", head: true })
          .is("category_id", null)
          .gte("viewed_at", since30),
      ),
      count(db.from("businesses").select("id", { count: "exact", head: true }).gte("created_at", since30)),
      db
        .from("businesses")
        .select("id, name, slug, status, created_at")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);

  return (
    <main className="dash-main">
      <header className="dash-head">
        <h1>סקירה כללית</h1>
      </header>

      <section className="stat-grid" aria-label="נתוני מערכת">
        <div className="stat">
          <span className="stat-num">{total}</span>
          <span className="stat-label">עסקים בסך הכול</span>
        </div>
        <div className="stat">
          <span className="stat-num">{active}</span>
          <span className="stat-label">עסקים פעילים</span>
        </div>
        <div className="stat">
          <span className="stat-num">{frozen}</span>
          <span className="stat-label">מוקפאים</span>
        </div>
        <div className="stat">
          <span className="stat-num">{suspended}</span>
          <span className="stat-label">מושבתים</span>
        </div>
        <div className="stat">
          <span className="stat-num">{items}</span>
          <span className="stat-label">מנות בכל המערכת</span>
        </div>
        <div className="stat">
          <span className="stat-num">{views}</span>
          <span className="stat-label">צפיות בתפריטים (סך הכול)</span>
        </div>
        <div className="stat">
          <span className="stat-num">{views30}</span>
          <span className="stat-label">צפיות ב-30 הימים האחרונים</span>
        </div>
        <div className="stat">
          <span className="stat-num">{new30}</span>
          <span className="stat-label">עסקים חדשים ב-30 יום</span>
        </div>
      </section>

      <section className="quick-actions">
        <Link href="/admin/businesses/new" className="btn btn-primary">
          הוספת עסק
        </Link>
        <Link href="/admin/businesses" className="btn btn-ghost">
          כל העסקים
        </Link>
      </section>

      <section className="card">
        <h2 className="card-title">עסקים שנוספו לאחרונה</h2>
        {(recent.data ?? []).length === 0 ? (
          <p className="empty-state">עדיין אין עסקים. הוסיפו את הראשון.</p>
        ) : (
          <ul className="plain-list">
            {(recent.data ?? []).map((b) => (
              <li key={b.id}>
                <Link href={`/admin/businesses/${b.id}`}>{b.name}</Link>
                <span className="muted">
                  {STATUS_LABELS[b.status as keyof typeof STATUS_LABELS]} · {formatDate(b.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
