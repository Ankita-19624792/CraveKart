import { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  Camera,
  Check,
  ChefHat,
  ClipboardList,
  Clock,
  History,
  LayoutDashboard,
  MessageSquare,
  PackageCheck,
  Power,
  Send,
  Star,
  Store,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/common/SideBar';
import RatingChip from '../../components/food/RatingChip';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatOrderDate, formatTimeAgo } from '../../utils/formatters';

export default function CafeDashboardPage() {
  const { user } = useAuth();
  const { cafes, orders, reviews, loadingData, toggleCafeOnline, updateOrderStatus, replyToReview } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [replyDrafts, setReplyDrafts] = useState({});

  const cafe = cafes.find(
    (c) => c.id === user?.cafeId || (c.owner && c.owner === user?.id)
  );

  const cafeOrders = useMemo(
    () => orders.filter((o) => o.cafeId === cafe?.id),
    [orders, cafe?.id]
  );

  const cafeReviews = useMemo(
    () => reviews.filter((r) => r.cafeId === cafe?.id),
    [reviews, cafe?.id]
  );

  const incomingOrders = useMemo(
    () => cafeOrders.filter((o) => o.status === 'placed'),
    [cafeOrders]
  );
  const currentOrders = useMemo(
    () =>
      cafeOrders.filter((o) =>
        ['placed', 'accepted', 'preparing', 'ready', 'picked_up', 'on_the_way'].includes(o.status)
      ),
    [cafeOrders]
  );
  const pastOrders = useMemo(
    () =>
      cafeOrders.filter((o) => ['delivered', 'cancelled', 'rejected'].includes(o.status)),
    [cafeOrders]
  );

  const now = new Date();
  const ordersThisMonth = useMemo(
    () =>
      cafeOrders.filter((o) => {
        const d = new Date(o.createdAt);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }),
    [cafeOrders, now]
  );

  const monthlyRevenue = useMemo(
    () =>
      ordersThisMonth
        .filter((o) => !['cancelled', 'rejected'].includes(o.status))
        .reduce((sum, o) => sum + (o.bill?.itemTotal || o.bill?.grandTotal || 0), 0),
    [ordersThisMonth]
  );

  const avgRating = useMemo(() => {
    if (cafeReviews.length === 0) return cafe?.rating || 4.5;
    const avg = cafeReviews.reduce((s, r) => s + Number(r.foodRating || 5), 0) / cafeReviews.length;
    return Number(avg.toFixed(1));
  }, [cafeReviews, cafe?.rating]);

  const starBreakdown = useMemo(() => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    cafeReviews.forEach((r) => {
      const star = Math.min(5, Math.max(1, Math.round(r.foodRating || 5)));
      counts[star] += 1;
    });
    return counts;
  }, [cafeReviews]);

  const sidebarItems = [
    { path: '/cafe/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    {
      path: '/cafe/orders',
      label: 'Orders',
      icon: ClipboardList,
      badge: incomingOrders.length,
    },
    { path: '/cafe/menu', label: 'Menu', icon: UtensilsCrossed },
    { path: '/cafe/restaurants', label: 'Restaurants', icon: Store },
    { path: '/cafe/kitchen', label: 'Kitchen', icon: Camera },
    { path: '/cafe/analytics', label: 'Analytics', icon: BarChart3 },
    { path: '/cafe/profile', label: 'Profile', icon: User },
  ];

  const handleAccept = async (orderId) => {
    try {
      await updateOrderStatus(orderId, 'accepted');
      showToast(`Order #${orderId} accepted!`, 'success');
    } catch (error) {
      showToast(error.message || 'Could not accept order', 'error');
    }
  };

  const handleReject = async (orderId) => {
    try {
      await updateOrderStatus(orderId, 'rejected', { rejectReason: 'Item unavailable right now' });
      showToast(`Order #${orderId} rejected`, 'info');
    } catch (error) {
      showToast(error.message || 'Could not reject order', 'error');
    }
  };

  const handleSendReply = async (reviewId) => {
    const text = (replyDrafts[reviewId] || '').trim();
    if (!text) return;
    try {
      await replyToReview(reviewId, text);
      setReplyDrafts((prev) => ({ ...prev, [reviewId]: '' }));
      showToast('Reply posted to student review', 'success');
    } catch (error) {
      showToast(error.message || 'Could not post reply', 'error');
    }
  };

  if (!cafe) {
    return (
      <div className="dashboard-layout">
        <Sidebar items={sidebarItems} title="Cafe Partner" />
        <main className="dashboard-main mobile-safe-bottom">
          <div className="card" style={{ padding: 24, maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
            {loadingData ? 'Loading your cafe dashboard...' : 'No cafe profile is linked to this account.'}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Cafe Partner" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 1000, margin: '0 auto' }}>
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
                {cafe.location} • FSSAI {cafe.fssai} • Owner: {user?.name || 'Partner'}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span
                style={{
                  padding: '6px 12px',
                  borderRadius: 999,
                  background: 'var(--color-bg-subtle)',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Authorized Branch
              </span>
              <button
                className={`btn btn-sm ${cafe.isOnline ? 'btn-success' : 'btn-secondary'}`}
                onClick={async () => {
                  try {
                    const wasOnline = cafe.isOnline;
                    await toggleCafeOnline(cafe.id);
                    showToast(
                      `${cafe.name} is now ${wasOnline ? 'Offline' : 'Online'}`,
                      wasOnline ? 'info' : 'success'
                    );
                  } catch (error) {
                    showToast(error.message || 'Could not update online status', 'error');
                  }
                }}
              >
                <Power size={15} />
                <span>{cafe.isOnline ? 'Go Offline' : 'Go Online'}</span>
              </button>
            </div>
          </div>

          {/* 4 Requested Cafe Owner KPIs: Current, Past, This Month, Ratings */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 12,
              marginBottom: 18,
            }}
          >
            <StatCard
              icon={Clock}
              label="Current Orders"
              value={currentOrders.length}
              sub={`${incomingOrders.length} awaiting accept • ${currentOrders.length - incomingOrders.length} in progress`}
              accent="var(--color-primary)"
            />
            <StatCard
              icon={History}
              label="Past Orders"
              value={pastOrders.length}
              sub={`${pastOrders.filter((o) => o.status === 'delivered').length} delivered successfully`}
              accent="var(--color-info)"
            />
            <StatCard
              icon={CalendarDays}
              label="Orders This Month"
              value={ordersThisMonth.length}
              sub={`${formatCurrency(monthlyRevenue)} monthly sales`}
              accent="var(--color-veg)"
            />
            <StatCard
              icon={Star}
              label="Cafe Rating"
              value={`★ ${avgRating}`}
              sub={`${cafeReviews.length || cafe.ratingCount} student ratings`}
              accent="#F59E0B"
            />
          </div>

          {/* Current Orders Live Queue */}
          <section className="card" style={{ padding: 18, marginBottom: 16 }}>
            <div className="section-header">
              <div>
                <h2 className="section-title">Current Orders ({currentOrders.length})</h2>
                <p className="section-subtitle">
                  Accept incoming orders, mark preparing, or hand over to campus volunteers
                </p>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/cafe/orders')}>
                Full Order Manager
              </button>
            </div>

            {currentOrders.length === 0 ? (
              <div
                style={{
                  padding: '22px 16px',
                  textAlign: 'center',
                  background: 'var(--color-bg-subtle)',
                  borderRadius: 10,
                  color: 'var(--color-text-secondary)',
                  fontSize: 13,
                }}
              >
                No active orders right now. New student orders appear here automatically.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {currentOrders.map((ord) => (
                  <div
                    key={ord.id}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      border:
                        ord.status === 'placed'
                          ? '1.5px solid var(--color-primary)'
                          : '1px solid var(--color-border)',
                      background:
                        ord.status === 'placed' ? 'var(--color-primary-light)' : 'var(--color-bg-subtle)',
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
                        <span
                          className="pill"
                          style={{
                            background: '#fff',
                            color: 'var(--color-primary)',
                            textTransform: 'capitalize',
                          }}
                        >
                          {ord.status.replace('_', ' ')}
                        </span>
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

                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {ord.status === 'placed' && (
                        <>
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
                            <Check size={14} /> Accept
                          </button>
                        </>
                      )}
                      {ord.status === 'accepted' && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={async () => {
                            try {
                              await updateOrderStatus(ord.id, 'preparing');
                              showToast(`#${ord.id} marked Preparing`, 'info');
                            } catch (error) {
                              showToast(error.message || 'Could not update order', 'error');
                            }
                          }}
                        >
                          <ChefHat size={14} /> Start Preparing
                        </button>
                      )}
                      {(ord.status === 'accepted' || ord.status === 'preparing') && (
                        <button
                          className="btn btn-success btn-sm"
                          onClick={async () => {
                            try {
                              await updateOrderStatus(ord.id, 'ready');
                              showToast(`#${ord.id} is Ready for Pickup!`, 'success');
                            } catch (error) {
                              showToast(error.message || 'Could not update order', 'error');
                            }
                          }}
                        >
                          <PackageCheck size={14} /> Ready for Pickup
                        </button>
                      )}
                      {['ready', 'picked_up', 'on_the_way'].includes(ord.status) && (
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-veg)' }}>
                          {ord.volunteer ? `Rider: ${ord.volunteer.name}` : 'Awaiting volunteer pickup'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Past Orders + Ratings & Reviews Split */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: 16,
              marginBottom: 16,
            }}
          >
            {/* Past Orders */}
            <section className="card" style={{ padding: 18 }}>
              <div className="section-header" style={{ marginBottom: 12 }}>
                <div>
                  <h2 className="section-title">Past Orders ({pastOrders.length})</h2>
                  <p className="section-subtitle">Completed &amp; closed orders for {cafe.name}</p>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => navigate('/cafe/orders')}>
                  View All
                </button>
              </div>

              {pastOrders.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }}>
                  No past orders recorded yet.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {pastOrders.slice(0, 5).map((ord) => (
                    <div
                      key={ord.id}
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        background: 'var(--color-bg-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <strong style={{ fontSize: 13 }}>#{ord.id}</strong>
                          <span
                            className="pill"
                            style={{
                              background:
                                ord.status === 'delivered' ? 'var(--color-veg-bg)' : 'var(--color-error-bg)',
                              color: ord.status === 'delivered' ? 'var(--color-veg)' : 'var(--color-error)',
                              textTransform: 'capitalize',
                            }}
                          >
                            {ord.status}
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                          {ord.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 2 }}>
                          {ord.studentName} • {formatOrderDate(ord.updatedAt || ord.createdAt)}
                        </div>
                      </div>
                      <strong style={{ fontSize: 14 }}>
                        {formatCurrency(ord.bill?.itemTotal || ord.bill?.grandTotal)}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Ratings & Student Reviews */}
            <section className="card" style={{ padding: 18 }}>
              <div className="section-header" style={{ marginBottom: 12 }}>
                <div>
                  <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <MessageSquare size={17} color="var(--color-primary)" />
                    <span>Ratings &amp; Reviews</span>
                  </h2>
                  <p className="section-subtitle">
                    Overall ★ {avgRating} ({cafeReviews.length || cafe.ratingCount} ratings)
                  </p>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => navigate('/cafe/analytics')}>
                  Analytics
                </button>
              </div>

              {/* Star Breakdown */}
              <div
                style={{
                  padding: 12,
                  borderRadius: 10,
                  background: 'var(--color-bg-subtle)',
                  marginBottom: 12,
                }}
              >
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = starBreakdown[star] || 0;
                  const pct = cafeReviews.length > 0 ? Math.round((count / cafeReviews.length) * 100) : 0;
                  return (
                    <div
                      key={star}
                      style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, fontSize: 12 }}
                    >
                      <span style={{ width: 26, fontWeight: 700 }}>{star}★</span>
                      <div
                        style={{
                          flex: 1,
                          height: 7,
                          borderRadius: 999,
                          background: 'var(--color-border)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            background: star >= 4 ? 'var(--color-veg)' : '#F59E0B',
                          }}
                        />
                      </div>
                      <span style={{ width: 22, textAlign: 'right', color: 'var(--color-text-muted)' }}>
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>

              {cafeReviews.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }}>
                  No student reviews yet for this cafe.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {cafeReviews.slice(0, 3).map((rev) => (
                    <div
                      key={rev.id}
                      style={{
                        padding: 10,
                        borderRadius: 10,
                        border: '1px solid var(--color-border)',
                        background: '#fff',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <strong style={{ fontSize: 13 }}>{rev.author}</strong>{' '}
                          <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                            • {rev.hostel} • {formatTimeAgo(rev.createdAt)}
                          </span>
                        </div>
                        <RatingChip rating={rev.foodRating} size="sm" />
                      </div>
                      <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                        {rev.text}
                      </p>
                      {rev.ownerReply ? (
                        <div
                          style={{
                            marginTop: 6,
                            padding: '6px 8px',
                            borderRadius: 6,
                            background: 'var(--color-primary-light)',
                            fontSize: 11,
                          }}
                        >
                          <strong>Your reply:</strong> {rev.ownerReply}
                        </div>
                      ) : (
                        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                          <input
                            className="form-input"
                            style={{ padding: '5px 8px', fontSize: 12 }}
                            placeholder="Reply to student..."
                            value={replyDrafts[rev.id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                            }
                          />
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleSendReply(rev.id)}
                          >
                            <Send size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, sub, accent }) {
  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)' }}>{label}</span>
        <Icon size={18} color={accent} />
      </div>
      <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--color-text-primary)' }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: 'var(--color-text-secondary)', marginTop: 4 }}>{sub}</div>}
    </div>
  );
}
