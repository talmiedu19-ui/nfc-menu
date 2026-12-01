-- אחסון תמונות, שכפול מנה וסידור מחדש בפעולה אחת.

-- ---------- Storage ----------
-- דלי ציבורי לקריאה. כתיבה רק לתיקייה של העסק שלך: <business_id>/<קובץ>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'menu-images', 'menu-images', true, 5242880,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

create policy "menu_images_public_read" on storage.objects for select
  using (bucket_id = 'menu-images');

create policy "menu_images_member_insert" on storage.objects for insert
  with check (
    bucket_id = 'menu-images'
    and (
      has_business_role(
        ((storage.foldername(name))[1])::uuid,
        array['owner','manager']::member_role[]
      )
      or is_platform_admin()
    )
  );

create policy "menu_images_member_update" on storage.objects for update
  using (
    bucket_id = 'menu-images'
    and (
      has_business_role(
        ((storage.foldername(name))[1])::uuid,
        array['owner','manager']::member_role[]
      )
      or is_platform_admin()
    )
  );

create policy "menu_images_member_delete" on storage.objects for delete
  using (
    bucket_id = 'menu-images'
    and (
      has_business_role(
        ((storage.foldername(name))[1])::uuid,
        array['owner','manager']::member_role[]
      )
      or is_platform_admin()
    )
  );

-- ---------- סידור מחדש בפעולה אחת ----------
-- מקבל מערך מזהים לפי הסדר החדש. מוגבל לעסק של המשתמש (security invoker => RLS חל).
create function reorder_categories(p_business uuid, p_ids uuid[])
returns void language plpgsql security invoker set search_path = public as $$
begin
  update categories c
     set sort_order = t.ord
    from unnest(p_ids) with ordinality as t(id, ord)
   where c.id = t.id and c.business_id = p_business;
end;
$$;

create function reorder_items(p_business uuid, p_category uuid, p_ids uuid[])
returns void language plpgsql security invoker set search_path = public as $$
begin
  update menu_items i
     set sort_order = t.ord
    from unnest(p_ids) with ordinality as t(id, ord)
   where i.id = t.id and i.business_id = p_business and i.category_id = p_category;
end;
$$;

-- ---------- עדכון updated_at אוטומטי ----------
create function touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger businesses_touch before update on businesses
  for each row execute function touch_updated_at();
create trigger menu_items_touch before update on menu_items
  for each row execute function touch_updated_at();

-- ---------- אנליטיקה: סיכום לפי יום ----------
create function menu_views_by_day(p_business uuid, p_days int default 30)
returns table (day date, views bigint, visitors bigint)
language sql stable security invoker set search_path = public as $$
  select (viewed_at at time zone 'Asia/Jerusalem')::date as day,
         count(*) as views,
         count(distinct session_id) as visitors
    from menu_views
   where business_id = p_business
     and category_id is null
     and viewed_at >= now() - make_interval(days => p_days)
   group by 1
   order by 1;
$$;

create function menu_views_by_source(p_business uuid, p_days int default 30)
returns table (source view_source, views bigint)
language sql stable security invoker set search_path = public as $$
  select source, count(*) as views
    from menu_views
   where business_id = p_business
     and category_id is null
     and viewed_at >= now() - make_interval(days => p_days)
   group by 1
   order by 2 desc;
$$;

create function top_categories(p_business uuid, p_days int default 30, p_limit int default 5)
returns table (category_id uuid, name text, views bigint)
language sql stable security invoker set search_path = public as $$
  select c.id, c.name, count(*) as views
    from menu_views v
    join categories c on c.id = v.category_id
   where v.business_id = p_business
     and v.viewed_at >= now() - make_interval(days => p_days)
   group by c.id, c.name
   order by 3 desc
   limit p_limit;
$$;
