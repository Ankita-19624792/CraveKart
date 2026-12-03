import { useMemo, useState } from 'react';
import {
  BarChart3,
  Camera,
  ClipboardList,
  IndianRupee,
  LayoutDashboard,
  MessageSquare,
  Send,
  Sparkles,
  TrendingUp,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import Sidebar from '../../components/common/SideBar';
import RatingChip from '../../components/food/RatingChip';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatTimeAgo } from '../../utils/formatters';
const WEEKLY_SERIES = [
  { day: 'Mon', revenue: 1840 },
  { day: 'Tue', revenue: 2150 },
  { day: 'Wed', revenue: 1980 },
  { day: 'Thu', revenue: 2640 },
  { day: 'Fri', revenue: 3420 },
  { day: 'Sat', revenue: 4120 },
  { day: 'Sun', revenue: 3890 },
];
export default function CafeAnalyticsPage() {
  const { user } = useAuth();
  const { cafes, orders, reviews, replyToReview } = useData();
  const { showToast } = useToast();
  const [selectedCafeId, setSelectedCafeId] = useState(user?.cafeId || 'cafe-1');
  const cafe = cafes.find((c) => c.id === selectedCafeId) || cafes[0];
  const [replyDrafts, setReplyDrafts] = useState({});
  const cafeOrders = useMemo(
    () => orders.filter((o) => o.cafeId === cafe?.id),
    [orders, cafe?.id]
  );
  const cafeReviews = useMemo(
    () => reviews.filter((r) => r.cafeId === cafe?.id),
    [reviews, cafe?.id]
  );
  const incomingCount = cafeOrders.filter((o) => o.status === 'placed').length;
  const validOrders = cafeOrders.filter((o) => !['cancelled', 'rejected'].includes(o.status));
  const liveRevenue = validOrders.reduce(
    (sum, o) => sum + (o.bill?.itemTotal || o.bill?.grandTotal || 0),
    0
  );
  const avgOrderValue = validOrders.length > 0 ? Math.round(liveRevenue / validOrders.length) : 0;
  const popularItems = useMemo(() => {
    if (!cafe) return [];
    return [...cafe.menu]
      .sort((a, b) => (b.ratingCount || 0) - (a.ratingCount || 0))
      .slice(0, 5);
  }, [cafe]);
  const maxWeekly = Math.max(...WEEKLY_SERIES.map((d) => d.revenue));
  const sidebarItems = [
    { path: '/cafe/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/cafe/orders', label: 'Orders', icon: ClipboardList, badge: incomingCount },
    { path: '/cafe/menu', label: 'Menu', icon: UtensilsCrossed },
    { path: '/cafe/kitchen', label: 'Kitchen', icon: Camera },
    { path: '/cafe/analytics', label: 'Analytics', icon: BarChart3 },
    { path: '/cafe/profile', label: 'Profile', icon: User },
  ];
  const handleSendReply = (reviewId) => {
    const text = (replyDrafts[reviewId] || '').trim();
    if (!text) return;
    replyToReview(reviewId, text);
    setReplyDrafts((prev) => ({ ...prev, [reviewId]: '' }));
    showToast('Reply posted to student review', 'success');
  };
  if (!cafe) return null;
  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Cafe Partner" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              marginBottom: 16,
            }}
          >
            <div>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
                Sales Analytics &amp; Reviews • {cafe.name}
              </h1>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                Track revenue trends, top-selling dishes, and respond to hostel feedback
              </p>
            </div>
            <select
              aria-label="Select cafe"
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
          </div>
          {/* Summary KPIs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 12,
              marginBottom: 18,
            }}
          >
            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                Session Revenue
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--color-veg)', marginTop: 6 }}>
                {formatCurrency(liveRevenue)}
              </div>
            </div>
            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                Total Valid Orders
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}>{validOrders.length}</div>
            </div>
            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                Avg Order Value
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--color-primary)', marginTop: 6 }}>
                {formatCurrency(avgOrderValue)}
              </div>
            </div>
            <div className="card" style={{ padding: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                Cafe Rating
              </div>
              <div style={{ fontSize: 22, fontWeight: 900, marginTop: 6 }}>
                ★ {cafe.rating} <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>({cafe.ratingCount})</span>
              </div>
            </div>
          </div>
          {/* Weekly Revenue Chart + Demand Insights */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 14,
              marginBottom: 18,
            }}
          >
            <section className="card" style={{ padding: 18 }}>
              <div className="section-header">
                <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <IndianRupee size={17} color="var(--color-primary)" /> Weekly Sales Report
                </h2>
                <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--color-veg)' }}>
                  {formatCurrency(WEEKLY_SERIES.reduce((s, d) => s + d.revenue, 0))}
                </span>
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  gap: 10,
                  height: 150,
                  paddingTop: 12,
                }}
              >
                {WEEKLY_SERIES.map((d) => {
                  const pct = Math.round((d.revenue / maxWeekly) * 100);
                  return (
                    <div
                      key={d.day}
                      style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 6,
                        height: '100%',
                        justifyContent: 'flex-end',
                      }}
                    >
                      <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--color-text-muted)' }}>
                        ₹{Math.round(d.revenue / 100) / 10}k
                      </span>
                      <div
                        style={{
                          width: '100%',
                          maxWidth: 32,
                          height: `${Math.max(12, pct * 0.72)}%`,
                          borderRadius: '6px 6px 2px 2px',
                          background:
                            d.day === 'Sat' ? 'var(--color-primary)' : 'rgba(252, 128, 25, 0.35)',
                        }}
                      />
                      <span style={{ fontSize: 11, fontWeight: 700 }}>{d.day}</span>
                    </div>
                  );
                })}
              </div>
            </section>
            {/* Demand Insights (backend-driven preview) */}
            <section className="card" style={{ padding: 18 }}>
              <div className="section-header">
                <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Sparkles size={17} color="var(--color-primary)" /> Campus Demand Insights
                </h2>
                <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--color-text-muted)' }}>
                  AI Forecast Preview
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                <div style={{ padding: 10, borderRadius: 8, background: 'var(--color-bg-subtle)' }}>
                  <strong>Peak Hostel Surge:</strong> 9:30 PM – 11:45 PM (Aryabhatta &amp; Gargi Blocks)
                </div>
                <div style={{ padding: 10, borderRadius: 8, background: 'var(--color-bg-subtle)' }}>
                  <strong>Top Mood Demand:</strong> &ldquo;Stressed&rdquo; &amp; &ldquo;Tired&rdquo; students order Spicy &amp; Quick Bites +42% on exam weeks.
                </div>
                <div style={{ padding: 10, borderRadius: 8, background: 'var(--color-veg-bg)', color: 'var(--color-veg)', fontWeight: 700 }}>
                  Tip: Keep {popularItems[0]?.name || 'Bestsellers'} stocked above 20 portions after 8 PM.
                </div>
              </div>
            </section>
          </div>
          {/* Popular Items */}
          <section className="card" style={{ padding: 18, marginBottom: 18 }}>
            <div className="section-header">
              <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <TrendingUp size={17} color="var(--color-veg)" /> Popular Menu Items
              </h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {popularItems.map((item, idx) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'var(--color-bg-subtle)',
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 14 }}>
                      #{idx + 1} {item.name}
                    </strong>
                    <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                      {item.category} • {formatCurrency(item.price)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <RatingChip rating={item.rating || 4.4} count={item.ratingCount} compact />
                  </div>
                </div>
              ))}
            </div>
          </section>
          {/* Customer Reviews & Replies */}
          <section className="card" style={{ padding: 18 }}>
            <div className="section-header">
              <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <MessageSquare size={17} color="var(--color-primary)" /> Customer Reviews &amp; Replies ({cafeReviews.length})
              </h2>
            </div>
            {cafeReviews.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }}>
                No student reviews for this cafe yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {cafeReviews.map((rev) => (
                  <div
                    key={rev.id}
                    style={{
                      paddingBottom: 14,
                      borderBottom: '1px solid var(--color-border)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <strong style={{ fontSize: 14 }}>{rev.author}</strong>
                        <span style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginLeft: 6 }}>
                          • {rev.hostel} • {formatTimeAgo(rev.createdAt)}
                        </span>
                      </div>
                      <RatingChip rating={rev.foodRating} compact />
                    </div>
                    <p style={{ margin: '8px 0', fontSize: 13 }}>{rev.text}</p>
                    {rev.ownerReply ? (
                      <div
                        style={{
                          padding: '8px 12px',
                          borderRadius: 8,
                          background: 'var(--color-primary-light)',
                          fontSize: 12,
                        }}
                      >
                        <strong>Your Reply:</strong> {rev.ownerReply}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                        <input
                          className="form-input"
                          style={{ padding: '8px 10px', fontSize: 12 }}
                          placeholder="Write a reply to this student..."
                          value={replyDrafts[rev.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [rev.id]: e.target.value }))
                          }
                        />
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleSendReply(rev.id)}
                        >
                          <Send size={13} /> Reply
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}