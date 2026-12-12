import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Eye, Heart, Euro, Calendar, ArrowLeft, Download, ExternalLink, Image as ImageIcon } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { getSource, DEFAULT_SOURCE } from './sources';
import { useFavoriteIds, favKey } from './hooks/useFavorites';

export default function ListingDetail() {
  const { id, source: sourceParam } = useParams();
  const source = getSource(sourceParam || DEFAULT_SOURCE);
  const features = source.features;
  const [listing, setListing] = useState(null);
  const [snapshots, setSnapshots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeImg, setActiveImg] = useState(0);
  const { favoriteIds, toggleFavorite } = useFavoriteIds();

  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      setLoading(true);
      setListing(null);
      setSnapshots([]);
      setActiveImg(0);
      const { data: l } = await source.client
        .from(source.table)
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (cancelled) return;
      if (l) {
        setListing(l);
        const s = await source.fetchSnapshots(l);
        if (!cancelled) setSnapshots(s);
      }
      if (!cancelled) setLoading(false);
    };
    fetchData();
    return () => { cancelled = true; };
  }, [id, source.id]);

  const downloadZip = async () => {
    if (!listing) return;
    const zip = new JSZip();
    const folder = zip.folder("images");
    const imgs = listing.image_urls || (listing.image_url ? [listing.image_url] : []);
    for (let i = 0; i < imgs.length; i++) {
      try {
        const proxied = `https://images.weserv.nl/?url=${encodeURIComponent(imgs[i])}`;
        const res = await fetch(proxied);
        const blob = await res.blob();
        folder.file(`image_${i + 1}.jpg`, blob);
      } catch (e) {
        console.error("Ошибка загрузки", imgs[i]);
      }
    }
    const info = `Название: ${listing.title}\nЦена: ${listing.price_cents ? listing.price_cents / 100 + ' EUR' : '—'}\nКатегория: ${listing.category_l1}\nОписание: ${listing.description}\nURL: ${listing.url}`;
    zip.file("info.txt", info);
    const content = await zip.generateAsync({ type: "blob" });
    saveAs(content, `${listing.title.slice(0, 20)}.zip`);
  };

  if (loading) return <div className="min-h-screen bg-[#0a0908] text-gray-400 p-8 text-center">Загрузка...</div>;
  if (!listing) return (
    <div className="min-h-screen bg-[#0a0908] text-gray-400 p-8 text-center">
      Объявление не найдено. <Link to="/" className="text-blue-400 underline">Вернуться</Link>
    </div>
  );
  const images = listing.image_urls || (listing.image_url ? [listing.image_url] : []);
  const priceLabel = listing.price_cents
    ? (listing.price_cents / 100).toFixed(2)
    : (listing.price_text || '—');

  return (
    <div className="min-h-screen bg-[#0a0908] text-gray-300 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-6 gap-3">
          <Link to="/" className="flex items-center gap-2 text-blue-400 hover:underline"><ArrowLeft size={16} /> Назад к списку</Link>
          <div className="flex items-center gap-2">
            {listing.url && (
              <a href={listing.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 border border-[#333] bg-[#141414] hover:bg-[#1a1a1a] text-gray-200 px-4 py-2 rounded-lg transition">
                <ExternalLink size={16} /> Открыть на {source.label}
              </a>
            )}
            {features.images && (
              <button onClick={downloadZip} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition">
                <Download size={16} /> Скачать ZIP
              </button>
            )}
          </div>
        </div>
        <div className={`grid grid-cols-1 gap-8 ${features.images ? 'md:grid-cols-2' : ''}`}>
          {features.images && (
            <div>
              <div className="h-96 bg-[#141414] rounded-xl overflow-hidden border border-[#222] relative flex items-center justify-center mb-3">
                {images.length > 0 ? (
                  <img key={images[activeImg]} src={images[activeImg]} alt="" className="w-full h-full object-contain" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                ) : (
                  <div className="text-gray-600 flex flex-col items-center"><ImageIcon size={48} className="mb-2"/> Без фото</div>
                )}
              </div>
              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-2">
                  {images.map((img, i) => (
                    <div
                      key={i}
                      onClick={() => setActiveImg(i)}
                      className={`h-16 w-16 shrink-0 rounded-lg cursor-pointer border-2 ${activeImg === i ? 'border-blue-500' : 'border-[#222] opacity-60 hover:opacity-100'}`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover rounded-md" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="flex flex-col gap-4">
            <span className="self-start text-xs px-2 py-1 rounded-md bg-[#141414] border border-[#333] text-gray-400">{source.label}</span>
            <h1 className="text-2xl font-bold text-white">{listing.title}</h1>
            {(() => {
              const isFav = favoriteIds.has(favKey(source.id, String(listing.id)));
              return (
                <button
                  onClick={() => toggleFavorite(source.id, listing.id, isFav, listing.price_cents)}
                  className={`self-start flex items-center gap-2 px-4 py-2 rounded-lg border transition ${
                    isFav
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-400 hover:bg-amber-500/25'
                      : 'bg-[#141414] border-[#333] text-gray-300 hover:border-amber-500/50 hover:text-amber-400'
                  }`}
                >
                  <span className="text-lg leading-none">{isFav ? '★' : '☆'}</span>
                  {isFav ? 'В избранном' : 'Добавить в избранное'}
                </button>
              );
            })()}
            <div className="flex items-center gap-4 text-lg font-semibold text-blue-400">
              <span><Euro size={20} className="inline mr-1 mb-1"/>{priceLabel}</span>
            </div>
            <div className="flex gap-4 text-sm text-gray-400">
              <span className="flex items-center gap-1"><Eye size={16}/> {listing.views_count || 0}</span>
              {features.likes && <span className="flex items-center gap-1"><Heart size={16}/> {listing.favorites_count || 0}</span>}
              <span className="flex items-center gap-1"><Calendar size={16}/> {listing.publication_date || '—'}</span>
            </div>
            {features.description && (
              <div className="bg-[#141414] border border-[#222] rounded-xl p-4 mt-2">
                <h3 className="text-white font-medium mb-2">Описание</h3>
                <p className="text-sm whitespace-pre-wrap text-gray-400">{listing.description || 'Описание отсутствует.'}</p>
              </div>
            )}
            {features.seller && listing.seller_name && (
              <div className="text-sm text-gray-400">Продавец: <span className="text-white">{listing.seller_name}</span></div>
            )}
            {!features.description && (
              <div className="text-sm text-gray-500">
                Для {source.label} в базе нет фото и описания — полные данные доступны на странице оригинала.
              </div>
            )}
          </div>
        </div>
        {snapshots.length > 0 && (
          <div className="mt-10 bg-[#141414] border border-[#222] rounded-xl p-6">
            <h3 className="text-white text-lg font-medium mb-4">История изменения цен</h3>
            <ul className="space-y-2 text-sm">
              {snapshots.map(s => (
                <li key={s.id} className="flex justify-between border-b border-[#222] pb-2">
                  <span className="text-gray-400">{s.recorded_at ? new Date(s.recorded_at).toLocaleString('ru-RU') : '—'}</span>
                  <span className="flex items-center gap-4">
                    {s.views != null && <span className="text-gray-500 flex items-center gap-1"><Eye size={14} /> {s.views}</span>}
                    <span className="text-white font-semibold">{s.price_cents ? `${(s.price_cents / 100).toFixed(2)} €` : '—'}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
