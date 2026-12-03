export function Skeleton({ width = '100%', height = 16, radius = 8, style = {} }) {
  return (
    <div
      className="skeleton"
      style={{ width, height, borderRadius: radius, ...style }}
      aria-hidden="true"
    />
  );
}
export function RestaurantCardSkeleton() {
  return (
    <div className="card" style={{ overflow: 'hidden', paddingBottom: 12 }}>
      <Skeleton height={160} radius={0} />
      <div style={{ padding: '12px 12px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Skeleton width="72%" height={18} />
        <Skeleton width="48%" height={14} />
        <Skeleton width="60%" height={13} />
      </div>
    </div>
  );
}