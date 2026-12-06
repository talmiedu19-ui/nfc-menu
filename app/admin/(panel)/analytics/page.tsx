import Link from "next/link";
import { requireAdmin } from "@/lib/admin";

interface DayRow {
  day: string;
  views: number;
  visitors: number;
}
interface SourceRow {
  source: "nfc" | "qr" | "link";
  views: number;
}
interface TopRow {
  business_id: string;
  name: string;
  slug: string;
  views: number;
}

const SOURCE_LABELS = { nfc: "תג NFC", qr: "קוד QR", link: "קישור ישיר" } as const;
const DAYS = 30;

export default async function AdminAnalyticsPage() {
  const admin = await requireAdmin();
  const db = admin.supabase;

  const [byDay, bySource, top] = await Promise.all([
    db.rpc("admin_views_by_day", { p_days: DAYS }),
    db.rpc("admin_views_by_source", { p_days: DAYS }),
    db.rpc("admin_top_businesses", { p_days: DAYS, p_limit: 10 }),
  ]);

  const failed = byDay.error || bySource.error || top.error;
  if (failed) {
    console.error("[admin] analytics rpc failed:", byDay.error?.message, bySource.error?.message, top.error?.message);
  }

  const days = ((byDay.data ?? []) as DayRow[]).map((d) => ({
    day: d.day,
    views: Number(d.views),
    visitors: Number(d.visitors),
  }));
  const sources = ((bySource.data ?? []) as SourceRow[]).map((s) => ({
    source: s.source,
    views: Number(s.views),
  }));
  const topRows = ((top.data ?? []) as TopRow[]).map((t) => ({ ...t, views: Number(t.views) }));

  const total = days.reduce((a, d) => a + d.views, 0);
  const max = Math.max(1, ...days.map((d) => d.views));

  return (
    <main className="dash-main">
      <header className="dash-head">
        <h1>נתוני שימוש</h1>
        <p className="muted">{DAYS} הימים האחרונים, כל העסקים. מבקרים ייחודיים הם מספר מקורב.</p>
      </header>

      {failed && (
        <p className="form-msg form-msg-error" role="alert">
          לא הצלחנו לטעון את הנתונים. ודאו שמיגרציה 0004 הורצה ב-Supabase.
        </p>
      )}

      {!failed && total === 0 ? (
        <section className="callout">
          <h2>עדיין אין צפיות</h2>
          <p>כשיפתחו תפריטים, הנתונים יופיעו כאן.</p>
        </section>
      ) : (
        <>
          <section className="card">
            <h2 className="card-title">צפיות לפי יום ({total} בסך הכול)</h2>
            <ul className="bars" aria-label="צפיות לפי יום">
              {days.map((d) => (
                <li key={d.day}>
                  <span className="bars-label" dir="ltr">
                    {d.day.slice(5)}
                  </span>
                  <span className="bars-track">
                    <span className="bars-fill" style={{ width: `${(d.views / max) * 100}%` }} />
                  </span>
                  <span className="bars-num">
                    {d.views} <small>({d.visitors} מבקרים)</small>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <div className="form-grid">
            <section className="card">
              <h2 className="card-title">העסקים הנצפים ביותר</h2>
              <ul className="plain-list">
                {topRows.map((t) => (
                  <li key={t.business_id}>
                    <Link href={`/admin/businesses/${t.business_id}`}>{t.name}</Link>
                    <strong>{t.views}</strong>
                  </li>
                ))}
              </ul>
            </section>
            <section className="card">
              <h2 className="card-title">מקור הכניסה</h2>
              <ul className="plain-list">
                {sources.map((s) => (
                  <li key={s.source}>
                    <span>{SOURCE_LABELS[s.source]}</span>
                    <strong>{s.views}</strong>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
