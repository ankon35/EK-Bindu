-- =====================================================================
-- নিউজকার্ড২৪ · Supabase ডেটাবেস
-- Supabase ড্যাশবোর্ড → SQL Editor এ পুরো ফাইলটা পেস্ট করে Run করুন।
-- একাধিকবার চালালেও সমস্যা নেই।
-- =====================================================================

-- ---------- অ্যাডমিন ----------
-- কারা পাবলিশ করতে পারবে। Authentication থেকে ইউজার বানিয়ে এখানে যোগ করুন
-- (নিচে make-admin অংশ দেখুন)।
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- সাইট সেটিং (একটাই সারি) ----------
create table if not exists public.settings (
  id         smallint primary key default 1 check (id = 1),
  name       text not null default 'নিউজকার্ড',
  suffix     text not null default '২৪',
  about      text not null default '',
  url        text not null default '',
  location   text not null default 'ঢাকা',
  updated_at timestamptz not null default now()
);
-- গুগল অ্যাডসেন্স: পাবলিশার আইডি আর জায়গা অনুযায়ী স্লট আইডি ({"top": "...", "mid": "...", "article": "...", "side": "..."})
alter table public.settings
  add column if not exists ads_client text not null default '',
  add column if not exists ads_slots jsonb not null default '{}'::jsonb;
alter table public.settings drop constraint if exists settings_ads_client_check;
alter table public.settings add constraint settings_ads_client_check check (ads_client = '' or ads_client ~ '^ca-pub-[0-9]{10,20}$');
alter table public.settings drop constraint if exists settings_ads_slots_check;
alter table public.settings add constraint settings_ads_slots_check check (jsonb_typeof(ads_slots) = 'object');
-- ফুটারের ফেসবুক পেজ: [{"name": "...", "url": "https://www.facebook.com/..."}]
alter table public.settings add column if not exists socials jsonb not null default '[]'::jsonb;
alter table public.settings drop constraint if exists settings_socials_check;
alter table public.settings add constraint settings_socials_check check (jsonb_typeof(socials) = 'array' and jsonb_array_length(socials) <= 12);
-- ন্যাভবারের আইকন: facebook, tiktok, youtube এর লিংক
alter table public.settings add column if not exists links jsonb not null default '{}'::jsonb;
alter table public.settings drop constraint if exists settings_links_check;
alter table public.settings add constraint settings_links_check check (jsonb_typeof(links) = 'object');
-- অ্যাডমিন থেকে আপলোড করা লোগো (স্টোরেজের পাবলিক লিংক); খালি থাকলে সাইটের নিজের লোগো
alter table public.settings add column if not exists logo text not null default '';
alter table public.settings drop constraint if exists settings_logo_check;
alter table public.settings add constraint settings_logo_check check (logo = '' or (logo ~ '^https://[^[:space:]"''<>()\\]+$' and length(logo) <= 500));
-- ফুটারে সম্পাদক আর মালিকানা
alter table public.settings
  add column if not exists editor text not null default '',
  add column if not exists owners text not null default '';

-- ---------- প্রধান সংবাদ (একটাই সারি) ----------
create table if not exists public.lead_story (
  id            smallint primary key default 1 check (id = 1),
  category      text not null default '',
  label         text not null default '',
  title         text not null default '',
  summary       text not null default '',
  body          text not null default '',
  image         text not null default '',
  author        text not null default '',
  updated_label text not null default 'এইমাত্র',
  updated_at    timestamptz not null default now()
);

-- ---------- ব্রেকিং টিকার ----------
create table if not exists public.ticker_items (
  id         bigint generated always as identity primary key,
  text       text not null check (char_length(text) between 1 and 300),
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- বিভাগ (ক্যাটাগরি) ----------
-- অ্যাডমিন প্যানেল থেকে যোগ, নাম বদল, ক্রম বদল। কার্ডে বিভাগের নামটাই লেখা থাকে
create table if not exists public.categories (
  id         bigint generated always as identity primary key,
  name       text not null unique check (char_length(name) between 1 and 60),
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  icon       text not null default 'layers' check (icon ~ '^[a-z0-9-]{1,40}$'),
  position   integer not null default 0,
  created_at timestamptz not null default now()
);
insert into public.categories (name, slug, icon, position) values
  ('শীর্ষ ফটোকার্ড', 'top-photocards', 'flame', 1),
  ('সর্বশেষ আপডেট', 'latest-updates', 'bell-ring', 2),
  ('শীর্ষ জাতীয় খবর', 'national', 'flag', 3),
  ('শীর্ষ আন্তর্জাতিক', 'international', 'earth', 4),
  ('বাড়ি বিক্রি', 'house-sale', 'house', 5),
  ('গাড়ি বিক্রি', 'car-sale', 'car-front', 6),
  ('সফলতার গল্প', 'success-stories', 'trophy', 7)
on conflict do nothing;

-- ---------- ভিডিও ----------
create table if not exists public.videos (
  id         bigint generated always as identity primary key,
  yt_id      text not null check (yt_id ~ '^[A-Za-z0-9_-]{11}$'),
  title      text not null default '',
  duration   text not null default '',
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- ফটোকার্ড ও সংবাদ ----------
create table if not exists public.cards (
  id         text primary key check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  status     text not null default 'draft' check (status in ('draft', 'published')),
  category   text not null,
  frame      text not null default 'crimson' check (frame in ('crimson', 'amber', 'teal', 'cobalt')),
  breaking   boolean not null default false,
  headline   text not null check (char_length(headline) between 1 and 300),
  tagline    text not null default '',
  body       text not null default '',
  image      text not null default '',
  date       date not null default current_date,
  shares     integer not null default 0 check (shares >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists cards_status_date_idx on public.cards (status, date desc);
-- পড়ার সংখ্যা আর অ্যাডমিনের "আলোচিত" সুইচ
alter table public.cards add column if not exists views integer not null default 0;
alter table public.cards add column if not exists trending boolean not null default false;
alter table public.cards drop constraint if exists cards_views_check;
alter table public.cards add constraint cards_views_check check (views >= 0);

-- updated_at নিজে থেকে বদলায়
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- শুধু পড়ার সংখ্যা বাড়লে সংবাদটা "হালনাগাদ" হয়নি
  if tg_table_name = 'cards' and (to_jsonb(new) - 'views' - 'updated_at') = (to_jsonb(old) - 'views' - 'updated_at') then
    return new;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();
drop trigger if exists lead_story_touch on public.lead_story;
create trigger lead_story_touch before update on public.lead_story
  for each row execute function public.touch_updated_at();
drop trigger if exists cards_touch on public.cards;
create trigger cards_touch before update on public.cards
  for each row execute function public.touch_updated_at();

-- ---------- টিকার আর ভিডিও একসাথে বদলানোর ফাংশন ----------
create or replace function public.replace_ticker(items text[])
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'শুধু অ্যাডমিন টিকার বদলাতে পারবেন' using errcode = '42501';
  end if;
  delete from public.ticker_items where true;
  insert into public.ticker_items (text, position)
  select trim(t), i::int
  from unnest(coalesce(items, '{}')) with ordinality as u(t, i)
  where char_length(trim(t)) > 0;
end;
$$;

create or replace function public.replace_videos(items jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'শুধু অ্যাডমিন ভিডিও বদলাতে পারবেন' using errcode = '42501';
  end if;
  delete from public.videos where true;
  insert into public.videos (yt_id, title, duration, position)
  select v ->> 'yt_id', coalesce(v ->> 'title', ''), coalesce(v ->> 'duration', ''), i::int
  from jsonb_array_elements(coalesce(items, '[]'::jsonb)) with ordinality as u(v, i);
end;
$$;

-- বিভাগের পুরো তালিকা একসাথে। নাম বদলালে (old থেকে name) সেই বিভাগের কার্ড আর প্রধান সংবাদও নতুন নাম পায়
create or replace function public.replace_categories(items jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'শুধু অ্যাডমিন বিভাগ বদলাতে পারবেন' using errcode = '42501';
  end if;
  update public.cards c set category = trim(v ->> 'name')
  from jsonb_array_elements(coalesce(items, '[]'::jsonb)) as v
  where coalesce(v ->> 'old', '') <> '' and c.category = v ->> 'old' and trim(v ->> 'name') <> v ->> 'old';
  update public.lead_story l set category = trim(v ->> 'name')
  from jsonb_array_elements(coalesce(items, '[]'::jsonb)) as v
  where coalesce(v ->> 'old', '') <> '' and l.category = v ->> 'old' and trim(v ->> 'name') <> v ->> 'old';
  delete from public.categories where true;
  insert into public.categories (name, slug, icon, position)
  select trim(v ->> 'name'), v ->> 'slug', coalesce(nullif(v ->> 'icon', ''), 'layers'), i::int
  from jsonb_array_elements(coalesce(items, '[]'::jsonb)) with ordinality as u(v, i)
  where char_length(trim(coalesce(v ->> 'name', ''))) > 0;
end;
$$;

-- ---------- অনুমতি ----------
grant usage on schema public to anon, authenticated;
grant select on public.settings, public.lead_story, public.ticker_items, public.categories, public.videos, public.cards to anon, authenticated;
grant insert, update, delete on public.settings, public.lead_story, public.ticker_items, public.categories, public.videos, public.cards to authenticated;
grant select on public.admins to anon, authenticated;
revoke all on function public.replace_ticker(text[]) from public, anon;
revoke all on function public.replace_videos(jsonb) from public, anon;
revoke all on function public.replace_categories(jsonb) from public, anon;
grant execute on function public.replace_ticker(text[]) to authenticated;
grant execute on function public.replace_videos(jsonb) to authenticated;
grant execute on function public.replace_categories(jsonb) to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- Row Level Security ----------
-- সবাই পড়তে পারে (খসড়া কার্ড শুধু অ্যাডমিন), লিখতে পারে শুধু অ্যাডমিন
alter table public.admins       enable row level security;
alter table public.settings     enable row level security;
alter table public.lead_story   enable row level security;
alter table public.ticker_items enable row level security;
alter table public.categories   enable row level security;
alter table public.videos       enable row level security;
alter table public.cards        enable row level security;

drop policy if exists "admins read own" on public.admins;
create policy "admins read own" on public.admins
  for select to anon, authenticated using (user_id = (select auth.uid()));

drop policy if exists "public read" on public.settings;
create policy "public read" on public.settings for select to anon, authenticated using (true);

drop policy if exists "public read" on public.lead_story;
create policy "public read" on public.lead_story for select to anon, authenticated using (true);

drop policy if exists "public read" on public.ticker_items;
create policy "public read" on public.ticker_items for select to anon, authenticated using (true);

drop policy if exists "public read" on public.categories;
create policy "public read" on public.categories for select to anon, authenticated using (true);

drop policy if exists "public read" on public.videos;
create policy "public read" on public.videos for select to anon, authenticated using (true);

drop policy if exists "public read published" on public.cards;
create policy "public read published" on public.cards for select to anon, authenticated
  using (status = 'published' or public.is_admin());

-- লেখা, বদলানো, মোছা: শুধু অ্যাডমিন
do $$
declare t text;
begin
  foreach t in array array['settings', 'lead_story', 'ticker_items', 'categories', 'videos', 'cards'] loop
    execute format('drop policy if exists "admin write" on public.%I', t);
    execute format('drop policy if exists "admin insert" on public.%I', t);
    execute format('drop policy if exists "admin update" on public.%I', t);
    execute format('drop policy if exists "admin delete" on public.%I', t);
    execute format('create policy "admin insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "admin update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "admin delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;

-- ---------- ছবির স্টোরেজ ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "images public read" on storage.objects;
create policy "images public read" on storage.objects for select to anon, authenticated
  using (bucket_id = 'images');
drop policy if exists "images admin insert" on storage.objects;
create policy "images admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and public.is_admin());
drop policy if exists "images admin update" on storage.objects;
create policy "images admin update" on storage.objects for update to authenticated
  using (bucket_id = 'images' and public.is_admin());
drop policy if exists "images admin delete" on storage.objects;
create policy "images admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'images' and public.is_admin());

-- ---------- লাইভ আপডেট (Realtime) ----------
-- পাবলিশ করলে খোলা সাইট নিজে থেকে আপডেট হয়
do $$
declare t text;
begin
  foreach t in array array['settings', 'lead_story', 'ticker_items', 'categories', 'videos', 'cards'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- =====================================================================
-- অ্যাডমিন পাসওয়ার্ড
-- অ্যাডমিন প্যানেলে শুধু পাসওয়ার্ড লাগে। পেছনে একটা লুকানো অ্যাকাউন্ট আছে
-- (admin@ek-bindu.local), পাসওয়ার্ড bcrypt হ্যাশ হয়ে auth.users এ থাকে।
-- শুরুর পাসওয়ার্ড: admin. প্যানেলের সাইট সেটিং থেকে বদলানো যায়।
-- =====================================================================
do $$
declare uid uuid;
begin
  select id into uid from auth.users where email = 'admin@ek-bindu.local';
  if uid is null then
    uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', 'admin@ek-bindu.local',
      extensions.crypt('admin', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (uid::text, uid, jsonb_build_object('sub', uid::text, 'email', 'admin@ek-bindu.local', 'email_verified', true),
      'email', now(), now(), now());
  end if;
  insert into public.admins (user_id) values (uid) on conflict do nothing;
end $$;

-- পাসওয়ার্ড বদলানো: আগের পাসওয়ার্ড মিললে তবেই
create or replace function public.change_admin_password(old_password text, new_password text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.admins where user_id = uid) then
    raise exception 'শুধু অ্যাডমিন পাসওয়ার্ড বদলাতে পারবেন' using errcode = '42501';
  end if;
  if char_length(coalesce(new_password, '')) < 5 then
    raise exception 'নতুন পাসওয়ার্ড কমপক্ষে ৫ অক্ষরের হতে হবে' using errcode = '22023';
  end if;
  if not exists (
    select 1 from auth.users
    where id = uid and encrypted_password = extensions.crypt(coalesce(old_password, ''), encrypted_password)
  ) then
    raise exception 'আগের পাসওয়ার্ড মেলেনি' using errcode = '28P01';
  end if;
  update auth.users
  set encrypted_password = extensions.crypt(new_password, extensions.gen_salt('bf')), updated_at = now()
  where id = uid;
end;
$$;
revoke all on function public.change_admin_password(text, text) from public, anon;
grant execute on function public.change_admin_password(text, text) to authenticated;

-- পাঠক একটা সংবাদ খুললে পড়ার সংখ্যা এক বাড়ে। শুধু প্রকাশিত কার্ডে, আর কিছু বদলায় না
create or replace function public.bump_view(card_id text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.cards set views = views + 1 where id = card_id and status = 'published';
$$;
revoke all on function public.bump_view(text) from public;
grant execute on function public.bump_view(text) to anon, authenticated;

-- ── অ্যানালিটিক্স: পাতা দেখা, পড়ার সময়, অ্যাডমিন সারাংশ ──
-- ---------- অ্যানালিটিক্স ----------
-- প্রতিটা পাতা খোলা এক সারি। পাঠক চেনা হয় ব্রাউজারে রাখা এলোমেলো আইডি দিয়ে; নাম, ইমেইল বা IP রাখা হয় না
create table if not exists public.page_views (
  id       bigint generated always as identity primary key,
  at       timestamptz not null default now(),
  visitor  text not null check (visitor ~ '^[A-Za-z0-9-]{8,64}$'),
  path     text not null check (char_length(path) between 1 and 300),
  card_id  text check (card_id is null or char_length(card_id) <= 64),
  seconds  integer not null default 0 check (seconds between 0 and 1800)
);
create index if not exists page_views_at_idx on public.page_views (at);
create index if not exists page_views_card_idx on public.page_views (card_id, at) where card_id is not null;
alter table public.page_views enable row level security;
revoke all on public.page_views from anon, authenticated;

-- পাতা খোলা লেখা। সংবাদ হলে আর bump সত্য হলে কার্ডের পড়ার সংখ্যাও এক বাড়ে
create or replace function public.track_view(p_visitor text, p_path text, p_card text, p_bump boolean)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id bigint;
  card text := case when p_card = 'lead' or exists (select 1 from public.cards where id = p_card and status = 'published') then p_card end;
begin
  insert into public.page_views (visitor, path, card_id) values (p_visitor, left(p_path, 300), card) returning id into new_id;
  if p_bump and card is not null and card <> 'lead' then
    update public.cards set views = views + 1 where id = card;
  end if;
  return new_id;
end;
$$;

-- পাঠক কত সেকেন্ড পাতায় ছিলেন। শুধু নিজের সারি, এক দিনের মধ্যে, ৩০ মিনিট পর্যন্ত
create or replace function public.track_time(p_id bigint, p_visitor text, p_seconds integer)
returns void
language sql
security definer
set search_path = public
as $$
  update public.page_views set seconds = least(1800, greatest(seconds, coalesce(p_seconds, 0)))
  where id = p_id and visitor = p_visitor and at > now() - interval '1 day';
$$;

revoke all on function public.track_view(text, text, text, boolean) from public;
revoke all on function public.track_time(bigint, text, integer) from public;
grant execute on function public.track_view(text, text, text, boolean) to anon, authenticated;
grant execute on function public.track_time(bigint, text, integer) to anon, authenticated;

-- অ্যাডমিনের অ্যানালিটিক্স পাতার সব হিসাব একবারে (বাংলাদেশ সময় ধরে দিন)
create or replace function public.analytics_summary(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_to < p_from or p_to - p_from > 366 then
    raise exception 'bad range' using errcode = '22023';
  end if;

  with v as (
    select pv.*, (pv.at at time zone 'Asia/Dhaka') as lt
    from public.page_views pv
    where pv.at >= (p_from::timestamp at time zone 'Asia/Dhaka')
      and pv.at < ((p_to + 1)::timestamp at time zone 'Asia/Dhaka')
  ),
  reads as (
    select v.*, case when v.card_id = 'lead' then 'প্রধান সংবাদ' else c.category end as category
    from v left join public.cards c on c.id = v.card_id
    where v.card_id is not null
  )
  select jsonb_build_object(
    'from', p_from, 'to', p_to,
    'totals', (select jsonb_build_object(
        'views', count(*),
        'visitors', count(distinct visitor),
        'reads', count(*) filter (where card_id is not null),
        'readers', count(distinct visitor) filter (where card_id is not null),
        'avg_read', coalesce(round(avg(seconds) filter (where card_id is not null and seconds > 0)), 0),
        'read_seconds', coalesce(sum(seconds) filter (where card_id is not null), 0)) from v),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'visitors', coalesce(a.visitors, 0), 'views', coalesce(a.views, 0), 'reads', coalesce(a.reads, 0)) order by d.day), '[]')
      from (select generate_series(p_from, p_to, interval '1 day')::date as day) d
      left join (select lt::date as day, count(distinct visitor) as visitors, count(*) as views, count(*) filter (where card_id is not null) as reads from v group by 1) a using (day)),
    'hourly', (select coalesce(jsonb_agg(jsonb_build_object('hour', h.hour, 'views', coalesce(a.views, 0)) order by h.hour), '[]')
      from (select generate_series(0, 23) as hour) h
      left join (select extract(hour from lt)::int as hour, count(*) as views from v group by 1) a using (hour)),
    'cards', (select coalesce(jsonb_agg(x order by (x->>'reads')::int desc, (x->>'avg_read')::int desc), '[]') from (
        select jsonb_build_object('id', r.card_id, 'reads', count(*), 'readers', count(distinct r.visitor),
          'avg_read', coalesce(round(avg(r.seconds) filter (where r.seconds > 0)), 0), 'category', max(r.category)) as x
        from reads r group by r.card_id order by count(*) desc limit 10) t),
    'categories', (select coalesce(jsonb_agg(x order by (x->>'reads')::int desc), '[]') from (
        select jsonb_build_object('category', coalesce(r.category, 'অন্যান্য'), 'reads', count(*), 'readers', count(distinct r.visitor),
          'avg_read', coalesce(round(avg(r.seconds) filter (where r.seconds > 0)), 0)) as x
        from reads r group by coalesce(r.category, 'অন্যান্য')) t),
    'monthly', (select coalesce(jsonb_agg(jsonb_build_object('month', to_char(m.month, 'YYYY-MM'), 'visitors', coalesce(a.visitors, 0), 'views', coalesce(a.views, 0)) order by m.month), '[]')
      from (select generate_series(date_trunc('month', p_to::timestamp) - interval '11 months', date_trunc('month', p_to::timestamp), interval '1 month')::date as month) m
      left join (
        select date_trunc('month', pv.at at time zone 'Asia/Dhaka')::date as month, count(distinct visitor) as visitors, count(*) as views
        from public.page_views pv
        where pv.at >= ((date_trunc('month', p_to::timestamp) - interval '11 months') at time zone 'Asia/Dhaka')
          and pv.at < ((date_trunc('month', p_to::timestamp) + interval '1 month') at time zone 'Asia/Dhaka')
        group by 1) a using (month))
  ) into result;
  return result;
end;
$$;
revoke all on function public.analytics_summary(date, date) from public;
grant execute on function public.analytics_summary(date, date) to authenticated;

revoke execute on function public.analytics_summary(date, date) from anon;
