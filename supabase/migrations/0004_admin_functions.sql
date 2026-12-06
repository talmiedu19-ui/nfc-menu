-- פונקציות סיכום לממשק מנהל המערכת.
-- כולן security invoker: ה-RLS חל עליהן, ולכן רק מנהל מערכת רואה נתוני כל העסקים
-- (משתמש רגיל יקבל רק את העסק שלו, ואנונימי לא יקבל כלום).

create function admin_business_stats()
returns table (
  business_id uuid,
  items bigint,
  categories bigint,
  views_total bigint,
  views_30d bigint
)
language sql stable security invoker set search_path = public as $$
  select
    b.id,
    (select count(*) from menu_items i
      where i.business_id = b.id and i.deleted_at is null),
    (select count(*) from categories c
      where c.business_id = b.id and c.deleted_at is null),
    (select count(*) from menu_views v
      where v.business_id = b.id and v.category_id is null),
    (select count(*) from menu_views v
      where v.business_id = b.id and v.category_id is null
        and v.viewed_at >= now() - interval '30 days')
  from businesses b;
$$;

create function admin_views_by_day(p_days int default 30)
returns table (day date, views bigint, visitors bigint)
language sql stable security invoker set search_path = public as $$
  select (viewed_at at time zone 'Asia/Jerusalem')::date as day,
         count(*) as views,
         count(distinct session_id) as visitors
    from menu_views
   where category_id is null
     and viewed_at >= now() - make_interval(days => p_days)
   group by 1
   order by 1;
$$;

create function admin_views_by_source(p_days int default 30)
returns table (source view_source, views bigint)
language sql stable security invoker set search_path = public as $$
  select source, count(*) as views
    from menu_views
   where category_id is null
     and viewed_at >= now() - make_interval(days => p_days)
   group by 1
   order by 2 desc;
$$;

create function admin_top_businesses(p_days int default 30, p_limit int default 10)
returns table (business_id uuid, name text, slug text, views bigint)
language sql stable security invoker set search_path = public as $$
  select b.id, b.name, b.slug, count(*) as views
    from menu_views v
    join businesses b on b.id = v.business_id
   where v.category_id is null
     and v.viewed_at >= now() - make_interval(days => p_days)
   group by b.id, b.name, b.slug
   order by 4 desc
   limit p_limit;
$$;
