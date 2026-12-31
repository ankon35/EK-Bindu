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

-- ---------- মেম্বার ----------
-- প্যানেলে যারা ঢোকে। super: সব অনুমতি, মেম্বার যোগ করতে পারে। member: perms এ যা আছে শুধু সেটুকু
--   cards ফটোকার্ড আপলোড (নিজের) · cards_all সবার ফটোকার্ড · analytics · categories · ticker · lead · video · site
create table if not exists public.members (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  name       text not null default '' check (char_length(name) <= 80),
  role       text not null default 'member' check (role in ('super', 'member')),
  perms      text[] not null default '{}'
             check (perms <@ array['cards', 'cards_all', 'analytics', 'categories', 'ticker', 'lead', 'video', 'site']),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
-- আগের admins টেবিলের অ্যাকাউন্ট সুপার অ্যাডমিন হয়
insert into public.members (user_id, email, role)
select a.user_id, u.email, 'super' from public.admins a join auth.users u on u.id = a.user_id
on conflict (user_id) do nothing;

-- চালু থাকা যেকোনো মেম্বার (খসড়া দেখা, ছবি আপলোড)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.members where user_id = auth.uid() and active);
$$;

create or replace function public.is_super()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.members where user_id = auth.uid() and active and role = 'super');
$$;

-- সুপার অ্যাডমিনের সব অনুমতি; মেম্বারের শুধু যা দেওয়া হয়েছে
create or replace function public.has_perm(p text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.members where user_id = auth.uid() and active and (role = 'super' or p = any (perms)));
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
-- প্রচ্ছদের বিভাগ কার্ড: ছোট বর্ণনা, ডান পাশের ছবি, নিচে ফেসবুক পেজের নাম আর লিংক
alter table public.categories add column if not exists blurb   text not null default '';
alter table public.categories add column if not exists image   text not null default '';
alter table public.categories add column if not exists fb_name text not null default '';
alter table public.categories add column if not exists fb_url  text not null default '';
alter table public.categories drop constraint if exists categories_card_check;
alter table public.categories add constraint categories_card_check check (
  char_length(blurb) <= 120 and char_length(fb_name) <= 60
  and (image = '' or (image ~ '^https://[^[:space:]"''<>()\\]+$' and char_length(image) <= 500))
  and (fb_url = '' or (fb_url ~* '^https://([a-z0-9-]+\.)*(facebook\.com|fb\.com|fb\.me)(/[^[:space:]"''<>]*)?$' and char_length(fb_url) <= 300)));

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
-- কোন মেম্বার বানিয়েছে। মেম্বার মুছে গেলেও কার্ড থাকে, তাই foreign key নেই
alter table public.cards add column if not exists created_by uuid;
create index if not exists cards_created_by_idx on public.cards (created_by, created_at);

-- নতুন কার্ডে বানানো মেম্বারের আইডি নিজে বসে; পরে আর বদলায় না
create or replace function public.cards_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce(auth.uid(), new.created_by);
    new.created_at := now();
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;
drop trigger if exists cards_owner on public.cards;
create trigger cards_owner before insert or update on public.cards
  for each row execute function public.cards_owner();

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
  if not public.has_perm('ticker') then
    raise exception 'টিকার বদলানোর অনুমতি নেই' using errcode = '42501';
  end if;
  -- সবচেয়ে নতুনটা তালিকার প্রথমে; শুধু প্রথম ৩০টি রাখা হয়, বাকিগুলো ডেটাবেস থেকে মুছে যায়
  delete from public.ticker_items where true;
  insert into public.ticker_items (text, position)
  select t, row_number() over (order by i)::int
  from (select trim(t) as t, i from unnest(coalesce(items, '{}')) with ordinality as u(t, i) where char_length(trim(t)) > 0) x
  order by i
  limit 30;
end;
$$;
-- আগে জমে থাকা পুরোনো শিরোনাম: প্রথম ৩০টির পরেরগুলো মুছে দিই
delete from public.ticker_items where id in (select id from public.ticker_items order by position, id offset 30);

create or replace function public.replace_videos(items jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not public.has_perm('video') then
    raise exception 'ভিডিও বদলানোর অনুমতি নেই' using errcode = '42501';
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
security definer
set search_path = public
as $$
declare
  prev jsonb;
begin
  if not public.has_perm('categories') then
    raise exception 'বিভাগ বদলানোর অনুমতি নেই' using errcode = '42501';
  end if;
  update public.cards c set category = trim(v ->> 'name')
  from jsonb_array_elements(coalesce(items, '[]'::jsonb)) as v
  where coalesce(v ->> 'old', '') <> '' and c.category = v ->> 'old' and trim(v ->> 'name') <> v ->> 'old';
  update public.lead_story l set category = trim(v ->> 'name')
  from jsonb_array_elements(coalesce(items, '[]'::jsonb)) as v
  where coalesce(v ->> 'old', '') <> '' and l.category = v ->> 'old' and trim(v ->> 'name') <> v ->> 'old';
  -- পুরোনো অ্যাপ কার্ডের ঘরগুলো না পাঠালে আগের মানই থাকে (লিংক দিয়ে মিলিয়ে)
  select coalesce(jsonb_object_agg(c.slug, jsonb_build_object('blurb', c.blurb, 'image', c.image, 'fb_name', c.fb_name, 'fb_url', c.fb_url)), '{}')
    into prev from public.categories c;
  delete from public.categories where true;
  insert into public.categories (name, slug, icon, position, blurb, image, fb_name, fb_url)
  select trim(v ->> 'name'), v ->> 'slug', coalesce(nullif(v ->> 'icon', ''), 'layers'), i::int,
    trim(case when v ? 'blurb'   then coalesce(v ->> 'blurb', '')   else coalesce(prev -> (v ->> 'slug') ->> 'blurb', '') end),
    trim(case when v ? 'image'   then coalesce(v ->> 'image', '')   else coalesce(prev -> (v ->> 'slug') ->> 'image', '') end),
    trim(case when v ? 'fb_name' then coalesce(v ->> 'fb_name', '') else coalesce(prev -> (v ->> 'slug') ->> 'fb_name', '') end),
    trim(case when v ? 'fb_url'  then coalesce(v ->> 'fb_url', '')  else coalesce(prev -> (v ->> 'slug') ->> 'fb_url', '') end)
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
revoke all on function public.is_super() from public, anon;
revoke all on function public.has_perm(text) from public, anon;
grant execute on function public.is_super() to authenticated;
grant execute on function public.has_perm(text) to authenticated;
grant select on public.members to authenticated;

-- ---------- Row Level Security ----------
-- সবাই পড়তে পারে (খসড়া কার্ড শুধু অ্যাডমিন), লিখতে পারে শুধু অ্যাডমিন
alter table public.admins       enable row level security;
alter table public.members      enable row level security;
alter table public.settings     enable row level security;
alter table public.lead_story   enable row level security;
alter table public.ticker_items enable row level security;
alter table public.categories   enable row level security;
alter table public.videos       enable row level security;
alter table public.cards        enable row level security;

drop policy if exists "admins read own" on public.admins;
create policy "admins read own" on public.admins
  for select to anon, authenticated using (user_id = (select auth.uid()));

-- নিজের সারি সবাই, সবার সারি শুধু সুপার অ্যাডমিন। লেখা শুধু নিচের ফাংশন দিয়ে
drop policy if exists "member read" on public.members;
create policy "member read" on public.members
  for select to authenticated using (user_id = (select auth.uid()) or (select public.is_super()));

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

-- লেখা, বদলানো, মোছা: যে মেম্বারের সেই অংশের অনুমতি আছে
do $$
declare t text; p text;
begin
  for t, p in select * from (values ('settings', 'site'), ('lead_story', 'lead'), ('ticker_items', 'ticker'),
      ('categories', 'categories'), ('videos', 'video'), ('cards', null)) as v(t, p) loop
    execute format('drop policy if exists "admin write" on public.%I', t);
    execute format('drop policy if exists "admin insert" on public.%I', t);
    execute format('drop policy if exists "admin update" on public.%I', t);
    execute format('drop policy if exists "admin delete" on public.%I', t);
    if p is not null then
      execute format('create policy "admin insert" on public.%I for insert to authenticated with check ((select public.has_perm(%L)))', t, p);
      execute format('create policy "admin update" on public.%I for update to authenticated using ((select public.has_perm(%L))) with check ((select public.has_perm(%L)))', t, p, p);
      execute format('create policy "admin delete" on public.%I for delete to authenticated using ((select public.has_perm(%L)))', t, p);
    end if;
  end loop;
end $$;
-- ফটোকার্ড: cards অনুমতিতে শুধু নিজের, cards_all এ সবার
create policy "admin insert" on public.cards for insert to authenticated
  with check ((select public.has_perm('cards_all')) or ((select public.has_perm('cards')) and created_by = (select auth.uid())));
create policy "admin update" on public.cards for update to authenticated
  using ((select public.has_perm('cards_all')) or ((select public.has_perm('cards')) and created_by = (select auth.uid())))
  with check ((select public.has_perm('cards_all')) or ((select public.has_perm('cards')) and created_by = (select auth.uid())));
create policy "admin delete" on public.cards for delete to authenticated
  using ((select public.has_perm('cards_all')) or ((select public.has_perm('cards')) and created_by = (select auth.uid())));

-- ---------- ছবির স্টোরেজ ----------
-- ছবি এখন Cloudflare R2 তে (নিচে "ছবি Cloudflare R2 তে" অংশ)। Supabase Storage এ কোনো বাকেট বা পলিসি নেই,
-- তাই Supabase থেকে কখনো ছবি যায় না (স্টোরেজ আর "Cached Egress" শূন্য থাকে)
drop policy if exists "images public read" on storage.objects;
drop policy if exists "images admin insert" on storage.objects;
drop policy if exists "images admin update" on storage.objects;
drop policy if exists "images admin delete" on storage.objects;
do $$
begin
  if exists (select 1 from storage.buckets where id = 'images') and not exists (select 1 from storage.objects where bucket_id = 'images') then
    perform set_config('storage.allow_delete_query', 'true', true);
    delete from storage.buckets where id = 'images';
  end if;
end $$;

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

-- পাসওয়ার্ড বদলানো: আগের পাসওয়ার্ড মিললে তবেই
create or replace function public.change_admin_password(old_password text, new_password text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not public.is_admin() then
    raise exception 'শুধু মেম্বার পাসওয়ার্ড বদলাতে পারবেন' using errcode = '42501';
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
-- পুরোনো bump_view আর ব্যবহার হয় না (track_view ই পড়ার সংখ্যা বাড়ায়); যে কেউ সীমা ছাড়া ডাকতে পারত, তাই সরানো
drop function if exists public.bump_view(text);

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
-- ── অপব্যবহার ঠেকানো: পাঠক গোনার ফাংশন যে কেউ ডাকতে পারে, তাই এক মিনিটে কতবার তার সীমা ──
-- rate_hits এ শুধু চাবি থাকে: পাঠকের এলোমেলো আইডি, আর IP এর এক দিকের হ্যাশ (গোপন লবণ দিয়ে; আসল IP কোথাও রাখা হয় না)।
-- ১৫ মিনিটের পুরোনো সারি নিজে থেকে মুছে যায়
create table if not exists public.rate_hits (k text not null, at timestamptz not null default now());
create index if not exists rate_hits_k_at_idx on public.rate_hits (k, at);
alter table public.rate_hits enable row level security;
revoke all on public.rate_hits from anon, authenticated;
create table if not exists public.app_secret (id int primary key default 1 check (id = 1), salt text not null default replace(gen_random_uuid()::text, '-', ''));
insert into public.app_secret default values on conflict (id) do nothing;
alter table public.app_secret enable row level security;
revoke all on public.app_secret from anon, authenticated;

create or replace function public.rate_ok(p_key text, p_max int, p_win interval)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare n int;
begin
  if random() < 0.02 then delete from public.rate_hits where at < now() - interval '15 minutes'; end if;
  select count(*) into n from public.rate_hits where k = p_key and at > now() - p_win;
  if n >= p_max then return false; end if;
  insert into public.rate_hits (k) values (p_key);
  return true;
end;
$$;
revoke all on function public.rate_ok(text, int, interval) from public, anon, authenticated;

create or replace function public.track_view(p_visitor text, p_path text, p_card text, p_bump boolean)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  new_id bigint;
  card text;
  hdr json := nullif(current_setting('request.headers', true), '')::json;
  ip text := coalesce(hdr->>'cf-connecting-ip', hdr->>'x-real-ip', nullif(trim(split_part(coalesce(hdr->>'x-forwarded-for', ''), ',', 1)), ''));
begin
  -- ব্রাউজারের আইডি আর পাতার ঠিকানা ঠিক আকারের না হলে কিছুই লেখা হয় না
  if p_visitor is null or p_visitor !~ '^[A-Za-z0-9-]{8,64}$' or p_path is null or left(p_path, 1) <> '/' then return null; end if;
  -- একই IP থেকে মিনিটে ৩০০ (অনেকে এক মোবাইল নেটওয়ার্কের একই IP তে থাকেন), একই ব্রাউজার থেকে মিনিটে ৩০
  if ip is not null and not public.rate_ok('ip:' || md5(ip || (select salt from public.app_secret where id = 1)), 300, interval '1 minute') then return null; end if;
  if not public.rate_ok('v:' || p_visitor, 30, interval '1 minute') then return null; end if;
  card := case when p_card = 'lead' or exists (select 1 from public.cards where id = p_card and status = 'published') then p_card end;
  -- একই ব্রাউজারে একই সংবাদ ৬ ঘণ্টায় একবারই "পড়া" বাড়ায় (ব্রাউজারের হিসাব মুছে দিলেও)
  if p_bump and card is not null and card <> 'lead'
     and not exists (select 1 from public.page_views where card_id = card and visitor = p_visitor and at > now() - interval '6 hours') then
    update public.cards set views = views + 1 where id = card;
  end if;
  insert into public.page_views (visitor, path, card_id) values (p_visitor, left(p_path, 300), card) returning id into new_id;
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
-- পুরনো মাসের পাঠক গোনার মোট হিসাব। বিস্তারিত পেজভিউ (page_views) রাখা হয় এই মাস আর আগের ৩ মাসের;
-- তার আগের মাসগুলো মোছার আগে এখানে মাসের মোট জমা হয় (db_guard), যেন বছরের চার্ট ঠিক থাকে আর ডেটাবেস ছোট থাকে
create table if not exists public.views_monthly (
  month date primary key,
  visitors bigint not null default 0,
  views bigint not null default 0
);
alter table public.views_monthly enable row level security;
revoke all on public.views_monthly from anon, authenticated;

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
  if not public.has_perm('analytics') then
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
        select u.month, sum(u.visitors)::bigint as visitors, sum(u.views)::bigint as views from (
          select date_trunc('month', pv.at at time zone 'Asia/Dhaka')::date as month, count(distinct visitor) as visitors, count(*) as views
          from public.page_views pv
          where pv.at >= ((date_trunc('month', p_to::timestamp) - interval '11 months') at time zone 'Asia/Dhaka')
            and pv.at < ((date_trunc('month', p_to::timestamp) + interval '1 month') at time zone 'Asia/Dhaka')
          group by 1
          union all
          select vm.month, vm.visitors, vm.views from public.views_monthly vm
          where vm.month >= (date_trunc('month', p_to::timestamp) - interval '11 months')::date
            and vm.month <= date_trunc('month', p_to::timestamp)::date) u
        group by u.month) a using (month))
  ) into result;
  return result;
end;
$$;
revoke all on function public.analytics_summary(date, date) from public;
grant execute on function public.analytics_summary(date, date) to authenticated;

revoke execute on function public.analytics_summary(date, date) from anon;

-- =====================================================================
-- মেম্বার ব্যবস্থাপনা
-- প্যানেলে ইমেইল আর পাসওয়ার্ড দিয়ে ঢুকতে হয়। প্রথম সুপার অ্যাডমিন বানাতে SQL Editor এ একবার চালান
-- (ইমেইল আর পাসওয়ার্ড নিজের মতো বদলে):
--   select public.make_super('you@example.com', 'your-password');
-- এরপর বাকি মেম্বার প্যানেলের "মেম্বার" পাতা থেকে যোগ হয়।
-- =====================================================================

-- auth.users আর auth.identities এ নতুন অ্যাকাউন্ট (পাসওয়ার্ড bcrypt হ্যাশ হয়ে থাকে)
create or replace function public.new_auth_user(p_email text, p_password text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := gen_random_uuid();
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', p_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (uid::text, uid, jsonb_build_object('sub', uid::text, 'email', p_email, 'email_verified', true),
    'email', now(), now(), now());
  return uid;
end;
$$;
revoke all on function public.new_auth_user(text, text) from public, anon, authenticated;

-- শুধু SQL Editor থেকে: সুপার অ্যাডমিন বানায়, অথবা থাকলে পাসওয়ার্ড নতুন করে বসায়
create or replace function public.make_super(p_email text, p_password text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid; e text := lower(trim(p_email));
begin
  if char_length(coalesce(p_password, '')) < 5 then raise exception 'পাসওয়ার্ড কমপক্ষে ৫ অক্ষর'; end if;
  select id into uid from auth.users where lower(email) = e;
  if uid is null then uid := public.new_auth_user(e, p_password);
  else update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now() where id = uid;
  end if;
  insert into public.members (user_id, email, role, active) values (uid, e, 'super', true)
  on conflict (user_id) do update set role = 'super', active = true, email = excluded.email;
  return uid;
end;
$$;
revoke all on function public.make_super(text, text) from public, anon, authenticated;

create or replace function public.clean_perms(p text[])
returns text[]
language sql
immutable
set search_path = ''
as $$
  select coalesce(array_agg(distinct x order by x), '{}')
  from unnest(coalesce(p, '{}')) as x
  where x = any (array['cards', 'cards_all', 'analytics', 'categories', 'ticker', 'lead', 'video', 'site']);
$$;

create or replace function public.create_member(p_email text, p_password text, p_name text, p_perms text[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid; e text := lower(trim(coalesce(p_email, '')));
begin
  if not public.is_super() then raise exception 'শুধু সুপার অ্যাডমিন মেম্বার যোগ করতে পারেন' using errcode = '42501'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'ইমেইল ঠিক নেই' using errcode = '22023'; end if;
  if char_length(coalesce(p_password, '')) < 5 then raise exception 'পাসওয়ার্ড কমপক্ষে ৫ অক্ষরের হতে হবে' using errcode = '22023'; end if;
  if exists (select 1 from auth.users where lower(email) = e) then raise exception 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে' using errcode = '23505'; end if;
  uid := public.new_auth_user(e, p_password);
  insert into public.members (user_id, email, name, role, perms)
  values (uid, e, left(trim(coalesce(p_name, '')), 80), 'member', public.clean_perms(p_perms));
  return uid;
end;
$$;

-- নাম, অনুমতি, চালু/বন্ধ। সুপার অ্যাডমিনের শুধু নাম বদলায়
create or replace function public.update_member(p_user uuid, p_name text, p_perms text[], p_active boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_super() then raise exception 'শুধু সুপার অ্যাডমিন মেম্বার বদলাতে পারেন' using errcode = '42501'; end if;
  update public.members set name = left(trim(coalesce(p_name, '')), 80) where user_id = p_user;
  update public.members set perms = public.clean_perms(p_perms), active = coalesce(p_active, active)
  where user_id = p_user and role = 'member';
  if not found and not exists (select 1 from public.members where user_id = p_user) then
    raise exception 'মেম্বার পাওয়া যায়নি' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.set_member_password(p_user uuid, p_password text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_super() then raise exception 'শুধু সুপার অ্যাডমিন পাসওয়ার্ড বসাতে পারেন' using errcode = '42501'; end if;
  if char_length(coalesce(p_password, '')) < 5 then raise exception 'পাসওয়ার্ড কমপক্ষে ৫ অক্ষরের হতে হবে' using errcode = '22023'; end if;
  if not exists (select 1 from public.members where user_id = p_user and role = 'member') then
    raise exception 'মেম্বার পাওয়া যায়নি' using errcode = 'P0002';
  end if;
  update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now()
  where id = p_user;
end;
$$;

-- অ্যাকাউন্ট মুছে যায়; তার বানানো ফটোকার্ড সাইটে থেকে যায়
create or replace function public.delete_member(p_user uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_super() then raise exception 'শুধু সুপার অ্যাডমিন মেম্বার মুছতে পারেন' using errcode = '42501'; end if;
  if not exists (select 1 from public.members where user_id = p_user and role = 'member') then
    raise exception 'মেম্বার পাওয়া যায়নি' using errcode = 'P0002';
  end if;
  delete from auth.users where id = p_user;
end;
$$;

-- সুপার অ্যাডমিনের মেম্বার তালিকা, প্রত্যেকের মোট পোস্ট আর শেষ লগইন সহ
create or replace function public.list_members()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_super() then raise exception 'not allowed' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', m.user_id, 'email', m.email, 'name', m.name, 'role', m.role, 'perms', m.perms, 'active', m.active,
      'created_at', m.created_at, 'last_sign_in', u.last_sign_in_at,
      'posts', (select count(*) from public.cards c where c.created_by = m.user_id),
      'last_post', (select max(c.created_at) from public.cards c where c.created_by = m.user_id))
      order by m.role = 'super' desc, m.created_at)
    from public.members m join auth.users u on u.id = m.user_id), '[]'::jsonb);
end;
$$;

-- পোস্টের হিসাব (বাংলাদেশ সময়ে দিন ধরে)। মেম্বার শুধু নিজেরটা পায়; সুপার অ্যাডমিন সবার বা যেকোনো একজনের
create or replace function public.post_stats(p_from date, p_to date, p_user uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  sup boolean := public.is_super();
  target uuid := p_user;
  t date;
  result jsonb;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  if not sup then target := auth.uid(); end if;
  if p_from is null or p_to is null then raise exception 'তারিখ দিন' using errcode = '22023'; end if;
  if p_from > p_to then t := p_from; p_from := p_to; p_to := t; end if;
  if p_to - p_from > 366 then p_from := p_to - 366; end if;

  with c as (
    select id, headline, status, category, views, created_by, (created_at at time zone 'Asia/Dhaka') as at
    from public.cards where target is null or created_by = target
  ), r as (
    select * from c where at::date between p_from and p_to
  )
  select jsonb_build_object(
    'from', p_from, 'to', p_to, 'user', target,
    'totals', (select jsonb_build_object('posts', count(*), 'published', count(*) filter (where status = 'published'),
      'drafts', count(*) filter (where status = 'draft'), 'views', coalesce(sum(views), 0), 'days', count(distinct at::date)) from r),
    'all_time', (select count(*) from c),
    'daily', (select jsonb_agg(jsonb_build_object('day', d::date, 'posts', (select count(*) from r where r.at::date = d::date)) order by d)
      from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') as d),
    'monthly', (select jsonb_agg(jsonb_build_object('month', to_char(m, 'YYYY-MM'), 'posts',
        (select count(*) from c where date_trunc('month', c.at) = m)) order by m)
      from generate_series(date_trunc('month', p_to::timestamp) - interval '11 months', date_trunc('month', p_to::timestamp), interval '1 month') as m),
    'members', case when sup and target is null then (
      select jsonb_agg(x order by (x ->> 'posts')::int desc, x ->> 'name') from (
        select jsonb_build_object('id', m.user_id, 'name', m.name, 'email', m.email, 'role', m.role, 'active', m.active,
          'posts', count(r.id), 'published', count(r.id) filter (where r.status = 'published'),
          'views', coalesce(sum(r.views), 0), 'days', count(distinct r.at::date),
          'last_post', to_char(max(r.at), 'YYYY-MM-DD"T"HH24:MI')) as x
        from public.members m left join r on r.created_by = m.user_id
        group by m.user_id) s) end,
    'others', case when sup and target is null then
      (select count(*) from r where r.created_by is null or not exists (select 1 from public.members m where m.user_id = r.created_by)) end,
    'posts', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'headline', headline, 'status', status, 'category', category,
        'views', views, 'by', created_by, 'at', to_char(at, 'YYYY-MM-DD"T"HH24:MI')) order by at desc)
      from (select * from r order by at desc limit 100) p), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['create_member(text, text, text, text[])', 'update_member(uuid, text, text[], boolean)',
      'set_member_password(uuid, text)', 'delete_member(uuid)', 'list_members()', 'post_stats(date, date, uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- পোস্টের লিডারবোর্ড: চালু থাকা প্রত্যেক মেম্বার কয়টা ফটোকার্ড বানিয়েছেন (বাংলাদেশ সময়ে দিন ধরে)।
-- p_period: today (আজ), 7 (শেষ ৭ দিন), 30 (শেষ ৩০ দিন), month (এই মাস)।
-- সব মেম্বার দেখতে পারেন (প্রতিযোগিতার জন্য); ইমেইল দেওয়া হয় না, নাম না থাকলে ইমেইলের @ এর আগের অংশ
create or replace function public.leaderboard(p_period text default 'today')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  t date := (now() at time zone 'Asia/Dhaka')::date;
  f date := case p_period when '7' then t - 6 when '30' then t - 29 when 'month' then date_trunc('month', t)::date else t end;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  return jsonb_build_object('period', coalesce(p_period, 'today'), 'from', f, 'to', t, 'me', auth.uid(), 'rows', coalesce((
    select jsonb_agg(x order by (x ->> 'posts')::int desc, x ->> 'last' nulls last, x ->> 'name') from (
      select jsonb_build_object('id', m.user_id, 'name', coalesce(nullif(m.name, ''), split_part(m.email, '@', 1)), 'role', m.role,
        'posts', count(c.id), 'published', count(c.id) filter (where c.status = 'published'),
        'last', to_char(max(c.created_at at time zone 'Asia/Dhaka'), 'YYYY-MM-DD"T"HH24:MI')) as x
      from public.members m
      left join public.cards c on c.created_by = m.user_id and (c.created_at at time zone 'Asia/Dhaka')::date between f and t
      where m.active
      group by m.user_id) s), '[]'::jsonb));
end;
$$;
revoke all on function public.leaderboard(text) from public, anon;
grant execute on function public.leaderboard(text) to authenticated;

-- ---------- সার্ভারের জন্য ডেটা (Supabase এর মাসিক ডেটা সীমা বাঁচাতে) ----------
-- পাঠকের পাতা Vercel এর সার্ভার বানায়। সার্ভার এই দুই ফাংশন দিয়ে ডেটা আনে, গোপন site_key সহ
-- (Vercel এর SITE_DATA_KEY)। anon key সবার কাছে খোলা, তাই anon আর সরাসরি সংবাদ/লিড স্টোরি পড়তে পারে না:
-- কেউ লুপ চালিয়ে বারবার পুরো ডেটা টেনে সীমা শেষ করে দিতে পারবে না। লগইন করা মেম্বার আগের মতোই পড়েন।
alter table public.app_secret add column if not exists site_key text not null
  default replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');

-- প্রতিবার কত বড় ডেটা গেল তা usage_month এ যোগ হয় (Supabase এর মাসিক ডেটা সীমার হিসাব, নিচে usage_limits)
create or replace function public.site_data(p_key text, p_bodies boolean default false)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare out jsonb;
begin
  if p_key is null or p_key is distinct from (select site_key from public.app_secret where id = 1) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  out := jsonb_build_object(
    'saver', coalesce((select u.saver from public.usage_month u where u.month = date_trunc('month', now() at time zone 'utc')::date), false),
    'settings', (select to_jsonb(s) from (select name, suffix, about, url, location, editor, owners, ads_client, ads_slots, socials, links, logo
                 from public.settings where id = 1) s),
    'lead', (select to_jsonb(l) from public.lead_story l where id = 1),
    'ticker', coalesce((select jsonb_agg(jsonb_build_object('text', t.text) order by t.position) from public.ticker_items t), '[]'::jsonb),
    'videos', coalesce((select jsonb_agg(jsonb_build_object('yt_id', v.yt_id, 'title', v.title, 'duration', v.duration) order by v.position) from public.videos v), '[]'::jsonb),
    'categories', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'slug', c.slug, 'icon', c.icon, 'blurb', c.blurb, 'image', c.image,
                   'fb_name', c.fb_name, 'fb_url', c.fb_url) order by c.position) from public.categories c), '[]'::jsonb),
    -- পুরো লেখা শুধু নতুন ১০০টার (RSS এ ৫০, llms-full.txt এ ১০০ লাগে); বাকিগুলোর লেখা আলাদা করে আসে
    'cards', coalesce((select jsonb_agg(x.j order by x.date desc, x.id desc) from (
       select c.date, c.id, jsonb_build_object('id', c.id, 'status', c.status, 'category', c.category, 'frame', c.frame, 'breaking', c.breaking,
         'trending', c.trending, 'headline', c.headline, 'tagline', c.tagline, 'image', c.image, 'date', c.date, 'shares', c.shares,
         'views', c.views, 'updated_at', c.updated_at, 'created_at', c.created_at)
         || case when p_bodies and c.rn <= 100 then jsonb_build_object('body', c.body) else '{}'::jsonb end as j
       from (select c.*, row_number() over (order by c.date desc, c.id desc) rn from public.cards c where c.status = 'published'
             order by c.date desc, c.id desc limit 500) c) x), '[]'::jsonb));
  perform public.usage_add(0, octet_length(out::text) + 700, 0);
  return out;
end;
$$;

create or replace function public.card_body(p_key text, p_id text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare b text;
begin
  if p_key is null or p_key is distinct from (select site_key from public.app_secret where id = 1) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  b := (select coalesce(c.body, '') from public.cards c where c.id = p_id and c.status = 'published');
  perform public.usage_add(0, coalesce(octet_length(b), 0) + 700, 0);
  return b;
end;
$$;
-- নতুন ৫০০টার বাইরের পুরনো সংবাদ: কেউ পুরনো লিংকে এলে পুরো সংবাদটা আলাদা করে
create or replace function public.card_full(p_key text, p_id text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare out jsonb;
begin
  if p_key is null or p_key is distinct from (select site_key from public.app_secret where id = 1) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  out := (select jsonb_build_object('id', c.id, 'status', c.status, 'category', c.category, 'frame', c.frame, 'breaking', c.breaking,
         'trending', c.trending, 'headline', c.headline, 'tagline', c.tagline, 'image', c.image, 'date', c.date, 'shares', c.shares,
         'views', c.views, 'updated_at', c.updated_at, 'created_at', c.created_at, 'body', c.body)
         from public.cards c where c.id = p_id and c.status = 'published');
  perform public.usage_add(0, coalesce(octet_length(out::text), 0) + 700, 0);
  return out;
end;
$$;
revoke all on function public.card_full(text, text) from public;
grant execute on function public.card_full(text, text) to anon, authenticated;
revoke all on function public.site_data(text, boolean) from public;
revoke all on function public.card_body(text, text) from public;
grant execute on function public.site_data(text, boolean) to anon, authenticated;
grant execute on function public.card_body(text, text) to anon, authenticated;

-- সংবাদ আর লিড স্টোরি (যেখানে পুরো লেখা থাকে) anon সরাসরি পড়তে পারে না; মেম্বার পারেন
revoke select on public.cards, public.lead_story from anon;

-- ---------- কনটেন্টের ভার্সন: পাবলিশ সাথে সাথে সাইটে ----------
-- সংবাদ, লিড স্টোরি, সেটিং, টিকার, বিভাগ বা ভিডিও বদলালেই v এক বাড়ে। সার্ভার কয়েক সেকেন্ড পরপর শুধু এই
-- ছোট সংখ্যাটা দেখে, বদলালে তবেই পুরো ডেটা আবার আনে। কেউ সংবাদ পড়লে (views/shares বাড়লে) ভার্সন বদলায় না
create table if not exists public.site_version (id int primary key default 1 check (id = 1), v bigint not null default 1);
insert into public.site_version default values on conflict (id) do nothing;
alter table public.site_version enable row level security;
revoke all on public.site_version from anon, authenticated;

create or replace function public.bump_site_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.site_version set v = v + 1 where id = 1;
  return null;
end;
$$;
revoke all on function public.bump_site_version() from public, anon, authenticated;

drop trigger if exists site_version_bump on public.cards;
create trigger site_version_bump after insert or delete or truncate
  or update of status, category, frame, breaking, trending, headline, tagline, body, image, date
  on public.cards for each statement execute function public.bump_site_version();
do $$
declare t text;
begin
  foreach t in array array['lead_story', 'settings', 'ticker_items', 'categories', 'videos'] loop
    execute format('drop trigger if exists site_version_bump on public.%I', t);
    execute format('create trigger site_version_bump after insert or update or delete or truncate on public.%I for each statement execute function public.bump_site_version()', t);
  end loop;
end $$;

-- এটা কয়েক সেকেন্ড পরপর আসে। প্রতিবার লেখার বদলে ৫০ বারে একবার (গড়ে) ৫০টার হিসাব একসাথে যোগ হয়
create or replace function public.site_version(p_key text)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_key is null or p_key is distinct from (select site_key from public.app_secret where id = 1) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if random() < 0.02 then perform public.usage_add(0, 50 * 700, 0); end if;
  return (select v from public.site_version where id = 1);
end;
$$;
revoke all on function public.site_version(text) from public;
grant execute on function public.site_version(text) to anon, authenticated;

-- =====================================================================
-- ছবি Cloudflare R2 তে (img.ekbindu.com), আর বিনামূল্যের সীমার ৯০% পাহারা
-- ---------------------------------------------------------------------
-- ছবি Supabase এ থাকে না: Vercel (api/upload.js) WebP বানিয়ে R2 তে রাখে, এখানে শুধু লিংক আর মাপের হিসাব।
-- usage_limits এ প্রতিটা সেবার বিনামূল্যের সীমা। কোনোটা ৯০% (threshold) ছাড়ালে পুরনো জিনিস মুছে
-- ৮০% (target) এ নামানো হয়: ডেটাবেসে আগে পুরনো পেজভিউ, তারপর সবচেয়ে পুরনো সংবাদ;
-- R2 তে আগে কোথাও ব্যবহার না হওয়া ছবি, তারপর সবচেয়ে পুরনো সংবাদের ছবি। কী মোছা হলো guard_log এ থাকে।
-- =====================================================================
create extension if not exists pgstattuple with schema extensions;
create extension if not exists pg_cron;

create table if not exists public.usage_limits (
  id           int primary key default 1 check (id = 1),
  db_bytes     bigint  not null default 500 * 1024 * 1024,          -- Supabase Free: ডেটাবেস ৫০০ MB
  egress_bytes bigint  not null default 5::bigint * 1024 * 1024 * 1024, -- Supabase Free: মাসে ৫ GB ডেটা বাইরে যাওয়া
  r2_bytes     bigint  not null default 10::bigint * 1024 * 1024 * 1024, -- R2 Free: ১০ GB
  r2_class_a   bigint  not null default 1000000,                    -- R2 Free: মাসে ১০ লাখ লেখা/মোছা/তালিকা
  threshold    numeric not null default 0.9,
  target       numeric not null default 0.8,
  media_base   text    not null default 'https://img.ekbindu.com/'
);
insert into public.usage_limits default values on conflict (id) do nothing;

create table if not exists public.usage_month (
  month           date primary key,
  r2_class_a      bigint  not null default 0,  -- আমাদের করা লেখা/মোছা/তালিকা
  r2_bytes_actual bigint,                      -- R2 এর আসল মোট মাপ (রোজ মিলিয়ে নেওয়া হয়)
  egress_est      bigint  not null default 0,  -- সার্ভারকে পাঠানো ডেটার আনুমানিক হিসাব
  saver           boolean not null default false, -- ডেটা সীমা ৯০% ছাড়ালে: সার্ভার কম ঘন ঘন দেখে, পাঠক গোনা বন্ধ
  updated_at      timestamptz not null default now()
);

create table if not exists public.media_files (
  key        text primary key,          -- cards/2026-12-31/abc.webp (ছোট কপি একই নামে -sm.webp)
  bytes      integer not null,          -- দুই কপি মিলিয়ে
  pending    boolean not null default false, -- আপলোড চলছে
  created_by uuid,
  created_at timestamptz not null default now(),
  deleted_at timestamptz                -- R2 থেকে মোছা হলে
);
create index if not exists media_files_live_idx on public.media_files (created_at) where deleted_at is null;

create table if not exists public.guard_log (
  id     bigint generated always as identity primary key,
  at     timestamptz not null default now(),
  what   text not null,
  detail jsonb not null default '{}'::jsonb
);

do $$
declare t text;
begin
  foreach t in array array['usage_limits', 'usage_month', 'media_files', 'guard_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

create or replace function public.month0() returns date language sql stable set search_path = '' as $$
  select date_trunc('month', now() at time zone 'utc')::date;
$$;

create or replace function public.usage_add(p_class_a bigint default 0, p_egress bigint default 0, p_r2_bytes bigint default 0)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.usage_month as u (month, r2_class_a, egress_est, r2_bytes_actual)
  values (public.month0(), p_class_a, p_egress, nullif(greatest(p_r2_bytes, 0), 0))
  on conflict (month) do update set r2_class_a = u.r2_class_a + p_class_a, egress_est = u.egress_est + p_egress,
    r2_bytes_actual = case when u.r2_bytes_actual is null then u.r2_bytes_actual else greatest(u.r2_bytes_actual + p_r2_bytes, 0) end,
    updated_at = now();
$$;

-- ডেটাবেসের আসল ব্যবহৃত জায়গা: মোট মাপ থেকে বড় টেবিলের খালি ও মুছে ফেলা সারির জায়গা বাদ
-- (মুছলে Postgres জায়গাটা ফেরত দেয় না, আবার ব্যবহার করে)
create or replace function public.db_used_bytes()
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare total bigint := pg_database_size(current_database()); free bigint := 0; r record; f bigint;
begin
  for r in select c.oid from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' and pg_relation_size(c.oid) > 4 * 1024 * 1024 loop
    begin
      select (s.approx_free_space + s.dead_tuple_len)::bigint into f from extensions.pgstattuple_approx(r.oid) s;
      free := free + coalesce(f, 0);
    exception when others then null;
    end;
  end loop;
  return greatest(total - free, 0);
end;
$$;

create or replace function public.media_key(u text) returns text language sql stable set search_path = '' as $$
  select case when u like (select media_base from public.usage_limits where id = 1) || '%'
              then substr(u, length((select media_base from public.usage_limits where id = 1)) + 1) end;
$$;

-- কোথাও ব্যবহার হচ্ছে এমন ছবি
create or replace function public.media_refs() returns table (k text) language sql stable security definer set search_path = '' as $$
  select x.k from (
    select public.media_key(image) k from public.cards where image <> ''
    union select public.media_key(image) from public.categories where image <> ''
    union select public.media_key(image) from public.lead_story
    union select public.media_key(logo) from public.settings) x
  where x.k is not null;
$$;

-- R2 তে জায়গা বানানো: আগে কোথাও ব্যবহার না হওয়া ছবি, তারপর সবচেয়ে পুরনো সংবাদের ছবি (সংবাদের লেখা থাকে)।
-- ফেরত দেয় মোছার তালিকা; ডাকছে যে সার্ভার, সে R2 থেকে মুছে দেয়
create or replace function public.media_make_room(p_need bigint)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare freed bigint := 0; r record; keys text[] := '{}'; cleared int := 0; b bigint;
begin
  for r in select f.key, f.bytes from public.media_files f
           where f.deleted_at is null and not f.pending and not exists (select 1 from public.media_refs() m where m.k = f.key)
           order by f.created_at loop
    exit when freed >= p_need;
    keys := keys || r.key; freed := freed + r.bytes;
  end loop;
  while freed < p_need loop
    select public.media_key(c.image) k into r from public.cards c
      where public.media_key(c.image) is not null and not (public.media_key(c.image) = any (keys))
      order by c.created_at limit 1;
    exit when not found;
    update public.cards set image = '' where public.media_key(image) = r.k;
    cleared := cleared + 1;
    if not exists (select 1 from public.media_refs() m where m.k = r.k) then
      select bytes into b from public.media_files where key = r.k and deleted_at is null;
      keys := keys || r.k; freed := freed + coalesce(b, 0);
    end if;
  end loop;
  if cardinality(keys) > 0 then
    update public.media_files set deleted_at = now() where key = any (keys);
    perform public.usage_add(2 * cardinality(keys), 0, -freed);
    insert into public.guard_log (what, detail) values ('r2', jsonb_build_object('need', p_need, 'freed', freed, 'files', cardinality(keys), 'cards_image_removed', cleared));
  end if;
  return keys;
end;
$$;

-- আপলোড শুরু (অ্যাডমিনের নিজের লগইন দিয়ে)। নাম ঠিক করে, সীমা দেখে; দরকার হলে জায়গা বানায়
create or replace function public.media_begin(p_folder text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := auth.uid(); lim public.usage_limits; m public.usage_month; live bigint; k text; del text[] := '{}';
  reserve constant bigint := 160000;
begin
  if not public.is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  if not public.rate_ok('up:' || uid, 120, interval '1 hour') then
    raise exception 'এক ঘণ্টায় অনেক বেশি ছবি আপলোড হয়েছে, একটু পরে চেষ্টা করুন' using errcode = 'P0001';
  end if;
  select * into lim from public.usage_limits where id = 1;
  perform public.usage_add(0, 0, 0);
  select * into m from public.usage_month where month = public.month0();
  if m.r2_class_a + 4 > lim.threshold * lim.r2_class_a then
    raise exception 'এই মাসের ছবি আপলোডের সীমা ৯০%% এ পৌঁছেছে' using errcode = 'P0001';
  end if;
  live := greatest(coalesce((select sum(bytes) from public.media_files where deleted_at is null), 0), coalesce(m.r2_bytes_actual, 0));
  if live + reserve > lim.threshold * lim.r2_bytes then
    del := public.media_make_room(live + reserve - (lim.target * lim.r2_bytes)::bigint);
  end if;
  k := (case when p_folder in ('cards', 'brand', 'cats') then p_folder else 'cards' end) || '/'
       || to_char(now() at time zone 'utc', 'YYYY-MM-DD') || '/' || encode(extensions.gen_random_bytes(9), 'hex') || '.webp';
  insert into public.media_files (key, bytes, pending, created_by) values (k, reserve, true, uid);
  return jsonb_build_object('key', k, 'url', lim.media_base || k, 'delete', to_jsonb(del));
end;
$$;

create or replace function public.media_commit(p_key text, p_bytes integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.media_files set bytes = greatest(p_bytes, 1), pending = false
  where key = p_key and pending and created_by = auth.uid();
  if found then perform public.usage_add(2, 0, p_bytes); end if;
end;
$$;

create or replace function public.media_abort(p_key text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.media_files where key = p_key and pending and created_by = auth.uid();
$$;

create or replace function public.server_key_ok(p_key text) returns boolean language sql stable security definer set search_path = '' as $$
  select p_key is not null and p_key = (select site_key from public.app_secret where id = 1);
$$;

-- রোজের পরিষ্কার (সার্ভার, গোপন site_key দিয়ে): দুই দিনের বেশি পুরনো, কোথাও ব্যবহার না হওয়া ছবির তালিকা
create or replace function public.media_orphans(p_key text)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.server_key_ok(p_key) then raise exception 'not allowed' using errcode = '42501'; end if;
  delete from public.media_files where pending and created_at < now() - interval '1 day' and deleted_at is null
    and not exists (select 1 from public.media_refs() m where m.k = key);
  return coalesce((select array_agg(f.key order by f.created_at) from (
    select key, created_at from public.media_files f where f.deleted_at is null and not f.pending and f.created_at < now() - interval '2 days'
      and not exists (select 1 from public.media_refs() m where m.k = f.key) limit 500) f), '{}');
end;
$$;

-- R2 থেকে মোছা হয়ে গেলে, আর R2 এর আসল মোট মাপ (রোজ)
create or replace function public.media_deleted(p_key text, p_keys text[], p_r2_bytes bigint default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare freed bigint;
begin
  if not public.server_key_ok(p_key) then raise exception 'not allowed' using errcode = '42501'; end if;
  with d as (update public.media_files set deleted_at = now() where key = any (coalesce(p_keys, '{}')) and deleted_at is null returning bytes)
  select coalesce(sum(bytes), 0) into freed from d;
  perform public.usage_add(2 * coalesce(cardinality(p_keys), 0) + 1, 0, -freed);
  if p_r2_bytes is not null then update public.usage_month set r2_bytes_actual = p_r2_bytes where month = public.month0(); end if;
  return public.usage_report_raw();
end;
$$;

-- ডেটাবেস পাহারা (রোজ pg_cron থেকে)।
-- রোজ: বিস্তারিত পেজভিউ শুধু এই মাস আর আগের ৩ মাসের থাকে (পুরনোগুলোর মাসের মোট views_monthly তে যায়),
-- পেজভিউ কখনো ১,৫০,০০০ সারির (~৫০MB) বেশি নয়, মোছা ছবির পুরনো হিসাব (৩০ দিন) আর পুরনো লগ সরে যায়।
-- ৯০% ছাড়ালে: আগে ৩০ দিনের, তারপর ৭ দিনের বেশি পুরনো পেজভিউ, তারপরও না হলে সবচেয়ে পুরনো সংবাদ
-- (নতুন ৫০টা সবসময় থাকে)। মোছা জায়গা রাতের VACUUM এর পরে আবার কাজে লাগে।
-- ডেটা সীমার (egress) হিসাবও এখানে: ৯০% ছাড়ালে saver চালু
create or replace function public.db_guard()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare lim public.usage_limits; used bigint; need bigint; n bigint; avg_row numeric; pv_del bigint := 0; c_del bigint := 0; keep interval;
  egress bigint; v_saver boolean; keep_from timestamptz; pv_old bigint := 0; pv_max constant bigint := 150000;
begin
  select * into lim from public.usage_limits where id = 1;
  delete from public.rate_hits where at < now() - interval '1 day';
  delete from public.media_files where deleted_at < now() - interval '30 days';
  delete from public.guard_log where id <= (select id from public.guard_log order by id desc offset 300 limit 1);
  -- পুরনো মাসের বিস্তারিত পেজভিউ → মাসের মোট, তারপর মোছা
  keep_from := (date_trunc('month', now() at time zone 'Asia/Dhaka') - interval '3 months') at time zone 'Asia/Dhaka';
  with d as (delete from public.page_views where at < keep_from returning at, visitor),
       s as (insert into public.views_monthly as vm (month, visitors, views)
             select date_trunc('month', d.at at time zone 'Asia/Dhaka')::date, count(distinct d.visitor), count(*) from d group by 1
             on conflict (month) do update set visitors = vm.visitors + excluded.visitors, views = vm.views + excluded.views returning 1)
  select count(*) into pv_old from d;
  select count(*) into n from public.page_views;
  if n > pv_max then
    with d as (delete from public.page_views where id in (select id from public.page_views order by id limit n - pv_max) returning at, visitor),
         s as (insert into public.views_monthly as vm (month, visitors, views)
               select date_trunc('month', d.at at time zone 'Asia/Dhaka')::date, count(distinct d.visitor), count(*) from d group by 1
               on conflict (month) do update set visitors = vm.visitors + excluded.visitors, views = vm.views + excluded.views returning 1)
    select pv_old + count(*) into pv_old from d;
  end if;
  perform public.usage_add(0, 0, 0);
  -- পাঠকের ব্রাউজার থেকে আসা ছোট ছোট অনুরোধ (track_view, track_time): প্রতি পেজভিউ ~১.৫KB ধরে
  egress := (select egress_est from public.usage_month where month = public.month0())
          + 1500 * (select count(*) from public.page_views where at >= public.month0());
  v_saver := egress > lim.threshold * lim.egress_bytes;
  update public.usage_month set saver = v_saver, updated_at = now() where month = public.month0();
  used := public.db_used_bytes();
  if used > lim.threshold * lim.db_bytes then
    need := used - (lim.target * lim.db_bytes)::bigint;
    select count(*) into n from public.page_views;
    if n > 0 then
      avg_row := pg_total_relation_size('public.page_views')::numeric / n;
      foreach keep in array array[interval '30 days', interval '7 days'] loop
        exit when need <= 0;
        with d as (delete from public.page_views where id in (
          select id from public.page_views where at < now() - keep order by id limit ceil(need / avg_row)::bigint) returning at, visitor),
             s as (insert into public.views_monthly as vm (month, visitors, views)
                   select date_trunc('month', d.at at time zone 'Asia/Dhaka')::date, count(distinct d.visitor), count(*) from d group by 1
                   on conflict (month) do update set visitors = vm.visitors + excluded.visitors, views = vm.views + excluded.views returning 1)
        select count(*) into n from d;
        pv_del := pv_del + n; need := need - (n * avg_row)::bigint;
      end loop;
    end if;
    if need > 0 then
      select count(*) into n from public.cards;
      avg_row := pg_total_relation_size('public.cards')::numeric / greatest(n, 1);
      with d as (delete from public.cards where id in (
        select id from public.cards order by created_at limit least(ceil(need / avg_row)::bigint, greatest(n - 50, 0))) returning 1)
      select count(*) into c_del from d;
    end if;
    insert into public.guard_log (what, detail) values ('db', jsonb_build_object('used', used, 'page_views_deleted', pv_del, 'cards_deleted', c_del));
  end if;
  return jsonb_build_object('db_used', used, 'egress_est', egress, 'saver', v_saver, 'page_views_deleted', pv_del, 'cards_deleted', c_del,
    'old_page_views_summarized', pv_old);
end;
$$;

create or replace function public.usage_report_raw()
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'db_used', public.db_used_bytes(), 'db_limit', l.db_bytes,
    'r2_tracked', (select coalesce(sum(bytes), 0) from public.media_files where deleted_at is null),
    'r2_actual', m.r2_bytes_actual, 'r2_limit', l.r2_bytes,
    'r2_class_a', coalesce(m.r2_class_a, 0), 'r2_class_a_limit', l.r2_class_a,
    'egress_est', coalesce(m.egress_est, 0) + 1500 * (select count(*) from public.page_views where at >= public.month0()), 'egress_limit', l.egress_bytes,
    'saver', coalesce(m.saver, false), 'threshold', l.threshold,
    'recent_guard', (select coalesce(jsonb_agg(to_jsonb(g) order by g.id desc), '[]'::jsonb) from (select * from public.guard_log order by id desc limit 5) g))
  from public.usage_limits l left join public.usage_month m on m.month = public.month0() where l.id = 1;
$$;

-- সুপার অ্যাডমিন ড্যাশবোর্ডে দেখতে পারেন
create or replace function public.usage_report()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_super() then raise exception 'not allowed' using errcode = '42501'; end if;
  return public.usage_report_raw();
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['month0()', 'usage_add(bigint, bigint, bigint)', 'db_used_bytes()', 'media_key(text)', 'media_refs()',
    'media_make_room(bigint)', 'server_key_ok(text)', 'db_guard()', 'usage_report_raw()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['media_begin(text)', 'media_commit(text, integer)', 'media_abort(text)', 'usage_report()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
  foreach f in array array['media_orphans(text)', 'media_deleted(text, text[], bigint)'] loop
    execute 'revoke all on function public.' || f || ' from public';
    execute 'grant execute on function public.' || f || ' to anon, authenticated';
  end loop;
end $$;

-- রোজ রাতে (বাংলাদেশ সময় ৩টার দিকে): পাহারা, তারপর খালি জায়গা ফেরত পাওয়ার VACUUM
select cron.schedule('ekb-db-guard', '47 20 * * *', 'select public.db_guard()');
select cron.schedule('ekb-vacuum', '7 21 * * *', 'vacuum (analyze) public.page_views, public.cards, public.rate_hits, public.media_files');
