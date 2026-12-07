import React, { useState, useEffect, useRef } from 'react';
import { Search, Eye, Heart, RotateCcw, XCircle, Calendar as CalendarIcon, Euro, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import CategoryTreeFilter from './CategoryTreeFilter';
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { ru } from 'date-fns/locale';
import { format } from 'date-fns';
import { PresetControls } from './components/PresetControls';
import { FavoriteButton } from './components/FavoriteButton';
import { SourceSwitcher } from './components/SourceSwitcher';
import { useFavoriteIds, favKey } from './hooks/useFavorites';
import { useCategoryTree } from './hooks/useCategoryTree';
import { getSource, DEFAULT_SOURCE } from './sources';
const ITEMS_PER_PAGE = 20;
function useSessionState(key, initialValue) {
  const [state, setState] = useState(() => {
    const saved = sessionStorage.getItem(key);
    if (saved !== null) {
      try {
        const parsed = JSON.parse(saved);
        if (key === 'dateFrom' || key === 'dateTo') return parsed ? new Date(parsed) : null;
        return parsed;
      } catch (e) {
        return initialValue;
      }
    }
    return initialValue;
  });
  useEffect(() => {
    const valueToStore = state instanceof Date ? state.toISOString() : state;
    sessionStorage.setItem(key, JSON.stringify(valueToStore));
  }, [key, state]);
  return [state, setState];
}
function FilterDropdown({ title, icon: Icon, isActive, children, onClear }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-sm w-full transition-colors ${
          isActive
            ? 'bg-blue-600/20 border-blue-500 text-blue-400'
            : 'bg-[#0a0908] border-[#333] text-gray-300 hover:bg-[#1a1a1a]'
        }`}
      >
        <div className="flex items-center gap-2"><Icon size={16} /><span>{title}</span></div>
        {isActive && (
          <div
            onClick={(e) => { e.stopPropagation(); onClear(); setIsOpen(false); }}
            className="p-1 hover:bg-blue-600/50 rounded text-blue-400"
          >
            <XCircle size={14} />
          </div>
        )}
      </button>
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-64 bg-[#141414] border border-[#333] rounded-xl p-4 shadow-2xl z-50 animate-in fade-in">
          {children}
        </div>
      )}
    </div>
  );
}
export default function ListView() {
  const [sourceId, setSourceId] = useSessionState('source', DEFAULT_SOURCE);
  const source = getSource(sourceId);
  const features = source.features;
  const categoryTree = useCategoryTree(source);

  const [listings, setListings] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [searchInput, setSearchInput] = useSessionState('searchInput', '');
  const [search, setSearch] = useSessionState('search', '');
  const [exclude, setExclude] = useSessionState('exclude', '');
  const [excludedCategories, setExcludedCategories] = useSessionState('excludedCategories', []);
  const [minPrice, setMinPrice] = useSessionState('minPrice', '');
  const [maxPrice, setMaxPrice] = useSessionState('maxPrice', '');
  const [minViews, setMinViews] = useSessionState('minViews', '');
  const [maxViews, setMaxViews] = useSessionState('maxViews', '');
  const [minLikes, setMinLikes] = useSessionState('minLikes', '');
  const [maxLikes, setMaxLikes] = useSessionState('maxLikes', '');
  const [dateFrom, setDateFrom] = useSessionState('dateFrom', null);
  const [dateTo, setDateTo] = useSessionState('dateTo', null);
  const [sort, setSort] = useSessionState('sort', 'parsing_date:desc');
  const [page, setPage] = useSessionState('page', 1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [imageErrors, setImageErrors] = useState({});
  const { favoriteIds, toggleFavorite } = useFavoriteIds();
  const isFirstRender = useRef(true);
  const requestId = useRef(0);

  useEffect(() => {
    if (isFirstRender.current) { isFirstRender.current = false; return; }
    setPage(1);
  }, [search, exclude, excludedCategories, minPrice, maxPrice, dateFrom, dateTo, minViews, maxViews, minLikes, maxLikes, sort, setPage]);

  useEffect(() => {
    fetchListings();
  }, [sourceId, search, exclude, excludedCategories, minPrice, maxPrice, dateFrom, dateTo, minViews, maxViews, minLikes, maxLikes, sort, page]);

  const fetchListings = async () => {
    const myRequest = ++requestId.current;
    setLoading(true);
    setError('');
    let query = source.client.from(source.table).select(source.listColumns || '*', { count: 'exact' });
    if (search) query = query.ilike('title', `%${search}%`);
    if (exclude) query = query.not('title', 'ilike', `%${exclude}%`);
    if (features.categories && excludedCategories.length > 0) {
      const excludedL1 = excludedCategories.filter(c => !c.includes('/'));
      // подкатегории исключённых родителей не отправляем: родитель уже исключён целиком (иначе слишком длинный URL)
      const excludedL2 = excludedCategories
        .filter(c => c.includes('/') && !excludedL1.includes(c.split('/')[0]))
        .map(c => c.split('/')[1]);
      if (excludedL1.length > 0) query = query.not('category_l1', 'in', `(${excludedL1.map(c => `"${c}"`).join(',')})`);
      if (excludedL2.length > 0) query = query.not('category_l2', 'in', `(${excludedL2.map(c => `"${c}"`).join(',')})`);
    }
    if (minPrice) query = query.gte('price_cents', parseInt(minPrice) * 100);
    if (maxPrice) query = query.lte('price_cents', parseInt(maxPrice) * 100);
    if (minViews) query = query.gte('views_count', parseInt(minViews));
    if (maxViews) query = query.lte('views_count', parseInt(maxViews));
    if (features.likes && minLikes) query = query.gte('favorites_count', parseInt(minLikes));
    if (features.likes && maxLikes) query = query.lte('favorites_count', parseInt(maxLikes));
    if (dateFrom) query = query.gte('publication_date', format(dateFrom, 'yyyy-MM-dd'));
    if (dateTo) query = query.lte('publication_date', format(dateTo, 'yyyy-MM-dd'));
    const validSort = source.sortOptions.some(s => s.value === sort) ? sort : 'parsing_date:desc';
    const [sortCol, sortDir] = validSort.split(':');
    query = query.order(sortCol, { ascending: sortDir === 'asc', nullsFirst: false });
    // стабильная сортировка внутри одинаковых значений, чтобы страницы не "прыгали"
    query = query.order('id', { ascending: true });
    const from = (page - 1) * ITEMS_PER_PAGE;
    query = query.range(from, from + ITEMS_PER_PAGE - 1);
    const { data, count, error } = await query;
    if (myRequest !== requestId.current) return; // пришёл устаревший ответ (источник/фильтр уже сменили)
    if (error) setError(error.message);
    else { setListings(data || []); setTotalCount(count || 0); }
    setLoading(false);
  };
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };
  const resetFilters = () => {
    setSearchInput(''); setSearch(''); setExclude(''); setExcludedCategories([]);
    setMinPrice(''); setMaxPrice(''); setDateFrom(null); setDateTo(null);
    setMinViews(''); setMaxViews(''); setMinLikes(''); setMaxLikes('');
    setSort('parsing_date:desc'); setPage(1);
  };
  const handleSourceChange = (id) => {
    // Категории и сортировки у сайтов разные, поэтому фильтры сбрасываем
    resetFilters();
    setListings([]);
    setImageErrors({});
    setSourceId(id);
  };
  const collectFilters = () => ({
    source: sourceId,
    search, exclude, excludedCategories, minPrice, maxPrice, minViews, maxViews, minLikes, maxLikes,
    dateFrom: dateFrom ? format(dateFrom, 'yyyy-MM-dd') : null,
    dateTo: dateTo ? format(dateTo, 'yyyy-MM-dd') : null,
    sort
  });
  const applyPreset = (f) => {
    if (f.source && f.source !== sourceId) setSourceId(getSource(f.source).id);
    setSearch(f.search ?? ''); setSearchInput(f.search ?? '');
    setExclude(f.exclude ?? '');
    setExcludedCategories(Array.isArray(f.excludedCategories) ? f.excludedCategories : []);
    setMinPrice(f.minPrice ?? ''); setMaxPrice(f.maxPrice ?? '');
    setMinViews(f.minViews ?? ''); setMaxViews(f.maxViews ?? '');
    setMinLikes(f.minLikes ?? ''); setMaxLikes(f.maxLikes ?? '');
    setDateFrom(f.dateFrom ? new Date(f.dateFrom + 'T00:00:00') : null);
    setDateTo(f.dateTo ? new Date(f.dateTo + 'T00:00:00') : null);
    setSort(f.sort ?? 'parsing_date:desc');
    setPage(1);
  };
  const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));
  const inputClass = "w-full bg-[#0a0908] border border-[#333] text-white text-sm p-2 rounded outline-none focus:border-blue-500 transition-colors";
  const selectClass = "w-full bg-[#0a0908] border border-[#333] text-gray-300 text-sm p-2 rounded outline-none focus:border-blue-500 transition-colors cursor-pointer";
  const currentSort = source.sortOptions.some(s => s.value === sort) ? sort : 'parsing_date:desc';
  return (
    <div className="min-h-screen bg-[#0a0908] text-gray-300 p-4 md:p-6">
      <header className="flex flex-wrap gap-3 justify-between items-center mb-6 border-b border-[#222] pb-4">
        <div className="flex items-center gap-4 flex-wrap">
          <Link to="/" className="flex items-center gap-3 group hover:opacity-80 transition-opacity">
            <img src="/logo.png" alt="Logo" className="h-8 w-auto object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            <h1 className="text-xl font-semibold text-white group-hover:text-blue-400 transition-colors">Bruce Lee parser</h1>
          </Link>
          <SourceSwitcher value={source.id} onChange={handleSourceChange} />
        </div>
        <div className="flex items-center gap-4">
          <Link to="/favorites" className="flex items-center gap-1.5 text-sm text-amber-400 hover:text-amber-300 transition-colors">
            <Star size={16} /> Избранное
          </Link>
          <span className="text-sm text-gray-500">Найдено: {totalCount}</span>
        </div>
      </header>
      <div className="bg-[#141414] p-4 rounded-xl border border-[#222] mb-4 flex flex-wrap gap-3 items-center">
        <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2 min-w-[250px]">
          <div className="flex-1 relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Поиск..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full bg-[#0a0908] border border-[#333] rounded-lg p-2.5 pl-9 text-white outline-none focus:border-blue-500"
            />
          </div>
          <button type="submit" className="px-5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition">Найти</button>
        </form>
        <PresetControls currentFilters={collectFilters()} onLoad={applyPreset} />
        <button onClick={resetFilters} className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#333] bg-[#0a0908] text-gray-400 hover:text-white hover:bg-[#1a1a1a] transition">
          <RotateCcw size={16} /> Сброс
        </button>
      </div>
      <div className="bg-[#141414] p-4 rounded-xl border border-[#222] mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
          {features.categories && (
            <CategoryTreeFilter categories={categoryTree} excluded={excludedCategories} onChange={setExcludedCategories} />
          )}
          <FilterDropdown title="Цена" icon={Euro} isActive={!!minPrice || !!maxPrice} onClear={() => { setMinPrice(''); setMaxPrice(''); }}>
            <div className="flex gap-2">
              <input type="number" placeholder="От" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} className={inputClass} />
              <input type="number" placeholder="До" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className={inputClass} />
            </div>
          </FilterDropdown>
          <FilterDropdown title="Дата" icon={CalendarIcon} isActive={!!dateFrom || !!dateTo} onClear={() => { setDateFrom(null); setDateTo(null); }}>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">С даты</label>
                <DatePicker selected={dateFrom} onChange={(date) => setDateFrom(date)} locale={ru} dateFormat="dd.MM.yyyy" placeholderText="Выберите дату" className={inputClass} isClearable />
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">По дату</label>
                <DatePicker selected={dateTo} onChange={(date) => setDateTo(date)} locale={ru} dateFormat="dd.MM.yyyy" placeholderText="Выберите дату" className={inputClass} isClearable />
              </div>
            </div>
          </FilterDropdown>
          <FilterDropdown title="Просмотры" icon={Eye} isActive={!!minViews || !!maxViews} onClear={() => { setMinViews(''); setMaxViews(''); }}>
            <div className="flex gap-2">
              <input type="number" placeholder="От" value={minViews} onChange={(e) => setMinViews(e.target.value)} className={inputClass} />
              <input type="number" placeholder="До" value={maxViews} onChange={(e) => setMaxViews(e.target.value)} className={inputClass} />
            </div>
          </FilterDropdown>
          {features.likes && (
            <FilterDropdown title="Лайки" icon={Heart} isActive={!!minLikes || !!maxLikes} onClear={() => { setMinLikes(''); setMaxLikes(''); }}>
              <div className="flex gap-2">
                <input type="number" placeholder="От" value={minLikes} onChange={(e) => setMinLikes(e.target.value)} className={inputClass} />
                <input type="number" placeholder="До" value={maxLikes} onChange={(e) => setMaxLikes(e.target.value)} className={inputClass} />
              </div>
            </FilterDropdown>
          )}
          <select value={currentSort} onChange={(e) => setSort(e.target.value)} className={selectClass}>
            {source.sortOptions.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
        <div className="mt-3">
          <div className="relative">
            <XCircle size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Исключить слова..."
              value={exclude}
              onChange={(e) => setExclude(e.target.value)}
              className="w-full bg-[#0a0908] border border-[#333] rounded-lg p-2.5 pl-9 text-white text-sm outline-none focus:border-red-500 transition-colors"
            />
          </div>
        </div>
      </div>
      {error && <div className="bg-red-900/30 border border-red-700 text-red-300 p-3 rounded-lg mb-4">Ошибка: {error}</div>}
      {loading ? (
        <div className="text-center text-gray-500 py-20 animate-pulse">Загрузка...</div>
      ) : listings.length === 0 ? (
        <div className="text-center text-gray-500 py-20 bg-[#141414] rounded-xl border border-[#222]">Ничего не найдено</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {listings.map((item) => {
            const key = favKey(source.id, item.id);
            const isFav = favoriteIds.has(key);
            return (
              <div key={key} className="relative bg-[#141414] border border-[#222] rounded-xl overflow-hidden hover:border-gray-500 transition-all group flex flex-col">
                <FavoriteButton isFavorite={isFav} onClick={() => toggleFavorite(source.id, item.id, isFav, item.price_cents)} />
                <Link to={`/listing/${source.id}/${item.id}`} className="flex flex-col flex-grow">
                  {features.images && (
                    <div className="h-44 bg-[#1a1a1a] relative overflow-hidden flex items-center justify-center">
                      {item.image_url && !imageErrors[item.id] ? (
                        <img src={item.image_url} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" alt="" loading="lazy" onError={() => setImageErrors(prev => ({ ...prev, [item.id]: true }))} />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-600 text-sm">Без фото</div>
                      )}
                    </div>
                  )}
                  <div className="p-3 flex flex-col flex-grow">
                    <h3 className={`text-white text-sm line-clamp-2 min-h-[2.5rem] font-medium leading-tight ${!features.images ? 'pr-8' : ''}`}>{item.title}</h3>
                    <div className="flex items-center justify-between text-xs text-gray-500 mt-2 mb-2">
                      <span className="flex items-center gap-1"><Eye size={14} /> {item.views_count || 0}</span>
                      {features.likes ? (
                        <span className="flex items-center gap-1"><Heart size={14} /> {item.favorites_count || 0}</span>
                      ) : (
                        <span className="flex items-center gap-1"><CalendarIcon size={14} /> {item.publication_date || '—'}</span>
                      )}
                    </div>
                    <div className="mt-auto">
                      <strong className="text-lg text-white block">
                        {item.price_cents ? `€ ${(item.price_cents / 100).toFixed(0)}` : (item.price_text || 'См. описание')}
                      </strong>
                    </div>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      )}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-8 pb-10">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-4 py-2 bg-[#141414] border border-[#333] rounded-lg disabled:opacity-30 hover:bg-[#1a1a1a] text-sm">Назад</button>
          <span className="text-sm text-gray-400">Страница {page} из {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-4 py-2 bg-[#141414] border border-[#333] rounded-lg disabled:opacity-30 hover:bg-[#1a1a1a] text-sm">Вперед</button>
        </div>
      )}
    </div>
  );
}
