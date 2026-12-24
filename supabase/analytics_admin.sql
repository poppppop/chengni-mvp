-- 撐你（chengni-mvp）數據統計、引流留資與管理後台資料庫結構
-- 已透過 Supabase Migration 部署至專案 dohleeavoobqedbpylxm
--
-- 【如何授權管理員帳號登入 #/admin】
-- 1. 在 Supabase Dashboard → Authentication → Users → Add user 建立管理員帳號（勾選 Auto Confirm User）
-- 2. 在 SQL Editor 執行以下語句將該帳號加入管理員白名單：
--
--    insert into public.admin_users (user_id, email)
--    select id, email from auth.users where email = '你的管理員郵箱@example.com'
--    on conflict (user_id) do update set email = excluded.email;
--

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "admin_users_self_select" on public.admin_users;
create policy "admin_users_self_select" on public.admin_users
  for select to authenticated
  using (user_id = (select auth.uid()));

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  visitor_id text not null check (char_length(visitor_id) between 6 and 64),
  session_id text not null check (char_length(session_id) between 6 and 64),
  event_type text not null check (event_type in (
    'page_view', 'name_set', 'game_start', 'game_complete',
    'room_create', 'share_open', 'share_action', 'poster_save',
    'friend_open', 'friend_reply', 'slang_audio',
    'lead_prompt_open', 'lead_submit'
  )),
  module text check (module is null or char_length(module) <= 32),
  player_name text check (player_name is null or char_length(player_name) <= 32),
  lang text check (lang is null or lang in ('hk', 'cn')),
  spicy boolean,
  utm_source text check (utm_source is null or char_length(utm_source) <= 64),
  utm_medium text check (utm_medium is null or char_length(utm_medium) <= 64),
  utm_campaign text check (utm_campaign is null or char_length(utm_campaign) <= 64),
  referrer text check (referrer is null or char_length(referrer) <= 256),
  device text check (device is null or device in ('ios', 'android', 'desktop', 'other')),
  in_wechat boolean not null default false,
  meta jsonb not null default '{}'::jsonb check (pg_column_size(meta) <= 4096),
  created_at timestamptz not null default now()
);

alter table public.analytics_events enable row level security;

drop policy if exists "analytics_events_public_insert" on public.analytics_events;
create policy "analytics_events_public_insert" on public.analytics_events
  for insert to anon, authenticated
  with check (char_length(visitor_id) >= 6 and char_length(session_id) >= 6);

drop policy if exists "analytics_events_admin_select" on public.analytics_events;
create policy "analytics_events_admin_select" on public.analytics_events
  for select to authenticated
  using (exists (
    select 1 from public.admin_users au where au.user_id = (select auth.uid())
  ));

create table if not exists public.leads (
  id bigint generated always as identity primary key,
  visitor_id text not null check (char_length(visitor_id) between 6 and 64),
  player_name text check (player_name is null or char_length(player_name) <= 32),
  contact_type text not null check (contact_type in ('wechat', 'phone', 'email', 'instagram', 'xiaohongshu', 'other')),
  contact_value text not null check (char_length(trim(contact_value)) between 2 and 120),
  interest text check (interest is null or char_length(interest) <= 64),
  note text check (note is null or char_length(note) <= 200),
  source_module text check (source_module is null or char_length(source_module) <= 32),
  utm_source text check (utm_source is null or char_length(utm_source) <= 64),
  utm_campaign text check (utm_campaign is null or char_length(utm_campaign) <= 64),
  lang text check (lang is null or lang in ('hk', 'cn')),
  game_snapshot jsonb not null default '{}'::jsonb check (pg_column_size(game_snapshot) <= 4096),
  created_at timestamptz not null default now()
);

alter table public.leads enable row level security;

drop policy if exists "leads_public_insert" on public.leads;
create policy "leads_public_insert" on public.leads
  for insert to anon, authenticated
  with check (char_length(visitor_id) >= 6 and char_length(trim(contact_value)) >= 2);

drop policy if exists "leads_admin_select" on public.leads;
create policy "leads_admin_select" on public.leads
  for select to authenticated
  using (exists (
    select 1 from public.admin_users au where au.user_id = (select auth.uid())
  ));

drop policy if exists "leads_admin_delete" on public.leads;
create policy "leads_admin_delete" on public.leads
  for delete to authenticated
  using (exists (
    select 1 from public.admin_users au where au.user_id = (select auth.uid())
  ));
