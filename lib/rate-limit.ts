// הגבלת קצב פשוטה בזיכרון השרת, כשכבה ראשונה מול ניסיונות התחברות חוזרים.
// Supabase Auth מוסיף הגבלה משלו. בסביבת ייצור עם כמה מופעי שרת מומלץ
// לעבור לאחסון משותף (Upstash Redis או טבלה ב-DB).

const hits = new Map<string, number[]>();

export function rateLimit(
  key: string,
  max: number,
  windowMs: number,
): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    const retry = Math.ceil((windowMs - (now - recent[0])) / 1000);
    hits.set(key, recent);
    return { ok: false, retryAfterSec: retry };
  }
  recent.push(now);
  hits.set(key, recent);

  // ניקוי מדי פעם כדי שהמפה לא תגדל
  if (hits.size > 5000) {
    for (const [k, v] of hits) {
      if (v.every((t) => now - t >= windowMs)) hits.delete(k);
    }
  }
  return { ok: true, retryAfterSec: 0 };
}
