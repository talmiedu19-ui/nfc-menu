\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned

create table if not exists results (name text, ok boolean, detail text);
truncate results;
create or replace function check_(n text, cond boolean, d text default '') returns void language sql as
$$ insert into results values (n, coalesce(cond,false), d) $$;
-- מריץ SQL בהרשאות המשתמש הנוכחי ומחזיר 'ok:<שורות>' או קוד שגיאה
create or replace function try_sql(q text) returns text language plpgsql as $$
declare n int; begin execute q; get diagnostics n = row_count; return 'ok:'||n;
exception when others then return 'err:'||sqlstate; end $$;
grant execute on function try_sql(text) to anon, authenticated;

-- נתוני בסיס (כמנהל מסד נתונים, עוקף RLS)
insert into auth.users (id,email) values
 ('aaaaaaaa-0000-0000-0000-000000000001','a@test'),
 ('bbbbbbbb-0000-0000-0000-000000000002','b@test'),
 ('cccccccc-0000-0000-0000-000000000003','admin@test');
insert into platform_admins values ('cccccccc-0000-0000-0000-000000000003');
insert into businesses (id,slug,name) values
 ('a1000000-0000-0000-0000-00000000000a','biz-a','A'),
 ('b2000000-0000-0000-0000-00000000000b','biz-b','B');
insert into business_members values
 ('a1000000-0000-0000-0000-00000000000a','aaaaaaaa-0000-0000-0000-000000000001','owner'),
 ('b2000000-0000-0000-0000-00000000000b','bbbbbbbb-0000-0000-0000-000000000002','owner');
insert into categories (id,business_id,name,is_visible) values
 ('ca000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-00000000000a','A-vis',true),
 ('ca000000-0000-0000-0000-000000000002','a1000000-0000-0000-0000-00000000000a','A-hidden',false),
 ('cb000000-0000-0000-0000-000000000001','b2000000-0000-0000-0000-00000000000b','B-vis',true);
insert into menu_items (id,business_id,category_id,name,price_agorot,is_visible,deleted_at) values
 ('1a000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-00000000000a','ca000000-0000-0000-0000-000000000001','A-item',1000,true,null),
 ('1a000000-0000-0000-0000-000000000002','a1000000-0000-0000-0000-00000000000a','ca000000-0000-0000-0000-000000000001','A-hiddenitem',1000,false,null),
 ('1a000000-0000-0000-0000-000000000003','a1000000-0000-0000-0000-00000000000a','ca000000-0000-0000-0000-000000000001','A-deleted',1000,true,now()),
 ('1b000000-0000-0000-0000-000000000001','b2000000-0000-0000-0000-00000000000b','cb000000-0000-0000-0000-000000000001','B-item',2000,true,null);
insert into menu_views (business_id, source) values ('b2000000-0000-0000-0000-00000000000b','nfc');

-- ============ משתמש A ============
set role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-000000000001',false);
select count(*) as n from business_members \gset
select try_sql($$insert into categories (business_id,name) values ('a1000000-0000-0000-0000-00000000000a','new')$$) as r1 \gset
select try_sql($$insert into categories (business_id,name) values ('b2000000-0000-0000-0000-00000000000b','hack')$$) as r2 \gset
select try_sql($$insert into menu_items (business_id,category_id,name,price_agorot) values ('b2000000-0000-0000-0000-00000000000b','cb000000-0000-0000-0000-000000000001','hack',1)$$) as r3 \gset
select try_sql($$update menu_items set price_agorot=1 where id='1b000000-0000-0000-0000-000000000001'$$) as r4 \gset
select try_sql($$update menu_items set price_agorot=1234 where id='1a000000-0000-0000-0000-000000000001'$$) as r5 \gset
select try_sql($$update businesses set name='x' where id='b2000000-0000-0000-0000-00000000000b'$$) as r6 \gset
select try_sql($$update businesses set name='A2' where id='a1000000-0000-0000-0000-00000000000a'$$) as r7 \gset
select try_sql($$update businesses set status='frozen' where id='a1000000-0000-0000-0000-00000000000a'$$) as r8 \gset
select try_sql($$update businesses set slug='stolen' where id='a1000000-0000-0000-0000-00000000000a'$$) as r9 \gset
select try_sql($$update menu_items set category_id='cb000000-0000-0000-0000-000000000001' where id='1a000000-0000-0000-0000-000000000001'$$) as r10 \gset
select try_sql($$insert into platform_admins values ('aaaaaaaa-0000-0000-0000-000000000001')$$) as r11 \gset
select try_sql($$insert into business_members values ('b2000000-0000-0000-0000-00000000000b','aaaaaaaa-0000-0000-0000-000000000001','owner')$$) as r12 \gset
select try_sql($$insert into menu_views (business_id) values ('a1000000-0000-0000-0000-00000000000a')$$) as r13 \gset
select try_sql($$insert into audit_log (action) values ('forged')$$) as r14 \gset
select count(*) as n15 from menu_views \gset
select count(*) as n16 from audit_log \gset
select try_sql($$insert into storage.objects (bucket_id,name) values ('menu-images','a1000000-0000-0000-0000-00000000000a/x.webp')$$) as r17 \gset
select try_sql($$insert into storage.objects (bucket_id,name) values ('menu-images','b2000000-0000-0000-0000-00000000000b/x.webp')$$) as r18 \gset
select count(*) as n19 from menu_views_by_day('b2000000-0000-0000-0000-00000000000b',30) \gset
select try_sql($$select reorder_items('a1000000-0000-0000-0000-00000000000a','ca000000-0000-0000-0000-000000000001', array['1a000000-0000-0000-0000-000000000002'::uuid,'1a000000-0000-0000-0000-000000000001'::uuid])$$) as r20 \gset
select try_sql($$insert into item_tags (item_id,business_id,kind,code) values ('1b000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-00000000000a','dietary','vegan')$$) as r22 \gset
select try_sql($$insert into item_tags (item_id,business_id,kind,code) values ('1a000000-0000-0000-0000-000000000001','a1000000-0000-0000-0000-00000000000a','dietary','vegan')$$) as r23 \gset
select count(*) as n21 from profiles \gset
reset role;

select check_('A רואה רק את החברות של עצמו', :n = 1, :'n');
select check_('A יכול להוסיף קטגוריה לעסק שלו', :'r1' = 'ok:1', :'r1');
select check_('A לא יכול להוסיף קטגוריה לעסק של B', :'r2' like 'err:%', :'r2');
select check_('A לא יכול להוסיף מנה לעסק של B', :'r3' like 'err:%', :'r3');
select check_('A לא יכול לעדכן מנה של B', :'r4' = 'ok:0', :'r4');
select check_('A יכול לעדכן מנה של עצמו', :'r5' = 'ok:1', :'r5');
select check_('A לא יכול לעדכן עסק של B', :'r6' = 'ok:0', :'r6');
select check_('A יכול לעדכן שם של העסק שלו', :'r7' = 'ok:1', :'r7');
select check_('A לא יכול לשנות סטטוס של העסק שלו (הקפאה/הפעלה)', :'r8' like 'err:%' or :'r8' = 'ok:0', :'r8');
select check_('A לא יכול לשנות את הכתובת (slug) של העסק שלו', :'r9' like 'err:%' or :'r9' = 'ok:0', :'r9');
select check_('A לא יכול להעביר מנה לקטגוריה של עסק אחר', :'r10' like 'err:%' or :'r10' = 'ok:0', :'r10');
select check_('A לא יכול להפוך את עצמו למנהל מערכת', :'r11' like 'err:%', :'r11');
select check_('A לא יכול לצרף את עצמו לעסק של B', :'r12' like 'err:%', :'r12');
select check_('A לא יכול לזייף צפיות', :'r13' like 'err:%', :'r13');
select check_('A לא יכול לזייף יומן פעולות', :'r14' like 'err:%', :'r14');
select check_('A לא רואה צפיות של עסק אחר', :n15 = 0, :'n15');
select check_('A לא קורא את יומן הפעולות', :n16 = 0, :'n16');
select check_('A יכול להעלות תמונה לתיקייה של עסקו', :'r17' = 'ok:1', :'r17');
select check_('A לא יכול להעלות תמונה לתיקייה של עסק אחר', :'r18' like 'err:%', :'r18');
select check_('A לא רואה סטטיסטיקת צפיות של עסק אחר', :n19 = 0, :'n19');
select check_('סידור מחדש של מנות עובד לבעל העסק', :'r20' like 'ok:%', :'r20');
select check_('A לא יכול להצמיד תגית למנה של עסק אחר', :'r22' like 'err:%', :'r22');
select check_('A יכול להצמיד תגית למנה של עצמו', :'r23' = 'ok:1', :'r23');
select check_('A רואה רק פרופיל משלו', :n21 <= 1, :'n21');

-- ============ משתמש B מנסה לסדר מחדש את המנות של A ============
set role authenticated; select set_config('request.jwt.claim.sub','bbbbbbbb-0000-0000-0000-000000000002',false);
select try_sql($$select reorder_items('a1000000-0000-0000-0000-00000000000a','ca000000-0000-0000-0000-000000000001', array['1a000000-0000-0000-0000-000000000001'::uuid])$$) as rb \gset
reset role;
select check_('B לא שינה את הסדר של A (sort_order נשאר)', (select sort_order from menu_items where id='1a000000-0000-0000-0000-000000000001') = 2, (select sort_order::text from menu_items where id='1a000000-0000-0000-0000-000000000001'));

-- ============ ציבור אנונימי ============
set role anon; select set_config('request.jwt.claim.sub','',false);
select count(*) as pb from businesses where slug='biz-a' \gset
select count(*) as pc from categories where business_id='a1000000-0000-0000-0000-00000000000a' \gset
select count(*) as pi from menu_items where business_id='a1000000-0000-0000-0000-00000000000a' \gset
select try_sql($$insert into menu_views (business_id) values ('a1000000-0000-0000-0000-00000000000a')$$) as ra1 \gset
select try_sql($$select count(*) from business_members$$) as ra2 \gset
select try_sql($$select count(*) from profiles$$) as ra3 \gset
select try_sql($$select count(*) from audit_log$$) as ra4 \gset
select try_sql($$select count(*) from platform_admins$$) as ra5 \gset
select try_sql($$update menu_items set price_agorot=1$$) as ra6 \gset
select try_sql($$select count(*) from menu_views$$) as ra7 \gset
reset role;
select check_('אנונימי רואה עסק פעיל', :pb = 1, :'pb');
select check_('אנונימי רואה רק קטגוריות גלויות (2 מתוך 3, אחת מוסתרת)', :pc = 2, :'pc');
select check_('אנונימי רואה רק מנות גלויות ולא מחוקות (1 מתוך 3)', :pi = 1, :'pi');
select check_('אנונימי לא יכול לכתוב צפיות', :'ra1' like 'err:%', :'ra1');
select check_('אנונימי לא קורא חברות בעסקים', :'ra2' like 'err:%', :'ra2');
select check_('אנונימי לא קורא פרופילים', :'ra3' like 'err:%', :'ra3');
select check_('אנונימי לא קורא יומן', :'ra4' like 'err:%', :'ra4');
select check_('אנונימי לא קורא מנהלי מערכת', :'ra5' like 'err:%', :'ra5');
select check_('אנונימי לא יכול לעדכן מנות', :'ra6' like 'err:%', :'ra6');
select check_('אנונימי לא קורא צפיות', :'ra7' like 'err:%', :'ra7');

-- ============ הקפאת עסק ============
update businesses set status='frozen' where id='a1000000-0000-0000-0000-00000000000a';
set role anon;
select count(*) as fb from businesses where slug='biz-a' \gset
select count(*) as fc from categories where business_id='a1000000-0000-0000-0000-00000000000a' \gset
select count(*) as fi from menu_items where business_id='a1000000-0000-0000-0000-00000000000a' \gset
reset role;
select check_('עסק מוקפא נעלם מהציבור (עסק)', :fb = 0, :'fb');
select check_('עסק מוקפא נעלם מהציבור (קטגוריות)', :fc = 0, :'fc');
select check_('עסק מוקפא נעלם מהציבור (מנות)', :fi = 0, :'fi');
update businesses set status='active' where id='a1000000-0000-0000-0000-00000000000a';

-- ============ מנהל מערכת ============
set role authenticated; select set_config('request.jwt.claim.sub','cccccccc-0000-0000-0000-000000000003',false);
select count(*) as ab from businesses \gset
select count(*) as ai from menu_items \gset
select count(*) as am from business_members \gset
select count(*) as av from menu_views \gset
select count(*) as as_ from admin_business_stats() \gset
select try_sql($$update menu_items set price_agorot=777 where id='1b000000-0000-0000-0000-000000000001'$$) as rad1 \gset
select count(*) as atop from admin_top_businesses(30,10) \gset
select count(*) as aday from admin_views_by_day(30) \gset
reset role;
select check_('מנהל מערכת רואה את כל העסקים', :ab = 2, :'ab');
select check_('מנהל מערכת רואה חברויות של כולם', :am = 2, :'am');
select check_('מנהל מערכת רואה צפיות', :av = 1, :'av');
select check_('admin_business_stats מחזיר שורה לכל עסק', :as_ = 2, :'as_');
select check_('מנהל מערכת יכול לערוך מנות של עסק אחר (מצב תמיכה)', :'rad1' = 'ok:1', :'rad1');
select check_('admin_top_businesses ו-admin_views_by_day עובדים', :atop >= 1 and :aday >= 1, :atop::text || '/' || :aday::text);

-- ============ service_role (השרת) ============
set role service_role;
select try_sql($$insert into menu_views (business_id,source) values ('a1000000-0000-0000-0000-00000000000a','qr')$$) as rs1 \gset
select try_sql($$insert into audit_log (action) values ('server-audit')$$) as rs2 \gset
reset role;
select check_('השרת יכול לרשום צפיות', :'rs1' = 'ok:1', :'rs1');
select check_('השרת יכול לרשום ביומן', :'rs2' = 'ok:1', :'rs2');

select case when ok then '  ✔ ' else '  ✘ ' end || name || case when ok then '' else '   [' || detail || ']' end from results;
select 'סיכום: ' || count(*) filter (where ok) || ' עברו, ' || count(*) filter (where not ok) || ' נכשלו' from results;
