import Link from "next/link";
import { requireBusiness } from "@/lib/auth";
import { loadStats } from "@/lib/dashboard-data";

export default async function DashboardHome() {
  const session = await requireBusiness();
  const stats = await loadStats(session);
  const { business } = session;

  return (
    <main className="dash-main">
      <header className="dash-head">
        <div className="dash-head-title">
          {business.logo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={business.logo_url} alt="" className="dash-logo" />
          )}
          <div>
            <h1>שלום, {business.name}</h1>
            <p className="muted">
              התפריט שלך <strong>פעיל ופורסם</strong> בכתובת{" "}
              <Link href={`/${business.slug}`} target="_blank" dir="ltr">
                /{business.slug}
              </Link>
            </p>
          </div>
        </div>
      </header>

      <section className="stat-grid" aria-label="נתונים עיקריים">
        <div className="stat">
          <span className="stat-num">{stats.activeItems}</span>
          <span className="stat-label">מנות פעילות</span>
        </div>
        <div className="stat">
          <span className="stat-num">{stats.categories}</span>
          <span className="stat-label">קטגוריות</span>
        </div>
        <div className="stat">
          <span className="stat-num">{stats.weekViews}</span>
          <span className="stat-label">צפיות ב-7 ימים אחרונים</span>
        </div>
        <div className="stat">
          <span className="stat-num">{stats.totalViews}</span>
          <span className="stat-label">צפיות בסך הכול</span>
        </div>
      </section>

      <section className="quick-actions" aria-label="קיצורי דרך">
        <Link href="/dashboard/items/new" className="btn btn-primary">
          הוספת מנה
        </Link>
        <Link href="/dashboard/settings" className="btn btn-ghost">
          עריכת פרטי העסק
        </Link>
        <Link href={`/${business.slug}`} target="_blank" className="btn btn-ghost">
          צפייה בתפריט
        </Link>
        <Link href="/dashboard/preview" className="btn btn-ghost">
          קישור ו-QR
        </Link>
      </section>

      {stats.categories === 0 && (
        <section className="callout">
          <h2>מתחילים כאן</h2>
          <ol>
            <li>
              <Link href="/dashboard/categories">הוסיפו קטגוריה ראשונה</Link>{" "}
              (למשל ראשונות או עיקריות).
            </li>
            <li>
              <Link href="/dashboard/items/new">הוסיפו מנה</Link> עם מחיר ותמונה.
            </li>
            <li>
              <Link href="/dashboard/preview">העתיקו את הקישור</Link> או הורידו QR
              כדי לכתוב אותו לתג.
            </li>
          </ol>
        </section>
      )}
    </main>
  );
}
