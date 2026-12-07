-- ВЫПОЛНИТЬ В ПРОЕКТЕ SUPABASE С KLEINANZEIGEN (SQL Editor)
-- Делает из listings + snapshots единую "плоскую" вьюху listings_latest:
-- одна строка на объявление, данные берутся из ПОСЛЕДНЕГО снимка.
-- Названия колонок совпадают с marktplaats_listings, поэтому фронтенд
-- работает с обоими источниками одинаково.

-- Индекс ускоряет поиск последнего снимка по ссылке
create index if not exists snapshots_link_id_idx
  on public.snapshots (link, id desc);

create or replace view public.listings_latest as
select
  md5(l.link)                                        as id,            -- стабильный короткий id для URL сайта
  l.link                                             as url,
  l.title                                            as title,
  l.first_seen                                       as parsing_date,  -- text (ISO сортируется корректно)
  l.last_checked                                     as last_seen,
  s.posted_date                                      as publication_date,
  coalesce(round(s.price_numeric * 100), 0)::bigint  as price_cents,
  s.price                                            as price_text,    -- исходная строка цены ("VB", "Zu verschenken" и т.п.)
  coalesce(s.views, 0)::int                          as views_count,
  0::int                                             as favorites_count,
  null::text                                         as image_url,
  null::text[]                                       as image_urls,
  null::text                                         as description,
  null::text                                         as category_l1,
  null::text                                         as category_l2,
  null::text                                         as seller_name
from public.listings l
left join lateral (
  select sn.price, sn.price_numeric, sn.views, sn.posted_date
  from public.snapshots sn
  where sn.link = l.link
  order by sn.id desc
  limit 1
) s on true;

-- Доступ для фронтенда (anon key). Вьюха выполняется от имени владельца,
-- поэтому RLS на listings для неё не мешает.
grant select on public.listings_latest to anon, authenticated;

-- Для истории цен на странице объявления нужен чтение snapshots.
grant select on public.snapshots to anon, authenticated;

-- ЕСЛИ на таблице snapshots включён RLS — раскомментируйте политику ниже.
-- (Включать RLS самим НЕ нужно: если парсер Kleinanzeigen пишет в базу
-- через anon-ключ, это сломает запись.)
--
-- drop policy if exists "anon read snapshots" on public.snapshots;
-- create policy "anon read snapshots" on public.snapshots
--   for select to anon using (true);
