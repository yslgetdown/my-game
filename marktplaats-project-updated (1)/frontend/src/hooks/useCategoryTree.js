import { useEffect, useState } from 'react';
import { l1Label, l2Label } from '../categoryLabels';

// Берёт дерево категорий из вьюхи marktplaats_category_tree
// и подставляет русские названия из categoryLabels.js.
export function useCategoryTree(source) {
  const [tree, setTree] = useState(source.categoryTree || []);

  useEffect(() => {
    setTree(source.categoryTree || []);
    if (!source.features.categories) return;
    let cancelled = false;
    (async () => {
      const { data, error } = await source.client
        .from('marktplaats_category_tree')
        .select('name, children')
        .order('name');
      if (cancelled || error || !data?.length) return;

      const merged = data.map((row) => ({
        name: row.name,
        label: l1Label(row.name),
        children: (row.children || []).map((n) => ({ name: n, label: l2Label(row.name, n) })),
      }));
      setTree(merged);
    })();
    return () => { cancelled = true; };
  }, [source]);

  return tree;
}
