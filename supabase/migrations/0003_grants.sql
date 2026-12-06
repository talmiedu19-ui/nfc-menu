-- הרשאות גישה לטבלאות. בפרויקטים חדשים ב-Supabase טבלאות שנוצרות ב-SQL אינן
-- מקבלות הרשאות אוטומטית, ובלעדיהן כל שאילתה נכשלת ב-42501 עוד לפני ה-RLS.
-- ההגבלה בפועל של מי רואה אילו שורות נעשית במדיניות ה-RLS (מיגרציה 0001).

grant usage on schema public to anon, authenticated, service_role;

-- ציבור לא מחובר: קריאה בלבד של נתוני התפריט
grant select on
  public.businesses, public.business_hours, public.categories,
  public.menu_items, public.item_tags, public.slug_aliases
to anon;

-- משתמש מחובר: ה-RLS קובע מה מותר
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- שרת בלבד (רישום צפיות, יומן פעולות, בדיקת עסק מושבת)
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- טבלאות עתידיות
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant all on sequences to authenticated, service_role;
