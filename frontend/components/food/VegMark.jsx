export default function VegMark({ isVeg = true, size = 16 }) {
  const color = isVeg ? 'var(--color-veg)' : 'var(--color-nonveg)';
  return (
    <span
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        border: `1.5px solid ${color}`,
        borderRadius: 4,
        flexShrink: 0,
      }}
    >
      {isVeg ? (
        <span
          style={{
            width: size * 0.48,
            height: size * 0.48,
            borderRadius: '50%',
            background: color,
          }}
        />
      ) : (
        <span
          style={{
            width: 0,
            height: 0,
            borderLeft: `${size * 0.28}px solid transparent`,
            borderRight: `${size * 0.28}px solid transparent`,
            borderBottom: `${size * 0.48}px solid ${color}`,
          }}
        />
      )}
    </span>
  );
}