import { Star } from 'lucide-react';
export default function RatingChip({ rating = 4.2, count, compact = false }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 3,
        background: 'var(--color-rating)',
        color: '#fff',
        padding: compact ? '2px 6px' : '3px 7px',
        borderRadius: 6,
        fontSize: compact ? 11 : 12,
        fontWeight: 800,
        lineHeight: 1.1,
      }}
    >
      <Star size={compact ? 10 : 11} fill="#fff" color="#fff" />
      <span>{Number(rating).toFixed(1)}</span>
      {count && <span style={{ opacity: 0.9, fontWeight: 600 }}>({count})</span>}
    </span>
  );
}