import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
const ROTATING_HINTS = [
  "Search for 'biryani'",
  "Search for 'cold coffee'",
  "Search for 'momos'",
  "Search for 'masala dosa'",
  "Search for 'cheese maggi'",
];
export default function SearchBar({
  value = '',
  onChange,
  onClick,
  readOnly = false,
  autoFocus = false,
  placeholder,
}) {
  const [hintIdx, setHintIdx] = useState(0);
  useEffect(() => {
    if (placeholder) return undefined;
    const timer = setInterval(() => {
      setHintIdx((prev) => (prev + 1) % ROTATING_HINTS.length);
    }, 2600);
    return () => clearInterval(timer);
  }, [placeholder]);
  return (
    <div
      onClick={onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        background: 'var(--color-bg-surface)',
        border: '1px solid var(--color-border-strong)',
        borderRadius: 'var(--radius-card)',
        padding: '10px 14px',
        cursor: readOnly ? 'pointer' : 'text',
      }}
    >
      <Search size={18} color="var(--color-text-secondary)" style={{ flexShrink: 0 }} />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        readOnly={readOnly}
        autoFocus={autoFocus}
        placeholder={placeholder || ROTATING_HINTS[hintIdx]}
        style={{
          border: 'none',
          outline: 'none',
          width: '100%',
          fontSize: 14,
          color: 'var(--color-text-primary)',
          background: 'transparent',
          cursor: readOnly ? 'pointer' : 'text',
        }}
      />
      {value && !readOnly && (
        <button
          type="button"
          onClick={() => onChange?.('')}
          aria-label="Clear search"
          style={{ color: 'var(--color-text-muted)' }}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}