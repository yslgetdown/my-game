import { createClient } from '@supabase/supabase-js';
import { supabase as mpClient } from './supabaseClient';

// Второй проект Supabase (Kleinanzeigen). Ключи задаются в Vercel / .env:
//   VITE_KA_SUPABASE_URL, VITE_KA_SUPABASE_ANON_KEY
const kaUrl = import.meta.env.VITE_KA_SUPABASE_URL;
const kaKey = import.meta.env.VITE_KA_SUPABASE_ANON_KEY;
const kaClient =
  kaUrl && kaKey
    ? createClient(kaUrl, kaKey, {
        auth: { persistSession: false, autoRefreshToken: false, storageKey: 'ka-auth' },
      })
    : null;

export const CATEGORY_TREE = [
  { name: 'antiek-en-kunst', label: 'Антиквариат и искусство', children: [{ name: 'curiosa-en-brocante', label: 'Винтаж' }] },
  { name: 'audio-tv-en-foto', label: 'Аудио, ТВ и фото', children: [{ name: 'luidsprekers', label: 'Колонки' }] },
  { name: 'auto-diversen', label: 'Авто: разное', children: [] },
  { name: 'auto-onderdelen', label: 'Автозапчасти', children: [] },
  { name: 'boeken', label: 'Книги', children: [] },
  { name: 'caravans-en-kamperen', label: 'Караваны и кемпинг', children: [] },
  { name: 'cd-s-en-dvd-s', label: 'CD и DVD', children: [] },
  { name: 'computers-en-software', label: 'Компьютеры и ПО', children: [{ name: 'windows-laptops', label: 'Ноутбуки' }] },
  { name: 'contacten-en-berichten', label: 'Знакомства и сообщения', children: [] },
  { name: 'Custom', label: 'Custom (свои)', children: [] },
  { name: 'dieren-en-toebehoren', label: 'Животные и товары для них', children: [] },
  { name: 'diversen', label: 'Разное', children: [] },
  { name: 'doe-het-zelf-en-verbouw', label: 'Сделай сам и ремонт', children: [] },
  { name: 'fietsen-en-brommers', label: 'Велосипеды и мопеды', children: [] },
  { name: 'hobby-en-vrije-tijd', label: 'Хобби и досуг', children: [] },
  { name: 'huis-en-inrichting', label: 'Дом и интерьер', children: [] },
  { name: 'kinderen-en-baby-s', label: 'Дети и малыши', children: [] },
  { name: 'kleding-dames', label: 'Женская одежда', children: [] },
  { name: 'kleding-heren', label: 'Мужская одежда', children: [] },
  { name: 'muziek-en-instrumenten', label: 'Музыка и инструменты', children: [] },
  { name: 'sieraden-tassen-en-uiterlijk', label: 'Украшения, сумки, внешность', children: [] },
  { name: 'spelcomputers-en-games', label: 'Игровые консоли', children: [] },
  { name: 'sport-en-fitness', label: 'Спорт и фитнес', children: [] },
  { name: 'telecommunicatie', label: 'Телекоммуникации', children: [] },
  { name: 'tickets-en-kaartjes', label: 'Билеты', children: [] },
  { name: 'tuin-en-terras', label: 'Сад и терраса', children: [] },
  { name: 'witgoed-en-apparatuur', label: 'Бытовая техника', children: [] },
  { name: 'zakelijke-goederen', label: 'Товары для бизнеса', children: [] },
];

export const SOURCES = {
  marktplaats: {
    id: 'marktplaats',
    label: 'Marktplaats',
    client: mpClient,
    table: 'marktplaats_listings',
    // колонки, нужные для карточек списка (без description / image_urls)
    listColumns: 'id,title,image_url,views_count,favorites_count,publication_date,price_cents',
    features: { categories: true, likes: true, images: true, description: true, seller: true },
    categoryTree: CATEGORY_TREE,
    sortOptions: [
      { value: 'parsing_date:desc', label: 'Сначала новые' },
      { value: 'views_count:desc', label: 'По просмотрам' },
      { value: 'favorites_count:desc', label: 'По лайкам' },
      { value: 'price_cents:asc', label: 'Цена ↑' },
      { value: 'price_cents:desc', label: 'Цена ↓' },
    ],
    // История цен -> [{ id, recorded_at, price_cents, views }]
    async fetchSnapshots(listing) {
      const { data } = await mpClient
        .from('marktplaats_snapshots')
        .select('*')
        .eq('listing_id', listing.id)
        .order('recorded_at', { ascending: true });
      return (data || []).map((s) => ({
        id: s.id,
        recorded_at: s.recorded_at,
        price_cents: s.price_cents,
        views: null,
      }));
    },
  },

  kleinanzeigen: {
    id: 'kleinanzeigen',
    label: 'Kleinanzeigen',
    client: kaClient,
    table: 'listings_latest', // вьюха из sql/1_kleinanzeigen_view.sql
    listColumns: 'id,title,image_url,views_count,publication_date,price_cents,price_text',
    features: { categories: false, likes: false, images: true, description: true, seller: true },
    categoryTree: [],
    sortOptions: [
      { value: 'parsing_date:desc', label: 'Сначала новые' },
      { value: 'views_count:desc', label: 'По просмотрам' },
      { value: 'price_cents:asc', label: 'Цена ↑' },
      { value: 'price_cents:desc', label: 'Цена ↓' },
    ],
    async fetchSnapshots(listing) {
      if (!kaClient) return [];
      const { data } = await kaClient
        .from('snapshots')
        .select('id, price_numeric, views, snapshot_at')
        .eq('link', listing.url)
        .order('id', { ascending: true });
      return (data || []).map((s) => ({
        id: s.id,
        recorded_at: s.snapshot_at,
        price_cents: s.price_numeric != null ? Math.round(s.price_numeric * 100) : null,
        views: s.views,
      }));
    },
  },
};

export const DEFAULT_SOURCE = 'marktplaats';

// Только источники, у которых есть рабочий клиент (ключи заданы)
export const SOURCE_LIST = Object.values(SOURCES).filter((s) => s.client);

export function getSource(id) {
  const s = SOURCES[id];
  return s && s.client ? s : SOURCES[DEFAULT_SOURCE];
}
