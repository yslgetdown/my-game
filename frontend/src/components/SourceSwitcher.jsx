import { SOURCE_LIST } from '../sources';

export function SourceSwitcher({ value, onChange }) {
  if (SOURCE_LIST.length < 2) return null;
  return (
    <div className="inline-flex rounded-lg border border-[#333] bg-[#0a0908] p-0.5">
      {SOURCE_LIST.map((s) => (
        <button
          key={s.id}
          onClick={() => s.id !== value && onChange(s.id)}
          className={`px-3 py-1.5 rounded-md text-sm transition-colors ${
            s.id === value ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
          }`}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}
