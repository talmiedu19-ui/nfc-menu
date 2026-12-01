import Link from "next/link";
import { demoBusinesses } from "@/lib/demo-data";

// עמוד פנימי לשלב העיצוב: רשימת עסקי הדמה. בייצור הוא יוחלף בעמוד שיווקי.
export default function HomePage() {
  return (
    <main className="home">
      <h1>תפריטים דיגיטליים NFC</h1>
      <p>שלב 2: תצוגת עיצוב עם נתוני דמה.</p>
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
