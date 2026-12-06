import Link from "next/link";
import { listAuthUsers, requireAdmin } from "@/lib/admin";
import {
  STATUS_LABELS,
  formatDate,
  loadAllBusinesses,
  loadBusinessStats,
  loadMembers,
} from "@/lib/admin-data";
import { startSupportAction } from "@/lib/actions/admin";
import { StatusSwitcher } from "@/components/admin-panel/StatusSwitcher";

type Sort = "joined" | "name" | "views" | "items";

export default async function BusinessesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; sort?: string }>;
}) {
  const admin = await requireAdmin();
  const sp = await searchParams;

  const q = (sp.q ?? "").trim().toLowerCase().slice(0, 60);
  const status = ["active", "frozen", "suspended"].includes(sp.status ?? "")
    ? (sp.status as "active" | "frozen" | "suspended")
    : "";
  const sort: Sort = ["joined", "name", "views", "items"].includes(sp.sort ?? "")
    ? (sp.sort as Sort)
    : "joined";

  const [all, stats, members, users] = await Promise.all([
    loadAllBusinesses(admin),
    loadBusinessStats(admin),
    loadMembers(admin),
    listAuthUsers(),
  ]);
  const userById = new Map(users.map((u) => [u.id, u]));

  const ownerOf = (businessId: string) => {
    const m =
      members.find((x) => x.business_id === businessId && x.role === "owner") ??
      members.find((x) => x.business_id === businessId);
    return m ? userById.get(m.user_id) : undefined;
  };

  let rows = all.map((b) => {
    const owner = ownerOf(b.id);
    return {
      b,
      owner,
      stat: stats.get(b.id),
    };
  });

  if (status) rows = rows.filter((r) => r.b.status === status);
  if (q) {
    rows = rows.filter(
      (r) =>
        r.b.name.toLowerCase().includes(q) ||
        r.b.slug.includes(q) ||
        (r.owner?.email ?? "").toLowerCase().includes(q) ||
        (r.owner?.fullName ?? "").toLowerCase().includes(q),
    );
  }
  rows.sort((a, b) => {
    switch (sort) {
      case "name":
        return a.b.name.localeCompare(b.b.name, "he");
      case "views":
        return (b.stat?.views_30d ?? 0) - (a.stat?.views_30d ?? 0);
      case "items":
        return (b.stat?.items ?? 0) - (a.stat?.items ?? 0);
      default:
        return b.b.created_at.localeCompare(a.b.created_at);
    }
  });

  return (
    <main className="dash-main dash-main-wide">
      <header className="dash-head dash-head-row">
        <div>
          <h1>עסקים</h1>
          <p className="muted">{rows.length} מתוך {all.length} עסקים</p>
        </div>
        <Link href="/admin/businesses/new" className="btn btn-primary">
          הוספת עסק
        </Link>
      </header>

      <form className="filters card" method="get">
        <input
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="חיפוש לפי שם, כתובת, מנהל או דוא״ל"
          aria-label="חיפוש"
        />
        <select name="status" defaultValue={status} aria-label="סינון לפי סטטוס">
          <option value="">כל הסטטוסים</option>
          <option value="active">פעילים</option>
          <option value="frozen">מוקפאים</option>
          <option value="suspended">מושבתים</option>
        </select>
        <select name="sort" defaultValue={sort} aria-label="מיון">
          <option value="joined">חדשים קודם</option>
          <option value="name">לפי שם</option>
          <option value="views">הכי נצפים (30 יום)</option>
          <option value="items">הכי הרבה מנות</option>
        </select>
        <button type="submit" className="btn btn-ghost">
          סינון
        </button>
        {(q || status || sort !== "joined") && (
          <Link href="/admin/businesses" className="btn btn-link-danger">
            ניקוי
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <section className="card">
          <p className="empty-state">
            {all.length === 0 ? "עדיין אין עסקים במערכת." : "לא נמצאו עסקים שמתאימים לסינון."}
          </p>
        </section>
      ) : (
        <div className="table-wrap card">
          <table className="data-table">
            <thead>
              <tr>
                <th>עסק</th>
                <th>מנהל</th>
                <th>דוא״ל</th>
                <th>טלפון</th>
                <th>הצטרפות</th>
                <th>מנות</th>
                <th>צפיות 30 יום</th>
                <th>סטטוס</th>
                <th>פעולות</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ b, owner, stat }) => (
                <tr key={b.id}>
                  <td>
                    <Link href={`/admin/businesses/${b.id}`}>
                      <strong>{b.name}</strong>
                    </Link>
                    <br />
                    <a
                      href={`/${b.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      dir="ltr"
                      className="muted"
                    >
                      /{b.slug}
                    </a>
                  </td>
                  <td>{owner?.fullName ?? <span className="muted">-</span>}</td>
                  <td dir="ltr">{owner?.email ?? <span className="muted">-</span>}</td>
                  <td dir="ltr">{b.phone ?? <span className="muted">-</span>}</td>
                  <td>{formatDate(b.created_at)}</td>
                  <td>{stat?.items ?? 0}</td>
                  <td>{stat?.views_30d ?? 0}</td>
                  <td>
                    <StatusSwitcher businessId={b.id} initial={b.status} />
                    <span className="sr-only">{STATUS_LABELS[b.status]}</span>
                  </td>
                  <td>
                    <div className="row-actions">
                      <Link href={`/admin/businesses/${b.id}`} className="btn btn-ghost">
                        עריכה
                      </Link>
                      <form action={startSupportAction.bind(null, b.id)}>
                        <button type="submit" className="btn btn-ghost">
                          כניסה לניהול
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
