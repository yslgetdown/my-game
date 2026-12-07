-- ВЫПОЛНИТЬ В ОСНОВНОМ ПРОЕКТЕ SUPABASE (где marktplaats_listings), ДО деплоя фронтенда.
-- Избранное теперь хранит источник и больше не привязано внешним ключом
-- к marktplaats_listings (id Kleinanzeigen там не существуют).

alter table public.favorites
  add column if not exists source text not null default 'marktplaats';

alter table public.favorites
  drop constraint if exists favorites_listing_id_fkey;

alter table public.favorites
  drop constraint if exists favorites_user_id_listing_id_key;

alter table public.favorites
  add constraint favorites_user_source_listing_key
  unique (user_id, source, listing_id);
