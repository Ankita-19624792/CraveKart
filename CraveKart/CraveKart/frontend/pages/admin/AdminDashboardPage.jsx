import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Bike,
  ClipboardList,
  LogOut,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/common/SideBar';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../services/api';
import { formatCurrency, formatTimeAgo } from '../../utils/formatters';
import { getAdminSidebarItems } from './adminMetrics';

const STATUS_FILTERS = [
  { id: 'all', label: 'All Live' },
  { id: 'placed', label: 'New Placed' },
  { id: 'kitchen', label: 'Preparing / Ready' },
  { id: 'delivery', label: 'Out for Delivery' },
];

export default function AdminDashboardPage() {
  const { user, token, logout } = useAuth();
  const { orders, volunteers } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [liveFilter, setLiveFilter] = useState('all');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.getOverview(token);
      setOverview(data);
    } catch (err) {
      const msg = err.message || 'Could not load admin overview';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, showToast]);

  // Load directly from GET /api/admin/overview and re-sync when Socket updates orders/volunteers
  useEffect(() => {
    loadOverview();
  }, [loadOverview, orders, volunteers]);

  const totalOrders = overview?.totalOrders ?? 0;
  const deliveredCount = overview?.deliveredCount ?? 0;
  const totalRevenue = overview?.totalRevenue ?? 0;
  const liveOrders = useMemo(() => overview?.liveOrders || [], [overview]);
  const adminVolunteers = useMemo(() => overview?.volunteers || [], [overview]);
  const activeVolunteersCount = overview?.activeVolunteersCount ?? 0;
  const totalVolunteersCount = overview?.totalVolunteersCount ?? adminVolunteers.length;
  const restaurantLeaderboard = useMemo(
    () => overview?.restaurantLeaderboard || [],
    [overview]
  );
  const topRestaurant = overview?.topRestaurant || restaurantLeaderboard[0] || null;
  const maxCafeOrders = Math.max(1, topRestaurant?.totalOrders || 1);

  const filteredLiveOrders = useMemo(() => {
    if (liveFilter === 'all') return liveOrders;
    if (liveFilter === 'placed') return liveOrders.filter((o) => o.status === 'placed');
    if (liveFilter === 'kitchen') {
      return liveOrders.filter((o) => ['accepted', 'preparing', 'ready'].includes(o.status));
    }
    return liveOrders.filter((o) => ['picked_up', 'on_the_way'].includes(o.status));
  }, [liveOrders, liveFilter]);

  const sidebarItems = getAdminSidebarItems({
    liveOrdersCount: liveOrders.length,
    activeVolunteersCount,
  });

  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Admin Command" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 1040, margin: '0 auto' }}>
          {/* Admin Header */}
          <div
            className="card"
            style={{
              padding: 18,
              marginBottom: 16,
              background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
              color: '#fff',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={20} color="#FC8019" />
                <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
                  CraveKart Campus Admin Dashboard
                </h1>
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.78)', marginTop: 4 }}>
                {user?.name || 'Campus Admin'} • {user?.designation || 'Operations Head'} •{' '}
                {user?.college || 'IIT Campus North'}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                className="pill"
                style={{ background: 'rgba(27, 166, 114, 0.2)', color: '#4ADE80' }}
              >
                <Activity size={13} /> Live Campus Monitor
              </span>
              <button
                type="button"
                className="btn btn-sm"
                style={{ background: 'rgba(255,255,255,0.14)', color: '#fff' }}
                disabled={loading}
                onClick={loadOverview}
              >
                <RefreshCw size={13} /> {loading ? 'Syncing' : 'Refresh'}
              </button>
              <button
                type="button"
                className="btn btn-sm"
                style={{ background: 'rgba(255,255,255,0.14)', color: '#fff' }}
                onClick={() => {
                  logout();
                  navigate('/login/admin');
                }}
              >
                <LogOut size={14} /> Logout
              </button>
            </div>
          </div>

          {error && (
            <div
              className="card"
              style={{
                padding: 14,
                marginBottom: 16,
                background: 'var(--color-error-bg)',
                borderColor: 'var(--color-error)',
                color: 'var(--color-error)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 700 }}>{error}</span>
              <button className="btn btn-secondary btn-sm" onClick={loadOverview}>
                Retry
              </button>
            </div>
          )}

          {/* 4 Headline KPI Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 12,
              marginBottom: 18,
            }}
          >
            <AdminStatCard
              icon={ClipboardList}
              label="Total Orders"
              value={loading && !overview ? '—' : totalOrders}
              sub={`${deliveredCount} delivered • ${formatCurrency(totalRevenue)} GMV`}
              accent="#2563EB"
              onClick={() => navigate('/admin/orders')}
            />
            <AdminStatCard
              icon={Activity}
              label="Current Live Orders"
              value={loading && !overview ? '—' : liveOrders.length}
              sub="In kitchen or out for delivery"
              accent="#FC8019"
              onClick={() => navigate('/admin/orders')}
            />
            <AdminStatCard
              icon={Bike}
              label="Active Volunteers"
              value={loading && !overview ? '—' : `${activeVolunteersCount} / ${totalVolunteersCount}`}
              sub={`${liveOrders.filter((o) => o.volunteer).length} currently on delivery`}
              accent="#1BA672"
              onClick={() => navigate('/admin/volunteers')}
            />
            <AdminStatCard
              icon={Trophy}
              label="Highest Order Restaurant"
              value={topRestaurant?.cafe?.name || (loading ? 'Loading...' : '—')}
              sub={`${topRestaurant?.totalOrders || 0} orders (${Math.round(((topRestaurant?.totalOrders || 0) / Math.max(1, totalOrders)) * 100)}% share)`}
              accent="#D97706"
              onClick={() => navigate('/admin/cafes')}
            />
          </div>

          {/* Restaurant Having Highest Orders Spotlight + Leaderboard */}
          <section className="card" style={{ padding: 18, marginBottom: 18 }}>
            <div className="section-header">
              <div>
                <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Trophy size={18} color="#D97706" />
                  <span>Top Ordered Restaurants Leaderboard</span>
                </h2>
                <p className="section-subtitle">
                  Ranked by total campus orders across all canteens and cafes
                </p>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/cafes')}>
                Manage Restaurants
              </button>
            </div>

            {topRestaurant && (
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #FFFBEB 0%, #FFF3E8 100%)',
                  border: '1.5px solid #F59E0B',
                  marginBottom: 14,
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
                      width: 44,
                      height: 44,
                      borderRadius: 12,
                      background: '#F59E0B',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 900,
                    }}
                  >
                    <Award size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 800, color: '#B45309' }}>
                      #1 HIGHEST ORDER RESTAURANT
                    </div>
                    <div style={{ fontSize: 17, fontWeight: 900 }}>{topRestaurant.cafe?.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                      {topRestaurant.cafe?.location} • ★ {topRestaurant.cafe?.rating}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--color-text-secondary)', fontWeight: 700 }}>
                      TOTAL ORDERS
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 900, color: '#B45309' }}>
                      {topRestaurant.totalOrders}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--color-text-secondary)', fontWeight: 700 }}>
                      CURRENT LIVE
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--color-primary)' }}>
                      {topRestaurant.liveOrders}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--color-text-secondary)', fontWeight: 700 }}>
                      REVENUE
                    </div>
                    <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--color-veg)' }}>
                      {formatCurrency(topRestaurant.revenue)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {restaurantLeaderboard.map((row, idx) => {
                const widthPct = Math.round((row.totalOrders / maxCafeOrders) * 100);
                return (
                  <div
                    key={row.cafe?.id || idx}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'var(--color-bg-subtle)',
                      display: 'grid',
                      gridTemplateColumns: 'minmax(180px, 1.6fr) 1.5fr auto',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 999,
                          background: idx === 0 ? '#F59E0B' : 'var(--color-border)',
                          color: idx === 0 ? '#fff' : 'var(--color-text-primary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 12,
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {idx + 1}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 800,
                            fontSize: 13,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {row.cafe?.name}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>
                          ★ {row.cafe?.rating} • {row.liveOrders} live • {row.deliveredOrders} delivered
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div
                        style={{
                          flex: 1,
                          height: 8,
                          background: 'var(--color-border)',
                          borderRadius: 999,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${Math.max(6, widthPct)}%`,
                            height: '100%',
                            background: idx === 0 ? '#FC8019' : '#64748B',
                            borderRadius: 999,
                          }}
                        />
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 800, minWidth: 58 }}>
                        {row.totalOrders} orders
                      </span>
                    </div>

                    <strong style={{ fontSize: 13, color: 'var(--color-veg)' }}>
                      {formatCurrency(row.revenue)}
                    </strong>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Bottom Split: Current Live Orders + Active Volunteers */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: 16,
            }}
          >
            {/* Current Live Orders */}
            <section className="card" style={{ padding: 18 }}>
              <div className="section-header" style={{ marginBottom: 10 }}>
                <div>
                  <h2 className="section-title">Current Orders ({liveOrders.length})</h2>
                  <p className="section-subtitle">Real-time orders moving across campus</p>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/orders')}>
                  All Orders
                </button>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                {STATUS_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`ck-chip ${liveFilter === f.id ? 'ck-chip--active' : ''}`}
                    onClick={() => setLiveFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredLiveOrders.length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', fontSize: 13, color: 'var(--color-text-secondary)' }}>
                  No orders in this stage right now.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {filteredLiveOrders.map((ord) => (
                    <div
                      key={ord.id}
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        background: 'var(--color-bg-subtle)',
                        border: '1px solid var(--color-border)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong style={{ fontSize: 14 }}>#{ord.id}</strong>
                          <span
                            className="pill"
                            style={{
                              background: 'var(--color-primary-light)',
                              color: 'var(--color-primary)',
                              textTransform: 'capitalize',
                            }}
                          >
                            {ord.status.replace('_', ' ')}
                          </span>
                        </div>
                        <strong style={{ fontSize: 14 }}>{formatCurrency(ord.bill?.grandTotal)}</strong>
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>
                        {ord.cafeName} → {ord.address?.hostel} ({ord.address?.room})
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--color-text-secondary)', marginTop: 3 }}>
                        Student: {ord.studentName} • Volunteer:{' '}
                        <strong>{ord.volunteer ? ord.volunteer.name : 'Unassigned'}</strong> •{' '}
                        {formatTimeAgo(ord.createdAt)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Active Volunteers */}
            <section className="card" style={{ padding: 18 }}>
              <div className="section-header" style={{ marginBottom: 10 }}>
                <div>
                  <h2 className="section-title">Active Volunteers ({activeVolunteersCount})</h2>
                  <p className="section-subtitle">Online campus riders &amp; current drops</p>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/volunteers')}>
                  Full Roster
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {adminVolunteers.map((vol) => {
                  const assignedOrder = liveOrders.find((o) => o.volunteer?.id === vol.id);
                  return (
                    <div
                      key={vol.id}
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        background: 'var(--color-bg-subtle)',
                        border: '1px solid var(--color-border)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong style={{ fontSize: 14 }}>{vol.name}</strong>
                          <span
                            className="pill"
                            style={{
                              background: !vol.isOnline
                                ? 'var(--color-error-bg)'
                                : assignedOrder
                                  ? 'var(--color-primary-light)'
                                  : 'var(--color-veg-bg)',
                              color: !vol.isOnline
                                ? 'var(--color-error)'
                                : assignedOrder
                                  ? 'var(--color-primary)'
                                  : 'var(--color-veg)',
                            }}
                          >
                            {!vol.isOnline
                              ? 'Offline'
                              : assignedOrder
                                ? `Delivering #${assignedOrder.id}`
                                : 'Available'}
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 3 }}>
                          {vol.vehicle} • {vol.hostel} • ★ {vol.rating}
                        </div>
                        {assignedOrder && (
                          <div style={{ fontSize: 11, color: 'var(--color-primary)', fontWeight: 700, marginTop: 3 }}>
                            <MapPin size={11} style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
                            {assignedOrder.cafeName} → {assignedOrder.address?.hostel}
                          </div>
                        )}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 900, fontSize: 15 }}>{vol.deliveriesToday}</div>
                        <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>Today</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

function AdminStatCard({ icon: Icon, label, value, sub, accent, onClick }) {
  return (
    <div
      className="card"
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && onClick) onClick();
      }}
      style={{ padding: 16, cursor: 'pointer' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)' }}>{label}</span>
        <Icon size={18} color={accent} />
      </div>
      <div
        style={{
          fontSize: 20,
          fontWeight: 900,
          color: 'var(--color-text-primary)',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: 11, color: 'var(--color-text-secondary)', marginTop: 4 }}>{sub}</div>
    </div>
  );
}
