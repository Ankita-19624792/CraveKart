import { Minus, Plus } from 'lucide-react';
export default function QuantityStepper({
  quantity = 0,
  onAdd,
  onIncrement,
  onDecrement,
  disabled = false,
  size = 'md',
}) {
  const isSm = size === 'sm';
  if (disabled) {
    return (
      <span
        style={{
          padding: isSm ? '5px 10px' : '7px 14px',
          borderRadius: 8,
          background: 'var(--color-bg-subtle)',
          border: '1px solid var(--color-border)',
          color: 'var(--color-text-muted)',
          fontSize: 11,
          fontWeight: 700,
        }}
      >
        OUT OF STOCK
      </span>
    );
  }
  if (quantity <= 0) {
    return (
      <button
        type="button"
        onClick={onAdd}
        style={{
          minWidth: isSm ? 74 : 92,
          padding: isSm ? '5px 14px' : '7px 18px',
          borderRadius: 8,
          background: '#FFFFFF',
          border: '1px solid var(--color-border-strong)',
          boxShadow: '0 2px 8px rgba(40,44,63,0.12)',
          color: 'var(--color-veg)',
          fontWeight: 900,
          fontSize: isSm ? 12 : 13,
          letterSpacing: '0.02em',
        }}
      >
        ADD
      </button>
    );
  }
  return (
    <div
      style={{
        minWidth: isSm ? 74 : 92,
        height: isSm ? 28 : 34,
        borderRadius: 8,
        background: '#FFFFFF',
        border: '1px solid var(--color-veg)',
        boxShadow: '0 2px 8px rgba(40,44,63,0.12)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 6px',
        color: 'var(--color-veg)',
        fontWeight: 900,
        fontSize: isSm ? 12 : 13,
      }}
    >
      <button
        type="button"
        onClick={onDecrement}
        aria-label="Decrease quantity"
        style={{ color: 'var(--color-veg)', padding: 4, display: 'flex' }}
      >
        <Minus size={14} strokeWidth={2.8} />
      </button>
      <span>{quantity}</span>
      <button
        type="button"
        onClick={onIncrement}
        aria-label="Increase quantity"
        style={{ color: 'var(--color-veg)', padding: 4, display: 'flex' }}
      >
        <Plus size={14} strokeWidth={2.8} />
      </button>
    </div>
  );
}