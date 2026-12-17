import { useMemo, useState } from 'react';
import {
  Award,
  Bike,
  ClipboardList,
  IndianRupee,
  LayoutDashboard,
  Star,
  User,
  Wallet,
} from 'lucide-react';
import Sidebar from '../../components/common/SideBar';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { formatCurrency, formatOrderDate } from '../../utils/formatters';
const WEEKLY_PAYOUTS = [
  { day: 'Mon', amount: 125 },
  { day: 'Tue', amount: 175 },
  { day: 'Wed', amount: 150 },
  { day: 'Thu', amount: 210 },
  { day: 'Fri', amount: 275 },
  { day: 'Sat', amount: 340 },
  { day: 'Sun', amount: 260 },
];
export default function VolunteerEarningsPage() {
  const { user } = useAuth();
  const { orders } = useData();
  const [period, setPeriod] = useState('weekly'); // daily | weekly
  const volId = user?.id || 'vol-1';
  const delivered = useMemo(
    () => orders.filter((o) => o.volunteer?.id === volId && o.status === 'delivered'),
    [orders, volId]
  );
  const availableRequests = orders.filter(
    (o) => ['accepted', 'preparing', 'ready'].includes(o.status) && !o.volunteer
  ).length;
  const activeCount = orders.filter(
    (o) =>
      o.volunteer?.id === volId &&
      !['delivered', 'cancelled', 'rejected'].includes(o.status)
  ).length;
  const sessionEarnings = delivered.reduce(
    (sum, o) => sum + 25 + (o.bill?.volunteerTip || 0),
    0
  );
  const volunteerHybeEarned = delivered.length * 15;
  const maxWeekly = Math.max(...WEEKLY_PAYOUTS.map((d) => d.amount));
  const sidebarItems = [
    { path: '/volunteer/dashboard', label: 'Requests', icon: LayoutDashboard, badge: availableRequests },
    { path: '/volunteer/orders', label: 'Deliveries', icon: ClipboardList, badge: activeCount },
    { path: '/volunteer/earnings', label: 'Earnings', icon: Wallet },
    { path: '/volunteer/profile', label: 'Profile', icon: User },
  ];
  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Volunteer Hub" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 920, margin: '0 auto' }}>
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
                Earnings &amp; Performance Dashboard
              </h1>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                Track your daily/weekly campus delivery payouts, Hybe Points, and ratings
              </p>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {['daily', 'weekly'].map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`ck-chip ${period === p ? 'ck-chip--active' : ''}`}
                  onClick={() => setPeriod(p)}
                  style={{ textTransform: 'capitalize' }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          {/* KPI Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 12,
              marginBottom: 18,
            }}
          >
            <div className="card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                  Total Deliveries
                </span>
                <Bike size={18} color="var(--color-primary)" />
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, marginTop: 6 }}>{delivered.length}</div>
            </div>
            <div className="card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                  {period === 'daily' ? "Today's Payout" : 'Weekly + Session'}
                </span>
                <IndianRupee size={18} color="var(--color-veg)" />
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--color-veg)', marginTop: 6 }}>
                {formatCurrency(
                  period === 'daily'
                    ? sessionEarnings
                    : sessionEarnings + WEEKLY_PAYOUTS.reduce((s, d) => s + d.amount, 0)
                )}
              </div>
            </div>
            <div className="card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                  Hybe Points Earned
                </span>
                <Award size={18} color="var(--color-primary)" />
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--color-primary)', marginTop: 6 }}>
                +{volunteerHybeEarned} pts
              </div>
            </div>
            <div className="card" style={{ padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                  Performance Rating
                </span>
                <Star size={18} fill="#FC8019" color="#FC8019" />
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, marginTop: 6 }}>
                {user?.rating || 4.9} / 5
              </div>
            </div>
          </div>
          {/* Earnings Chart */}
          <section className="card" style={{ padding: 18, marginBottom: 18 }}>
            <div className="section-header">
              <h2 className="section-title">
                {period === 'daily' ? 'Today Breakdown' : 'Weekly Delivery Earnings'}
              </h2>
              <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                ₹25 base + 100% student tips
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
              {WEEKLY_PAYOUTS.map((d) => {
                const val = period === 'daily' ? (d.day === 'Sun' ? sessionEarnings : 0) : d.amount;
                const pct = Math.round((val / Math.max(1, maxWeekly)) * 100);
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
                      ₹{val}
                    </span>
                    <div
                      style={{
                        width: '100%',
                        maxWidth: 34,
                        height: `${Math.max(8, pct * 0.72)}%`,
                        borderRadius: '6px 6px 2px 2px',
                        background: d.day === 'Sat' ? 'var(--color-veg)' : 'rgba(27, 166, 114, 0.35)',
                      }}
                    />
                    <span style={{ fontSize: 11, fontWeight: 700 }}>{d.day}</span>
                  </div>
                );
              })}
            </div>
          </section>
          {/* Recent Delivery Payouts */}
          <section className="card" style={{ padding: 18 }}>
            <h2 className="section-title" style={{ marginBottom: 12 }}>
              Recent Delivery Payouts ({delivered.length})
            </h2>
            {delivered.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }}>
                Complete a delivery to see your per-order base fee and tip breakdown here.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {delivered.map((ord) => {
                  const tip = ord.bill?.volunteerTip || 0;
                  return (
                    <div
                      key={ord.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: 'var(--color-bg-subtle)',
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: 14 }}>
                          Order #{ord.id} • {ord.cafeName}
                        </strong>
                        <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                          {ord.address?.hostel} • {formatOrderDate(ord.updatedAt || ord.createdAt)}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <strong style={{ color: 'var(--color-veg)', fontSize: 14 }}>
                          +{formatCurrency(25 + tip)}
                        </strong>
                        <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                          ₹25 base {tip > 0 ? `+ ₹${tip} tip` : ''}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}