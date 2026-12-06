import Link from "next/link";
import { demoBusinesses } from "@/lib/demo-data";
import { hasSupabaseEnv } from "@/lib/supabase/env";

/**
 * כשהמערכת מחוברת ל-Supabase, העמוד הראשי הוא עמוד נחיתה מינימלי ולא רשימת עסקים
 * (אסור לחשוף רשימת לקוחות). ללא חיבור הוא מציג את עסקי הדמה לבדיקת העיצוב.
 */
export default function HomePage() {
  if (hasSupabaseEnv()) {
    return (
      <main className="home">
        <h1>תפריטים דיגיטליים</h1>
        <p>כדי לפתוח תפריט יש לסרוק את תג ה-NFC או את קוד ה-QR של העסק.</p>
        <ul>
          <li>
            <Link href="/login">כניסת בעלי עסקים</Link>
          </li>
        </ul>
      </main>
    );
  }

  return (
    <main className="home">
      <h1>תפריטים דיגיטליים NFC</h1>
      <p>מצב דמה: המערכת לא מחוברת ל-Supabase.</p>
      <ul>
        {demoBusinesses.map((b) => (
          <li key={b.id}>
            <Link href={`/${b.slug}`}>
              {b.name}
              <small>
                /{b.slug}
                {b.status !== "active" ? " (לא פעיל, להדגמת עמוד שגיאה)" : ""}
              </small>
            </Link>
          </li>
        ))}
        <li>
          <Link href="/no-such-business">
            עסק שלא קיים<small>/no-such-business</small>
          </Link>
        </li>
      </ul>
    </main>
  );
}
