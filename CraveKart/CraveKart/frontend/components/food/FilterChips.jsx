import { SlidersHorizontal } from 'lucide-react';
import './Food.css';
const DEFAULT_FILTERS = [
  { id: 'fast', label: 'Fast Delivery' },
  { id: 'rating4', label: 'Rating 4.0+' },
  { id: 'pureVeg', label: 'Pure Veg' },
  { id: 'offers', label: 'Offers' },
  { id: 'under150', label: 'Under ₹150' },
];
export default function FilterChips({
  activeFilters = [],
  onToggleFilter,
  sortBy = 'relevance',
  onOpenSortSheet,
}) {
  return (
    <div className="ck-filter-strip no-scrollbar">
      {onOpenSortSheet && (
        <button
          type="button"
          className={`ck-chip ${sortBy !== 'relevance' ? 'ck-chip--active' : ''}`}
          onClick={onOpenSortSheet}
        >
          <SlidersHorizontal size={14} />
          <span>Sort{sortBy !== 'relevance' ? ` • ${sortBy}` : ''}</span>
        </button>
      )}
      {DEFAULT_FILTERS.map((f) => {
        const active = activeFilters.includes(f.id);
        return (
          <button
            key={f.id}
            type="button"
            className={`ck-chip ${active ? 'ck-chip--active' : ''}`}
            onClick={() => onToggleFilter(f.id)}
          >
            {f.label}
          </button>
        );
      })}
    </div>
  );
}