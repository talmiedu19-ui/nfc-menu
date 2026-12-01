import { requireBusiness } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

interface DayRow {
  day: string;
  views: number;
  visitors: number;
}
interface SourceRow {
  source: "nfc" | "qr" | "link";
  views: number;
}
interface CategoryRow {
  category_id: string;
  name: string;
  views: number;
}

const SOURCE_LABELS = { nfc: "תג NFC", qr: "קוד QR", link: "קישור ישיר" } as const;
const DAYS = 30;

export default async function AnalyticsPage() {
  const session = await requireBusiness();
  const supabase = await createClient();
  const args = { p_business: session.business.id, p_days: DAYS };

  const [byDay, bySource, topCats] = await Promise.all([
    supabase.rpc("menu_views_by_day", args),
    supabase.rpc("menu_views_by_source", args),
    supabase.rpc("top_categories", { ...args, p_limit: 5 }),
  ]);

  const days = ((byDay.data ?? []) as DayRow[]).map((d) => ({
    day: d.day,
    views: Number(d.views),
    visitors: Number(d.visitors),
  }));
  const sources = ((bySource.data ?? []) as SourceRow[]).map((s) => ({
    source: s.source,
    views: Number(s.views),
  }));
  const cats = ((topCats.data ?? []) as CategoryRow[]).map((c) => ({
    ...c,
    views: Number(c.views),
  }));

  const totalViews = days.reduce((a, d) => a + d.views, 0);
  const maxViews = Math.max(1, ...days.map((d) => d.views));
  const failed = byDay.error || bySource.error || topCats.error;

  return (
    <main className="dash-main">
      <header className="dash-head">
        <h1>צפיות בתפריט</h1>
        <p className="muted">
          {DAYS} הימים האחרונים. מבקר ייחודי נמדד לפי מזהה אקראי ליום אחד בדפדפן, ולכן המספר מקורב.
        </p>
      </header>

      {failed && (
        <p className="form-msg form-msg-error" role="alert">
          לא הצלחנו לטעון את הנתונים. ודאו שהמיגרציה 0002 הורצה בבסיס הנתונים.
        </p>
      )}

      {!failed && totalViews === 0 ? (
        <section className="callout">
          <h2>עדיין אין צפיות</h2>
          <p>ברגע שמישהו יפתח את התפריט, הנתונים יופיעו כאן.</p>
        </section>
      ) : (
        <>
          <section className="card">
            <h2 className="card-title">צפיות לפי יום</h2>
            <ul className="bars" aria-label="צפיות לפי יום">
              {days.map((d) => (
                <li key={d.day}>
                  <span className="bars-label" dir="ltr">
                    {d.day.slice(5)}
                  </span>
                  <span className="bars-track">
                    <span className="bars-fill" style={{ width: `${(d.views / maxViews) * 100}%` }} />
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
              <h2 className="card-title">מקור הכניסה</h2>
              <ul className="plain-list">
                {sources.map((s) => (
                  <li key={s.source}>
                    <span>{SOURCE_LABELS[s.source]}</span>
                    <strong>{s.views}</strong>
                  </li>
                ))}
              </ul>
              <p className="field-hint">
                כניסות מתג NFC נספרות רק אם הקישור שנכתב לתג כולל <code dir="ltr">?s=nfc</code>.
              </p>
            </section>

            <section className="card">
              <h2 className="card-title">קטגוריות שנלחצו הכי הרבה</h2>
              {cats.length === 0 ? (
                <p className="muted">אין עדיין נתונים.</p>
              ) : (
                <ul className="plain-list">
                  {cats.map((c) => (
                    <li key={c.category_id}>
                      <span>{c.name}</span>
                      <strong>{c.views}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </main>
  );
}
