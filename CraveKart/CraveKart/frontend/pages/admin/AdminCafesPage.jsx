import { useMemo } from 'react';
import { Power, Star, Store, Trophy } from 'lucide-react';
import Sidebar from '../../components/common/SideBar';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';
import { computeRestaurantStats, getAdminSidebarItems, isLiveOrder } from './adminMetrics';

export default function AdminCafesPage() {
  const { cafes, orders, volunteers, toggleCafeOnline } = useData();
  const { showToast } = useToast();

  const liveOrders = useMemo(() => orders.filter(isLiveOrder), [orders]);
  const activeVolunteers = useMemo(() => volunteers.filter((v) => v.isOnline), [volunteers]);
  const stats = useMemo(() => computeRestaurantStats(cafes, orders), [cafes, orders]);

  const sidebarItems = getAdminSidebarItems({
    liveOrdersCount: liveOrders.length,
    activeVolunteersCount: activeVolunteers.length,
  });

  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Admin Command" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 1040, margin: '0 auto' }}>
          <div style={{ marginBottom: 16 }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
              Campus Restaurants Performance ({cafes.length})
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--color-text-secondary)' }}>
              Ranked by total order volume — identify top performing cafes and manage online status
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {stats.map((row, idx) => (
              <div
                key={row.cafe.id}
                className="card"
                style={{
                  padding: 16,
                  borderColor: idx === 0 ? '#F59E0B' : 'var(--color-border)',
                  background: idx === 0 ? 'linear-gradient(135deg, #FFFBEB 0%, #FFFFFF 100%)' : '#fff',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: 12,
                        background: idx === 0 ? '#F59E0B' : 'var(--color-bg-subtle)',
                        color: idx === 0 ? '#fff' : 'var(--color-text-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 900,
                      }}
                    >
                      {idx === 0 ? <Trophy size={20} /> : <Store size={20} />}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 16 }}>
                          #{idx + 1} {row.cafe.name}
                        </strong>
                        {idx === 0 && (
                          <span className="pill" style={{ background: '#FEF3C7', color: '#B45309' }}>
                            Highest Orders
                          </span>
                        )}
                        <span
                          className="pill"
                          style={{
                            background: row.cafe.isOnline ? 'var(--color-veg-bg)' : 'var(--color-error-bg)',
                            color: row.cafe.isOnline ? 'var(--color-veg)' : 'var(--color-error)',
                          }}
                        >
                          {row.cafe.isOnline ? 'Online' : 'Offline'}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                        {row.cafe.location} • {row.cafe.menu.length} menu items •{' '}
                        <Star size={12} fill="#FC8019" color="#FC8019" style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
                        {row.cafe.rating} ({row.cafe.ratingCount})
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 18, fontWeight: 900 }}>{row.totalOrders}</div>
                      <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>Total Orders</div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--color-primary)' }}>
                        {row.liveOrders}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>Current Live</div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--color-veg)' }}>
                        {formatCurrency(row.revenue)}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>Revenue</div>
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm ${row.cafe.isOnline ? 'btn-secondary' : 'btn-success'}`}
                      onClick={async () => {
                        try {
                          const wasOnline = row.cafe.isOnline;
                          await toggleCafeOnline(row.cafe.id);
                          showToast(
                            `${row.cafe.name} is now ${wasOnline ? 'Offline' : 'Online'}`,
                            'info'
                          );
                        } catch (error) {
                          showToast(error.message || 'Could not update cafe status', 'error');
                        }
                      }}
                    >
                      <Power size={13} /> {row.cafe.isOnline ? 'Set Offline' : 'Set Online'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
