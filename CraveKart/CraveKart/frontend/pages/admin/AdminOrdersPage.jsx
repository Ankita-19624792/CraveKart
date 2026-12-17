import { useMemo, useState } from 'react';
import { ClipboardList, MapPin } from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import SearchBar from '../../components/common/SearchBar';
import Sidebar from '../../components/common/SideBar';
import { useData } from '../../context/DataContext';
import { formatCurrency, formatOrderDate } from '../../utils/formatters';
import { getAdminSidebarItems, isLiveOrder } from './adminMetrics';

export default function AdminOrdersPage() {
  const { orders, volunteers } = useData();
  const [tab, setTab] = useState('all'); // all | live | delivered | cancelled
  const [query, setQuery] = useState('');

  const liveOrders = useMemo(() => orders.filter(isLiveOrder), [orders]);
  const deliveredOrders = useMemo(() => orders.filter((o) => o.status === 'delivered'), [orders]);
  const cancelledOrders = useMemo(
    () => orders.filter((o) => ['cancelled', 'rejected'].includes(o.status)),
    [orders]
  );

  const activeVolunteersCount = volunteers.filter((v) => v.isOnline).length;
  const sidebarItems = getAdminSidebarItems({
    liveOrdersCount: liveOrders.length,
    activeVolunteersCount,
  });

  const filteredOrders = useMemo(() => {
    const base =
      tab === 'live'
        ? liveOrders
        : tab === 'delivered'
          ? deliveredOrders
          : tab === 'cancelled'
            ? cancelledOrders
            : orders;
    const q = query.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.cafeName.toLowerCase().includes(q) ||
        o.studentName.toLowerCase().includes(q) ||
        (o.address?.hostel || '').toLowerCase().includes(q)
    );
  }, [tab, query, orders, liveOrders, deliveredOrders, cancelledOrders]);

  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Admin Command" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 1040, margin: '0 auto' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              marginBottom: 14,
            }}
          >
            <div>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
                All Campus Orders ({orders.length})
              </h1>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                Monitor every order from placement to volunteer hostel delivery
              </p>
            </div>
            <div style={{ width: 280, maxWidth: '100%' }}>
              <SearchBar
                value={query}
                onChange={setQuery}
                placeholder="Search order ID, cafe, student..."
              />
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              gap: 8,
              borderBottom: '1px solid var(--color-border)',
              marginBottom: 16,
              overflowX: 'auto',
            }}
          >
            {[
              { id: 'all', label: `Total (${orders.length})` },
              { id: 'live', label: `Current Live (${liveOrders.length})` },
              { id: 'delivered', label: `Delivered (${deliveredOrders.length})` },
              { id: 'cancelled', label: `Cancelled (${cancelledOrders.length})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={{
                  padding: '10px 14px',
                  fontWeight: 800,
                  fontSize: 13,
                  whiteSpace: 'nowrap',
                  borderBottom:
                    tab === t.id
                      ? '2.5px solid var(--color-primary)'
                      : '2.5px solid transparent',
                  color: tab === t.id ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No matching orders"
              description="Try clearing the search query or switching tabs."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {filteredOrders.map((ord) => (
                <div key={ord.id} className="card" style={{ padding: 16 }}>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 10,
                      marginBottom: 8,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 15 }}>Order #{ord.id}</strong>
                        <span
                          className="pill"
                          style={{
                            background:
                              ord.status === 'delivered'
                                ? 'var(--color-veg-bg)'
                                : ['cancelled', 'rejected'].includes(ord.status)
                                  ? 'var(--color-error-bg)'
                                  : 'var(--color-primary-light)',
                            color:
                              ord.status === 'delivered'
                                ? 'var(--color-veg)'
                                : ['cancelled', 'rejected'].includes(ord.status)
                                  ? 'var(--color-error)'
                                  : 'var(--color-primary)',
                            textTransform: 'capitalize',
                          }}
                        >
                          {ord.status.replace('_', ' ')}
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 3 }}>
                        Student: <strong>{ord.studentName}</strong> • {formatOrderDate(ord.createdAt)}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <strong style={{ fontSize: 16 }}>{formatCurrency(ord.bill?.grandTotal)}</strong>
                      <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                        {ord.paymentMethod}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      background: 'var(--color-bg-subtle)',
                      fontSize: 12,
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={14} color="var(--color-primary)" />
                      <span>
                        <strong>{ord.cafeName}</strong> ({ord.cafeLocation}) →{' '}
                        <strong>{ord.address?.hostel}</strong>, {ord.address?.room}
                      </span>
                    </div>
                    <div>
                      Volunteer:{' '}
                      <strong>{ord.volunteer ? `${ord.volunteer.name} (${ord.volunteer.vehicle})` : 'Pending assignment'}</strong>
                    </div>
                  </div>

                  <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 8 }}>
                    <strong>Items:</strong> {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
