-- ВЫПОЛНИТЬ В ОСНОВНОМ ПРОЕКТЕ SUPABASE (где marktplaats_listings).
-- Дерево категорий для фильтра: одна строка на категорию 1-го уровня + массив подкатегорий.
create or replace view public.marktplaats_category_tree as
select
  category_l1 as name,
  coalesce(
    array_agg(distinct category_l2 order by category_l2) filter (where category_l2 is not null),
    '{}'
  ) as children
from public.marktplaats_listings
where category_l1 is not null
group by category_l1;

grant select on public.marktplaats_category_tree to anon, authenticated;
