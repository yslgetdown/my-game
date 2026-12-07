import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, ChevronRight, XCircle } from 'lucide-react';
export default function CategoryTreeFilter({ categories = [], excluded = [], onChange = () => {} }) {
  const excludedCount = excluded.filter(c => !c.includes('/') || !excluded.includes(c.split('/')[0])).length;
  const [isOpen, setIsOpen] = useState(false);
  const [expanded, setExpanded] = useState({});
  const dropdownRef = useRef(null);
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  const childKeys = (l1) => (l1.children || []).map(c => `${l1.name}/${c.name}`);
  const uniq = (arr) => Array.from(new Set(arr));

  // Родитель + все его подкатегории переключаются вместе
  const toggleL1 = (l1) => {
    const keys = [l1.name, ...childKeys(l1)];
    if (excluded.includes(l1.name)) onChange(excluded.filter(c => !keys.includes(c)));
    else onChange(uniq([...excluded, ...keys]));
  };
  const toggleL2 = (l1, l2) => {
    const key = `${l1.name}/${l2.name}`;
    const siblings = childKeys(l1);
    if (excluded.includes(l1.name)) {
      // родитель исключён -> включаем только эту подкатегорию, остальные остаются исключёнными
      onChange(uniq([...excluded.filter(c => c !== l1.name && c !== key), ...siblings.filter(k => k !== key)]));
    } else if (excluded.includes(key)) {
      onChange(excluded.filter(c => c !== key));
    } else {
      const next = [...excluded, key];
      // если исключены все подкатегории -> исключаем и родителя
      onChange(siblings.every(k => next.includes(k)) ? uniq([...next, l1.name]) : next);
    }
  };
  const excludeAll = () => onChange(uniq(categories.flatMap(c => [c.name, ...childKeys(c)])));
  const includeAll = () => onChange([]);
  const toggleExpand = (name) => {
    setExpanded(prev => ({ ...prev, [name]: !prev[name] }));
  };
  return (
    <div className="relative w-full" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-sm w-full transition-colors ${
          excluded.length > 0
            ? 'bg-red-900/20 border-red-500 text-red-400'
            : 'bg-[#0a0908] border-[#333] text-gray-300 hover:bg-[#1a1a1a]'
        }`}
      >
        <span>Категории {excluded.length > 0 && `(искл: ${excludedCount})`}</span>
        <ChevronDown size={14} className={isOpen ? 'rotate-180' : ''} />
      </button>
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-72 max-h-96 overflow-y-auto bg-[#141414] border border-[#333] rounded-xl p-2 shadow-2xl z-50">
          <div className="flex gap-2 mb-2 pb-2 border-b border-[#333]">
            <button
              onClick={excludeAll}
              className="flex-1 flex items-center justify-center gap-1 px-2 py-1 rounded-md text-xs text-red-400 border border-red-500/40 hover:bg-red-900/20 transition-colors"
            >
              <XCircle size={12} /> Исключить все
            </button>
            <button
              onClick={includeAll}
              className="flex-1 px-2 py-1 rounded-md text-xs text-gray-300 border border-[#333] hover:bg-[#1a1a1a] transition-colors"
            >
              Включить все
            </button>
          </div>
          {categories.map(l1 => (
            <div key={l1.name} className="mb-1">
              <div className="flex items-center gap-1">
                {l1.children?.length > 0 ? (
                  <button
                    onClick={() => toggleExpand(l1.name)}
                    className="p-1 text-gray-500 hover:text-white"
                  >
                    {expanded[l1.name] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </button>
                ) : (
                  <div className="w-6" />
                )}
                <label className="flex items-center gap-2 flex-1 cursor-pointer py-1 text-sm text-gray-300 hover:text-white">
                  <input
                    type="checkbox"
                    checked={!excluded.includes(l1.name)}
                    onChange={() => toggleL1(l1)}
                    className="accent-blue-500 rounded bg-[#0a0908] border-[#333]"
                  />
                  {l1.label}
                </label>
              </div>
              {expanded[l1.name] && l1.children?.length > 0 && (
                <div className="ml-6 mt-1 space-y-1 border-l border-[#333] pl-2">
                  {l1.children.map(l2 => (
                    <label
                      key={l2.name}
                      className="flex items-center gap-2 cursor-pointer py-1 text-xs text-gray-400 hover:text-gray-200"
                    >
                      <input
                        type="checkbox"
                        checked={!excluded.includes(l1.name) && !excluded.includes(`${l1.name}/${l2.name}`)}
                        onChange={() => toggleL2(l1, l2)}
                        className="accent-blue-500 rounded bg-[#0a0908] border-[#333]"
                      />
                      {l2.label}
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
