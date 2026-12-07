-- ВЫПОЛНИТЬ В ОСНОВНОМ ПРОЕКТЕ SUPABASE (SQL Editor). Безопасно запускать повторно.
-- Индексы под фильтры/сортировки сайта. Данные не меняются.

-- Поиск по названию (ilike '%слово%')
create extension if not exists pg_trgm with schema extensions;
create index if not exists marktplaats_listings_title_trgm_idx
  on public.marktplaats_listings using gin (title extensions.gin_trgm_ops);

-- Сортировки списка
create index if not exists marktplaats_listings_parsing_date_idx
  on public.marktplaats_listings (parsing_date desc, id);
create index if not exists marktplaats_listings_price_idx
  on public.marktplaats_listings (price_cents);
create index if not exists marktplaats_listings_views_idx
  on public.marktplaats_listings (views_count desc);
create index if not exists marktplaats_listings_favorites_idx
  on public.marktplaats_listings (favorites_count desc);
create index if not exists marktplaats_listings_pubdate_idx
  on public.marktplaats_listings (publication_date);

-- Фильтры по категориям и вьюха marktplaats_category_tree
create index if not exists marktplaats_listings_category_idx
  on public.marktplaats_listings (category_l1, category_l2);

-- Избранное и история цен
create index if not exists favorites_user_idx
  on public.favorites (user_id, created_at desc);
create index if not exists marktplaats_snapshots_listing_idx
  on public.marktplaats_snapshots (listing_id, recorded_at);

analyze public.marktplaats_listings;
