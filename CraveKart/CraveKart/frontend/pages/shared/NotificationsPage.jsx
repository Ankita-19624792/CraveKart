import { useState } from 'react';
import { ArrowLeft, Award, Bell, CheckCheck, ShoppingBag, Tag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import { useData } from '../../context/DataContext';
import { formatTimeAgo } from '../../utils/formatters';
export default function NotificationsPage() {
  const { notifications, markNotificationsRead } = useData();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all'); // all | order | offer | reward
  const filtered =
    filter === 'all' ? notifications : notifications.filter((n) => n.type === filter);
  const iconForType = (type) => {
    if (type === 'order') return ShoppingBag;
    if (type === 'reward') return Award;
    return Tag;
  };
  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 740 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="ck-icon-btn" onClick={() => navigate(-1)} aria-label="Back">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Notification Centre</h1>
            <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
              Live order alerts, flash resale deals &amp; Hybe rewards
            </div>
          </div>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={markNotificationsRead}>
          <CheckCheck size={14} /> Mark All Read
        </button>
      </div>
      {/* Category Filter */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        {[
          { id: 'all', label: 'All' },
          { id: 'order', label: 'Orders' },
          { id: 'offer', label: 'Offers & Resale' },
          { id: 'reward', label: 'Hybe Rewards' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            className={`ck-chip ${filter === f.id ? 'ck-chip--active' : ''}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications in this category"
          description="You're all caught up on campus orders and offers."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((n) => {
            const Icon = iconForType(n.type);
            return (
              <div
                key={n.id}
                className="card"
                style={{
                  padding: 14,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  background: n.read ? '#fff' : 'var(--color-primary-light)',
                  borderColor: n.read ? 'var(--color-border)' : 'var(--color-primary)',
                }}
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: '#fff',
                    border: '1px solid var(--color-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={18} color="var(--color-primary)" />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontSize: 14 }}>{n.title}</strong>
                    <span style={{ fontSize: 11, color: 'var(--color-text-muted)', flexShrink: 0 }}>
                      {formatTimeAgo(n.createdAt)}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 3 }}>
                    {n.body}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}