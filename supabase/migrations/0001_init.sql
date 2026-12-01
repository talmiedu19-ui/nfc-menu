-- סכמת בסיס הנתונים, גרסה 1 (תפריטים בלבד).
-- נכתבה לפי מסמך התכנון. עדיין לא מחוברת לאפליקציה (שלב 5).
-- להרצה ב-Supabase: SQL Editor, או supabase db push.

create extension if not exists "pgcrypto";

-- ---------- טיפוסים ----------
create type business_status as enum ('active', 'suspended', 'frozen');
create type member_role as enum ('owner', 'manager', 'staff');
create type view_source as enum ('nfc', 'qr', 'link');

-- ---------- פרופילים ומנהלי מערכת ----------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

create table platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------- עסקים ----------
create table businesses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 60),
  name text not null,
  description text,
  address text,
  phone text,
  instagram_url text,
  website_url text,
  logo_url text,
  cover_url text,
  primary_color text not null default '#2f5d3a'
    check (primary_color ~ '^#[0-9a-fA-F]{6}$'),
  secondary_color text not null default '#c8643b'
    check (secondary_color ~ '^#[0-9a-fA-F]{6}$'),
  default_language text not null default 'he',
  status business_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table slug_aliases (
  slug text primary key,
  business_id uuid not null references businesses (id) on delete cascade
);

create table business_members (
  business_id uuid not null references businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role member_role not null default 'manager',
  created_at timestamptz not null default now(),
  primary key (business_id, user_id)
);
create index on business_members (user_id);

create table business_hours (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6), -- 0 = ראשון
  open_time time,
  close_time time,
  is_closed boolean not null default false,
  unique (business_id, day_of_week)
);

-- ---------- תפריט ----------
create table categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id) on delete cascade,
  name text not null,
  description text,
  image_url text,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create index on categories (business_id, sort_order);

create table menu_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses (id) on delete cascade,
  category_id uuid not null references categories (id) on delete cascade,
  name text not null,
  description text,
  price_agorot integer not null check (price_agorot >= 0),
  image_url text,
  ingredients text,
  is_available boolean not null default true,
  is_visible boolean not null default true,
  is_featured boolean not null default false,
  sort_order integer not null default 0,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on menu_items (business_id, category_id, sort_order);

create table item_tags (
  item_id uuid not null references menu_items (id) on delete cascade,
  business_id uuid not null references businesses (id) on delete cascade,
  kind text not null check (kind in ('dietary', 'allergen')),
  code text not null,
  primary key (item_id, kind, code)
);

-- ---------- אנליטיקה ויומן ----------
create table menu_views (
  id bigint generated always as identity primary key,
  business_id uuid not null references businesses (id) on delete cascade,
  viewed_at timestamptz not null default now(),
  source view_source not null default 'link',
  session_id text, -- מזהה אקראי אנונימי, ללא IP וללא עוגיות מזהות
  category_id uuid references categories (id) on delete set null,
  item_id uuid references menu_items (id) on delete set null
);
create index on menu_views (business_id, viewed_at);

create table audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  business_id uuid references businesses (id) on delete set null,
  action text not null,
  entity text,
  entity_id text,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);
create index on audit_log (business_id, created_at);

-- ---------- פונקציות עזר להרשאות ----------
create function is_platform_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from platform_admins where user_id = auth.uid());
$$;

create function has_business_role(b uuid, roles member_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from business_members
    where business_id = b and user_id = auth.uid() and role = any (roles)
  );
$$;

-- ---------- RLS ----------
alter table profiles enable row level security;
alter table platform_admins enable row level security;
alter table businesses enable row level security;
alter table slug_aliases enable row level security;
alter table business_members enable row level security;
alter table business_hours enable row level security;
alter table categories enable row level security;
alter table menu_items enable row level security;
alter table item_tags enable row level security;
alter table menu_views enable row level security;
alter table audit_log enable row level security;

-- פרופילים: כל משתמש רואה ועורך את שלו; מנהל מערכת רואה הכול
create policy profiles_self on profiles for all
  using (id = auth.uid() or is_platform_admin())
  with check (id = auth.uid() or is_platform_admin());

-- מנהלי מערכת: נראים רק למנהלי מערכת. הוספה רק ידנית (SQL / service role)
create policy platform_admins_read on platform_admins for select
  using (is_platform_admin());

-- עסקים
create policy businesses_public_read on businesses for select
  using (status = 'active');
create policy businesses_member_read on businesses for select
  using (has_business_role(id, array['owner','manager','staff']::member_role[]));
create policy businesses_member_update on businesses for update
  using (has_business_role(id, array['owner','manager']::member_role[]))
  with check (has_business_role(id, array['owner','manager']::member_role[]));
create policy businesses_admin_all on businesses for all
  using (is_platform_admin()) with check (is_platform_admin());

create policy slug_aliases_public_read on slug_aliases for select using (true);
create policy slug_aliases_admin_all on slug_aliases for all
  using (is_platform_admin()) with check (is_platform_admin());

create policy members_self_read on business_members for select
  using (user_id = auth.uid() or is_platform_admin());
create policy members_admin_all on business_members for all
  using (is_platform_admin()) with check (is_platform_admin());

-- שעות פעילות
create policy hours_public_read on business_hours for select
  using (exists (select 1 from businesses b where b.id = business_id and b.status = 'active'));
create policy hours_manage on business_hours for all
  using (has_business_role(business_id, array['owner','manager']::member_role[]) or is_platform_admin())
  with check (has_business_role(business_id, array['owner','manager']::member_role[]) or is_platform_admin());

-- קטגוריות
create policy categories_public_read on categories for select
  using (
    is_visible and deleted_at is null
    and exists (select 1 from businesses b where b.id = business_id and b.status = 'active')
  );
create policy categories_manage on categories for all
  using (has_business_role(business_id, array['owner','manager']::member_role[]) or is_platform_admin())
  with check (has_business_role(business_id, array['owner','manager']::member_role[]) or is_platform_admin());

-- מנות
create policy items_public_read on menu_items for select
  using (
    is_visible and deleted_at is null
    and exists (select 1 from businesses b where b.id = business_id and b.status = 'active')
  );
create policy items_manage on menu_items for all
  using (has_business_role(business_id, array['owner','manager']::member_role[]) or is_platform_admin())
  with check (has_business_role(business_id, array['owner','manager']::member_role[]) or is_platform_admin());
-- עובד (עתידי) רשאי לעדכן מנות; הגבלה לשדה is_available בלבד תיאכף בשכבת ה-API
create policy items_staff_update on menu_items for update
  using (has_business_role(business_id, array['staff']::member_role[]))
  with check (has_business_role(business_id, array['staff']::member_role[]));

create policy tags_public_read on item_tags for select
  using (exists (select 1 from menu_items i where i.id = item_id and i.is_visible and i.deleted_at is null)
         and exists (select 1 from businesses b where b.id = business_id and b.status = 'active'));
create policy tags_manage on item_tags for all
  using (has_business_role(business_id, array['owner','manager']::member_role[]) or is_platform_admin())
  with check (has_business_role(business_id, array['owner','manager']::member_role[]) or is_platform_admin());

-- צפיות: כתיבה רק מהשרת (service role עוקף RLS); קריאה לעסק ולמנהל מערכת
create policy views_read on menu_views for select
  using (has_business_role(business_id, array['owner','manager']::member_role[]) or is_platform_admin());

-- יומן: קריאה למנהל מערכת בלבד; הוספה מהשרת בלבד; ללא עדכון ומחיקה
create policy audit_admin_read on audit_log for select
  using (is_platform_admin());
