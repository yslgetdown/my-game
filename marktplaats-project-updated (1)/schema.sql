create table if not exists public.marktplaats_listings (
  id text primary key,
  title text,
  parsing_date timestamptz default now(),
  publication_date date,
  category_l1 text,
  category_l2 text,
  price_cents bigint,
  views_count int default 0,
  favorites_count int default 0,
  url text,
  last_seen timestamptz default now(),
  image_url text,
  image_urls text[],
  description text,
  seller_name text
);

create table if not exists public.marktplaats_snapshots (
  id uuid primary key default gen_random_uuid(),
  listing_id text references public.marktplaats_listings(id) on delete cascade,
  price_cents bigint,
  recorded_at timestamptz default now()
);

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  listing_id text not null references public.marktplaats_listings(id) on delete cascade,
  price_at_add bigint,
  created_at timestamptz default now(),
  unique(user_id, listing_id)
);

create table if not exists public.search_presets (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  name text not null,
  filters jsonb not null,
  created_at timestamptz default now(),
  unique(user_id, name)
);

create table if not exists public.bot_state (
  id int primary key,
  last_update_id bigint
);

alter table public.marktplaats_listings enable row level security;
alter table public.marktplaats_snapshots enable row level security;
alter table public.favorites enable row level security;
alter table public.search_presets enable row level security;
alter table public.bot_state enable row level security;

create policy "anon all listings" on public.marktplaats_listings for all to anon using (true) with check (true);
create policy "anon all snapshots" on public.marktplaats_snapshots for all to anon using (true) with check (true);
create policy "anon all favorites" on public.favorites for all to anon using (true) with check (true);
create policy "anon all presets" on public.search_presets for all to anon using (true) with check (true);
create policy "anon all state" on public.bot_state for all to anon using (true) with check (true);
