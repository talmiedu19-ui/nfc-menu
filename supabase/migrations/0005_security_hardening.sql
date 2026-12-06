-- הקשחת הרשאות שנמצאה בבדיקות בידוד על Postgres מקומי.
--
-- 1. בעל עסק יכול היה לשנות ישירות (דרך ה-API עם הסשן שלו) את הסטטוס של העסק שלו
--    (לבטל הקפאה או השבתה שמנהל המערכת קבע) ואת הכתובת (slug) שלו.
--    עכשיו משתמש מחובר רשאי לעדכן בעסק רק שדות תוכן ועיצוב. סטטוס וכתובת
--    משתנים רק דרך ממשק מנהל המערכת (השרת, עם service_role).
-- 2. מנה יכלה להיות מועברת לקטגוריה של עסק אחר, ותגית יכלה להיות מוצמדת למנה
--    של עסק אחר. טריגרים אוכפים עכשיו שהקטגוריה והמנה שייכות לאותו עסק.

-- ---------- 1. הרשאות עמודה בטבלת העסקים ----------
revoke update on public.businesses from authenticated;
grant update (
  name, description, address, phone, instagram_url, website_url,
  logo_url, cover_url, primary_color, secondary_color, default_language
) on public.businesses to authenticated;

-- ---------- 2. עקביות בין עסקים ----------
create function enforce_item_category_business() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from categories c
    where c.id = new.category_id and c.business_id = new.business_id
  ) then
    raise exception 'category does not belong to the same business'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger menu_items_category_check
  before insert or update of category_id, business_id on menu_items
  for each row execute function enforce_item_category_business();

create function enforce_tag_item_business() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from menu_items i
    where i.id = new.item_id and i.business_id = new.business_id
  ) then
    raise exception 'item does not belong to the same business'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger item_tags_business_check
  before insert or update on item_tags
  for each row execute function enforce_tag_item_business();
