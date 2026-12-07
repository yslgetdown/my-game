import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { getDeviceId } from '../lib/deviceId';

// Ключ избранного: "источник:id" (id разных сайтов могут совпасть)
export const favKey = (source, id) => `${source}:${id}`;

export function useFavoriteIds() {
  const [favoriteIds, setFavoriteIds] = useState(new Set());

  const reload = useCallback(async () => {
    const { data } = await supabase
      .from('favorites')
      .select('listing_id, source')
      .eq('user_id', getDeviceId());
    setFavoriteIds(
      new Set((data || []).map((r) => favKey(r.source || 'marktplaats', r.listing_id)))
    );
  }, []);

  useEffect(() => { reload(); }, [reload]);

  const toggleFavorite = useCallback(async (source, listingId, isCurrentlyFavorite, priceCents) => {
    const user_id = getDeviceId();
    const strId = String(listingId);
    const key = favKey(source, strId);
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (isCurrentlyFavorite) next.delete(key);
      else next.add(key);
      return next;
    });
    if (isCurrentlyFavorite) {
      await supabase
        .from('favorites')
        .delete()
        .eq('user_id', user_id)
        .eq('source', source)
        .eq('listing_id', strId);
    } else {
      await supabase.from('favorites').insert({
        user_id,
        source,
        listing_id: strId,
        price_at_add: priceCents ?? null,
      });
    }
    await reload();
  }, [reload]);

  return { favoriteIds, toggleFavorite, reload };
}
