// כלי אבחון להתחברות. מריצים מתיקיית הפרויקט:
//   node --env-file=.env.local check-login.mjs your@email.com YourPassword
// לא משנה כלום ב-Supabase. לא מדפיס מפתחות.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
const service = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const [email, password] = process.argv.slice(2);

function line(ok, text) {
  console.log(`${ok ? "✔" : "✘"} ${text}`);
}

if (!email || !password) {
  console.log("שימוש: node --env-file=.env.local check-login.mjs EMAIL PASSWORD");
  process.exit(1);
}

line(Boolean(url), "NEXT_PUBLIC_SUPABASE_URL " + (url ? "מוגדר" : "חסר"));
line(Boolean(anon), "NEXT_PUBLIC_SUPABASE_ANON_KEY " + (anon ? "מוגדר" : "חסר"));
line(Boolean(service), "SUPABASE_SERVICE_ROLE_KEY " + (service ? "מוגדר" : "חסר"));
if (!url || !anon) process.exit(1);

let host;
try {
  host = new URL(url).host;
  console.log(`\nהפרויקט שהאפליקציה מדברת איתו: ${host}`);
  console.log("השוו לכתובת ב-Supabase: Project Settings > General > Reference ID\n");
} catch {
  line(false, "ה-URL אינו כתובת תקינה: " + url);
  process.exit(1);
}
if (url.endsWith("/")) line(false, "ה-URL מסתיים ב-/ (עדיף להסיר)");
if (!url.startsWith("https://")) line(false, "ה-URL צריך להתחיל ב-https://");

// 1. האם המשתמש קיים בפרויקט הזה (דורש service_role)
if (service) {
  const res = await fetch(`${url}/auth/v1/admin/users?per_page=200`, {
    headers: { apikey: service, Authorization: `Bearer ${service}` },
  });
  if (!res.ok) {
    line(false, `קריאה עם service_role נכשלה (${res.status}). כנראה מפתח לא נכון.`);
  } else {
    const body = await res.json();
    const users = body.users ?? [];
    console.log(`בפרויקט הזה יש ${users.length} משתמשים:`);
    for (const u of users) {
      console.log(`  - ${u.email}  | אושר: ${u.email_confirmed_at ? "כן" : "לא"}`);
    }
    const found = users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    line(Boolean(found), `המשתמש ${email} ${found ? "קיים" : "לא קיים בפרויקט הזה"}`);
    if (found && !found.email_confirmed_at) line(false, "המשתמש קיים אבל לא מאושר");
    console.log();
  }
}

// 2. ניסיון התחברות אמיתי עם מפתח ה-anon
const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
  method: "POST",
  headers: { apikey: anon, "Content-Type": "application/json" },
  body: JSON.stringify({ email, password }),
});
const body = await res.json().catch(() => ({}));
if (res.ok) {
  line(true, "התחברות הצליחה. הבעיה אינה בפרטים או במפתחות, אלא באפליקציה.");
} else {
  line(false, `התחברות נכשלה: ${res.status} ${body.error_code ?? body.code ?? ""} ${body.msg ?? body.message ?? ""}`);
}
