# מערכת תפריטים דיגיטליים NFC

מערכת SaaS לתפריטים דיגיטליים למסעדות, עם גישה בסריקת NFC או QR.
המסמך המלא של התכנון והארכיטקטורה נמצא ב-Claude (מסמך "תכנון מערכת תפריטים דיגיטליים NFC — שלב 1").

## מצב נוכחי: שלב 3 (ניהול עסק)

מה קיים:

- התפריט הציבורי `/[slug]` (שלב 2), שמתחבר ל-Supabase כשמשתני הסביבה מוגדרים, ועובד על נתוני דמה כשלא.
- התחברות מנהל עסק, איפוס סיסמה בדוא"ל, הגבלת ניסיונות, הגנת `/dashboard` ב-middleware ובכל עמוד.
- דשבורד, ניהול קטגוריות ומנות (הוספה, עריכה, שכפול, הסתרה, זמינות, מחיקה עם אישור, גרירה לשינוי סדר), העלאת תמונות (הקטנה והמרה ל-WebP בשרת), הגדרות עסק ושעות פעילות, עיצוב צבעים עם תצוגה חיה, קישור, QR ו-NFC, צפיות.
- יומן פעולות וניהול הרשאות לפי תפקיד (owner / manager / staff).

מה עדיין לא קיים: ממשק Super Admin (שלב 4), לכן עסק ומשתמש ראשונים נוצרים ידנית ב-SQL (ראו למטה).

**הערה חשובה:** שלב 3 נבדק רק מול build והרצת נתיבים במצב דמה. הוא טרם נבדק מול Supabase אמיתי, ולכן ייתכנו תיקונים קטנים בהרצה הראשונה. זה מה שבודקים יחד לפני שממשיכים.

## הרצה

```bash
npm install
npm run dev
```

פותחים http://localhost:3000. בעמוד הבית יש קישורים לעסקי הדמה:

- `/bella-vita` עסק פעיל עם תפריט מלא
- `/cafe-shachar` עסק לא פעיל (עמוד שגיאה)
- `/no-such-business` עסק שלא קיים (404)

ללא `.env.local` האפליקציה עובדת על נתוני דמה (התפריט הציבורי בלבד, הניהול מושבת).

בדיקה בטלפון באותה רשת: `npm run dev -- -H 0.0.0.0` ואז כתובת ה-IP של המחשב, פורט 3000.

## חיבור ל-Supabase (פעם אחת)

1. ב-supabase.com יוצרים פרויקט חדש (התוכנית החינמית מספיקה להתחלה).
2. ב-SQL Editor מריצים לפי הסדר את `supabase/migrations/0001_init.sql` ואז `0002_storage_and_functions.sql`.
3. ב-Project Settings, API מעתיקים את ה-URL ואת המפתחות לקובץ `.env.local` (תבנית ב-`.env.example`).
   מפתח `service_role` הוא סודי: לא מעלים אותו ל-git ולא משתפים אותו.
4. ב-Authentication, URL Configuration מגדירים Site URL ל-`http://localhost:3000`, ובהמשך לדומיין האמיתי. מוסיפים ל-Redirect URLs את `http://localhost:3000/auth/callback`.

### יצירת עסק ומשתמש ראשונים (עד שיהיה Super Admin)

1. ב-Authentication, Users לוחצים Add user, מזינים דוא"ל וסיסמה, ומסמנים Auto Confirm.
2. מעתיקים את ה-UID של המשתמש, ומריצים ב-SQL Editor (מחליפים את הערכים):

```sql
with b as (
  insert into businesses (slug, name, description)
  values ('bella-vita', 'בלה ויטה', 'מטבח איטלקי ביתי')
  returning id
)
insert into business_members (business_id, user_id, role)
select id, 'USER-UID-HERE', 'owner' from b;
```

3. כדי להגדיר את עצמך כמנהל מערכת (ישמש בשלב 4):

```sql
insert into platform_admins (user_id) values ('YOUR-UID-HERE');
```

4. מתחברים ב-`/login` ומגיעים ל-`/dashboard`.

## מבנה התיקיות

```
app/[slug]/            התפריט הציבורי
app/login, reset-password, auth/callback   התחברות
app/dashboard/         אזור מנהל העסק (מוגן)
app/api/track/         רישום צפיות אנונימי
components/menu/       רכיבי התפריט הציבורי
components/dashboard/  רכיבי ניהול (גרירה, מתגים, אישור מחיקה)
lib/actions/           פעולות שרת: כל כתיבה עוברת ולידציה והרשאה כאן
lib/auth.ts            requireBusiness: משתמש מחובר + העסק שלו
lib/supabase/          לקוחות Supabase (שרת, דפדפן, ציבורי, שירות)
lib/menu-service.ts    נקודת הגישה לתפריט הציבורי (Supabase או דמה)
supabase/migrations/   סכמה, RLS, Storage ופונקציות
```

## העלאה ל-GitHub

```bash
git init
git add .
git commit -m "Initial commit: public menu design (stage 2)"
git branch -M main
git remote add origin https://github.com/TalMichaeli/nfc-menu.git
git push -u origin main
```

(מחליפים את שם המאגר לשם שיצרת.) קובצי `node_modules`, `.next` ו-`.env` לא יעלו, הם מוחרגים ב-`.gitignore`.
