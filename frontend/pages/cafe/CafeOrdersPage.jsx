import { useMemo, useState } from 'react';
import {
  Check,
  ChefHat,
  ClipboardList,
  Clock,
  LayoutDashboard,
  PackageCheck,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import Sidebar from '../../components/common/Sidebar';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatOrderDate } from '../../utils/formatters';
const REJECT_REASONS = [
  'Item out of stock',
  'Kitchen closing soon',
  'Too many active orders',
  'Ingredient unavailable',
];
export default function CafeOrdersPage() {
  const { user } = useAuth();
  const { cafes, orders, updateOrderStatus } = useData();
  const { showToast } = useToast();
  const [selectedCafeId, setSelectedCafeId] = useState(user?.cafeId || 'cafe-1');
  const cafe = cafes.find((c) => c.id === selectedCafeId) || cafes[0];
  const [tab, setTab] = useState('incoming'); // incoming | active | history
  const [rejectOrder, setRejectOrder] = useState(null);
  const [rejectReason, setRejectReason] = useState(REJECT_REASONS[0]);
  const cafeOrders = useMemo(
    () => orders.filter((o) => o.cafeId === cafe?.id),
    [orders, cafe?.id]
  );
  const incoming = cafeOrders.filter((o) => o.status === 'placed');
  const active = cafeOrders.filter((o) =>
    ['accepted', 'preparing', 'ready'].includes(o.status)
  );
  const history = cafeOrders.filter((o) =>
    ['picked_up', 'on_the_way', 'delivered', 'cancelled', 'rejected'].includes(o.status)
  );
  const sidebarItems = [
    { path: '/cafe/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/cafe/orders', label: 'Orders', icon: ClipboardList, badge: incoming.length },
    { path: '/cafe/menu', label: 'Menu', icon: UtensilsCrossed },
    { path: '/cafe/profile', label: 'Profile', icon: User },
  ];
  const list = tab === 'incoming' ? incoming : tab === 'active' ? active : history;
  const handleConfirmReject = () => {
    if (!rejectOrder) return;
    updateOrderStatus(rejectOrder.id, 'rejected', { rejectReason });
    showToast(`Order #${rejectOrder.id} rejected`, 'info');
    setRejectOrder(null);
  };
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
                Order Management • {cafe?.name}
              </h1>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                Accept incoming orders, update prep time, and mark ready for volunteer pickup
              </p>
            </div>
            <select
              aria-label="Select cafe"
              className="form-select"
              style={{ width: 'auto', padding: '8px 12px', fontSize: 12, fontWeight: 700 }}
              value={cafe?.id || ''}
              onChange={(e) => setSelectedCafeId(e.target.value)}
            >
              {cafes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          {/* Tabs */}
          <div
            style={{
              display: 'flex',
              gap: 8,
              borderBottom: '1px solid var(--color-border)',
              marginBottom: 16,
            }}
          >
            {[
              { id: 'incoming', label: `Incoming (${incoming.length})` },
              { id: 'active', label: `Kitchen Active (${active.length})` },
              { id: 'history', label: `Completed / Past (${history.length})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={{
                  padding: '10px 14px',
                  fontWeight: 800,
                  fontSize: 13,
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
          {list.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={`No ${tab} orders`}
              description="Orders for this cafe will appear here as students place them."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {list.map((ord) => (
                <div key={ord.id} className="card" style={{ padding: 16 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 10,
                      marginBottom: 10,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 16 }}>Order #{ord.id}</strong>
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
                      <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 3 }}>
                        {ord.studentName} (+91 {ord.studentPhone}) • {ord.address?.hostel}, {ord.address?.room} •{' '}
                        {formatOrderDate(ord.createdAt)}
                      </div>
                    </div>
                    <strong style={{ fontSize: 16 }}>
                      {formatCurrency(ord.bill?.itemTotal || ord.bill?.grandTotal)}
                    </strong>
                  </div>
                  {/* Items */}
                  <div
                    style={{
                      padding: '10px 12px',
                      background: 'var(--color-bg-subtle)',
                      borderRadius: 8,
                      marginBottom: 12,
                      fontSize: 13,
                    }}
                  >
                    {ord.items.map((it) => (
                      <div key={it.lineId} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span>
                          <strong>{it.quantity}×</strong> {it.name}
                          {it.variantName ? ` (${it.variantName})` : ''}
                          {it.addonNames?.length ? ` + ${it.addonNames.join(', ')}` : ''}
                        </span>
                        <span>{formatCurrency(it.unitPrice * it.quantity)}</span>
                      </div>
                    ))}
                    {ord.cookingInstructions && (
                      <div style={{ marginTop: 6, fontSize: 12, color: 'var(--color-primary)', fontWeight: 700 }}>
                        Note: &ldquo;{ord.cookingInstructions}&rdquo;
                      </div>
                    )}
                  </div>
                  {/* Actions */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--color-text-secondary)' }}>
                      <Clock size={14} />
                      <span>Prep time: {ord.prepMinutes} mins</span>
                      {['placed', 'accepted', 'preparing'].includes(ord.status) && (
                        <>
                          <button
                            className="ck-chip"
                            style={{ padding: '2px 8px', fontSize: 11 }}
                            onClick={() =>
                              updateOrderStatus(ord.id, ord.status, {
                                prepMinutes: Math.max(5, (ord.prepMinutes || 15) - 5),
                              })
                            }
                          >
                            -5m
                          </button>
                          <button
                            className="ck-chip"
                            style={{ padding: '2px 8px', fontSize: 11 }}
                            onClick={() =>
                              updateOrderStatus(ord.id, ord.status, {
                                prepMinutes: (ord.prepMinutes || 15) + 5,
                              })
                            }
                          >
                            +5m
                          </button>
                        </>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {ord.status === 'placed' && (
                        <>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ color: 'var(--color-error)', borderColor: '#F5C2C7' }}
                            onClick={() => setRejectOrder(ord)}
                          >
                            <X size={14} /> Reject
                          </button>
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => {
                              updateOrderStatus(ord.id, 'accepted');
                              showToast(`Accepted #${ord.id}`, 'success');
                            }}
                          >
                            <Check size={14} /> Accept Order
                          </button>
                        </>
                      )}
                      {ord.status === 'accepted' && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            updateOrderStatus(ord.id, 'preparing');
                            showToast(`#${ord.id} marked Preparing`, 'info');
                          }}
                        >
                          <ChefHat size={14} /> Start Preparing
                        </button>
                      )}
                      {(ord.status === 'accepted' || ord.status === 'preparing') && (
                        <button
                          className="btn btn-success btn-sm"
                          onClick={() => {
                            updateOrderStatus(ord.id, 'ready');
                            showToast(`#${ord.id} is Ready for Pickup!`, 'success');
                          }}
                        >
                          <PackageCheck size={14} /> Ready for Pickup
                        </button>
                      )}
                      {ord.status === 'ready' && (
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-veg)' }}>
                          {ord.volunteer
                            ? `Waiting for ${ord.volunteer.name} to pick up`
                            : 'Waiting for volunteer pickup'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
     <Modal
        isOpen={Boolean(rejectOrder)}
        onClose={() => setRejectOrder(null)}
        title={`Reject Order #${rejectOrder?.id}`}
        maxWidth={400}
      >
        <div className="form-group">
          <label className="form-label">Select Rejection Reason</label>
          <select
            className="form-select"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          >
            {REJECT_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <button className="btn btn-danger btn-block" onClick={handleConfirmReject}>
          Confirm Reject Order
        </button>
      </Modal>
    </div>
  );
}