import { useMemo, useState } from 'react';
import {
  BarChart3,
  BellRing,
  Camera,
  Check,
  ClipboardList,
  IndianRupee,
  LayoutDashboard,
  Power,
  ShoppingBag,
  Store,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/common/SideBar';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatOrderDate } from '../../utils/formatters';
export default function CafeDashboardPage() {
  const { user } = useAuth();
  const { cafes, orders, toggleCafeOnline, updateOrderStatus } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [selectedCafeId, setSelectedCafeId] = useState(user?.cafeId || 'cafe-1');
  const cafe = cafes.find((c) => c.id === selectedCafeId) || cafes[0];
  const cafeOrders = useMemo(
    () => orders.filter((o) => o.cafeId === cafe?.id),
    [orders, cafe?.id]
  );
  const incomingOrders = cafeOrders.filter((o) => o.status === 'placed');
  const activeOrders = cafeOrders.filter((o) =>
    ['accepted', 'preparing', 'ready'].includes(o.status)
  );
  const deliveredOrders = cafeOrders.filter((o) => o.status === 'delivered');
  const totalRevenue = cafeOrders
    .filter((o) => !['cancelled', 'rejected'].includes(o.status))
    .reduce((sum, o) => sum + (o.bill?.itemTotal || o.bill?.grandTotal || 0), 0);
  const sidebarItems = [
    { path: '/cafe/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    {
      path: '/cafe/orders',
      label: 'Orders',
      icon: ClipboardList,
      badge: incomingOrders.length,
    },
    { path: '/cafe/menu', label: 'Menu', icon: UtensilsCrossed },
    { path: '/cafe/kitchen', label: 'Kitchen', icon: Camera },
    { path: '/cafe/analytics', label: 'Analytics', icon: BarChart3 },
    { path: '/cafe/profile', label: 'Profile', icon: User },
  ];
  const handleAccept = (orderId) => {
    updateOrderStatus(orderId, 'accepted');
    showToast(`Order #${orderId} accepted!`, 'success');
  };
  const handleReject = (orderId) => {
    updateOrderStatus(orderId, 'rejected', { rejectReason: 'Item unavailable right now' });
    showToast(`Order #${orderId} rejected`, 'info');
  };
  if (!cafe) return null;
  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Cafe Partner" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          {/* Top Cafe Banner & Online Toggle */}
          <div
            className="card"
            style={{
              padding: 18,
              marginBottom: 16,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Store size={20} color="var(--color-primary)" />
                <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{cafe.name}</h1>
                <span
                  className="pill"
                  style={{
                    background: cafe.isOnline ? 'var(--color-veg-bg)' : 'var(--color-error-bg)',
                    color: cafe.isOnline ? 'var(--color-veg)' : 'var(--color-error)',
                  }}
                >
                  {cafe.isOnline ? 'Accepting Orders' : 'Offline'}
                </span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 4 }}>
                {cafe.location} • FSSAI {cafe.fssai}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <select
                aria-label="Manage cafe branch"
                className="form-select"
                style={{ width: 'auto', padding: '8px 12px', fontSize: 12, fontWeight: 700 }}
                value={cafe.id}
                onChange={(e) => setSelectedCafeId(e.target.value)}
              >
                {cafes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                className={`btn btn-sm ${cafe.isOnline ? 'btn-success' : 'btn-secondary'}`}
                onClick={() => {
                  toggleCafeOnline(cafe.id);
                  showToast(
                    `${cafe.name} is now ${cafe.isOnline ? 'Offline' : 'Online'}`,
                    cafe.isOnline ? 'info' : 'success'
                  );
                }}
              >
                <Power size={15} />
                <span>{cafe.isOnline ? 'Go Offline' : 'Go Online'}</span>
              </button>
            </div>
          </div>
          {/* KPI Stats */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 12,
              marginBottom: 18,
            }}
          >
            <StatCard
              icon={BellRing}
              label="Incoming Orders"
              value={incomingOrders.length}
              accent="var(--color-primary)"
            />
            <StatCard
              icon={ShoppingBag}
              label="In Kitchen / Ready"
              value={activeOrders.length}
              accent="var(--color-info)"
            />
            <StatCard
              icon={IndianRupee}
              label="Today's Revenue"
              value={formatCurrency(totalRevenue)}
              accent="var(--color-veg)"
            />
            <StatCard
              icon={UtensilsCrossed}
              label="Menu Items"
              value={`${cafe.menu.filter((m) => m.inStock).length}/${cafe.menu.length} in stock`}
              accent="var(--color-text-primary)"
            />
          </div>
          {/* Incoming Orders Alert */}
          <section className="card" style={{ padding: 18, marginBottom: 16 }}>
            <div className="section-header">
              <div>
                <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  Incoming Order Queue ({incomingOrders.length})
                </h2>
                <p className="section-subtitle">
                  Accept orders quickly so student volunteers can be assigned
                </p>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/cafe/orders')}>
                View All Orders
              </button>
            </div>
            {incomingOrders.length === 0 ? (
              <div
                style={{
                  padding: '24px 16px',
                  textAlign: 'center',
                  background: 'var(--color-bg-subtle)',
                  borderRadius: 10,
                  color: 'var(--color-text-secondary)',
                  fontSize: 13,
                }}
              >
                No new incoming orders right now. Orders placed by students appear here immediately.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {incomingOrders.map((ord) => (
                  <div
                    key={ord.id}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      border: '1.5px solid var(--color-primary)',
                      background: 'var(--color-primary-light)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 15 }}>Order #{ord.id}</strong>
                        <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                          {formatOrderDate(ord.createdAt)}
                        </span>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>
                        {ord.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                        {ord.studentName} • {ord.address?.hostel} ({ord.address?.room}) •{' '}
                        <strong>{formatCurrency(ord.bill?.itemTotal || ord.bill?.grandTotal)}</strong>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ color: 'var(--color-error)', borderColor: '#F5C2C7' }}
                        onClick={() => handleReject(ord.id)}
                      >
                        <X size={14} /> Reject
                      </button>
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => handleAccept(ord.id)}
                      >
                        <Check size={14} /> Accept Order
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
          {/* Quick Shortcuts */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <div
              className="card"
              style={{ padding: 16, cursor: 'pointer' }}
              onClick={() => navigate('/cafe/menu')}
            >
              <strong style={{ fontSize: 15 }}>Manage Cafe Menu</strong>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                Add dishes, update prices, toggle stock availability ({cafe.menu.length} items)
              </p>
            </div>
            <div
              className="card"
              style={{ padding: 16, cursor: 'pointer' }}
              onClick={() => navigate('/cafe/orders')}
            >
              <strong style={{ fontSize: 15 }}>Order Pipeline</strong>
              <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                {activeOrders.length} active • {deliveredOrders.length} completed deliveries
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
function StatCard({ icon: Icon, label, value, accent }) {
  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)' }}>{label}</span>
        <Icon size={18} color={accent} />
      </div>
      <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--color-text-primary)' }}>{value}</div>
    </div>
  );
}