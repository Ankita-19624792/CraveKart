import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardList,
  KeyRound,
  LayoutDashboard,
  MapPin,
  Navigation,
  PackageCheck,
  Phone,
  User,
  Wallet,
} from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import Sidebar from '../../components/common/SideBar';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatOrderDate } from '../../utils/formatters';
export default function VolunteerOrdersPage() {
  const { user } = useAuth();
  const { orders, updateOrderStatus } = useData();
  const { showToast } = useToast();
  const [tab, setTab] = useState('active'); // active | history
  const [otpOrder, setOtpOrder] = useState(null);
  const [otpInput, setOtpInput] = useState('');
  const volId = user?.id || 'vol-1';
  const myOrders = useMemo(
    () => orders.filter((o) => o.volunteer?.id === volId),
    [orders, volId]
  );
  const activeDeliveries = myOrders.filter(
    (o) => !['delivered', 'cancelled', 'rejected'].includes(o.status)
  );
  const pastDeliveries = myOrders.filter((o) => o.status === 'delivered');
  const availableRequestsCount = orders.filter(
    (o) => ['accepted', 'preparing', 'ready'].includes(o.status) && !o.volunteer
  ).length;
  const sidebarItems = [
    {
      path: '/volunteer/dashboard',
      label: 'Requests',
      icon: LayoutDashboard,
      badge: availableRequestsCount,
    },
    {
      path: '/volunteer/orders',
      label: 'Deliveries',
      icon: ClipboardList,
      badge: activeDeliveries.length,
    },
    { path: '/volunteer/earnings', label: 'Earnings', icon: Wallet },
    { path: '/volunteer/profile', label: 'Profile', icon: User },
  ];
  const handleConfirmOtp = (e) => {
    e.preventDefault();
    if (!otpOrder) return;
    if (otpInput.trim() !== String(otpOrder.deliveryOtp)) {
      showToast(`Incorrect OTP. Ask student for ${otpOrder.deliveryOtp}`, 'error');
      return;
    }
    updateOrderStatus(otpOrder.id, 'delivered');
    showToast(`Order #${otpOrder.id} delivered! Earned ₹25 + Hybe Points.`, 'success');
    setOtpOrder(null);
    setOtpInput('');
  };
  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Volunteer Hub" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 920, margin: '0 auto' }}>
          <h1 style={{ margin: '0 0 12px', fontSize: 20, fontWeight: 800 }}>My Deliveries</h1>
          <div
            style={{
              display: 'flex',
              gap: 8,
              borderBottom: '1px solid var(--color-border)',
              marginBottom: 16,
            }}
          >
            <button
              onClick={() => setTab('active')}
              style={{
                padding: '10px 14px',
                fontWeight: 800,
                fontSize: 13,
                borderBottom:
                  tab === 'active'
                    ? '2.5px solid var(--color-primary)'
                    : '2.5px solid transparent',
                color: tab === 'active' ? 'var(--color-primary)' : 'var(--color-text-secondary)',
              }}
            >
              Active ({activeDeliveries.length})
            </button>
            <button
              onClick={() => setTab('history')}
              style={{
                padding: '10px 14px',
                fontWeight: 800,
                fontSize: 13,
                borderBottom:
                  tab === 'history'
                    ? '2.5px solid var(--color-primary)'
                    : '2.5px solid transparent',
                color: tab === 'history' ? 'var(--color-primary)' : 'var(--color-text-secondary)',
              }}
            >
              Completed History ({pastDeliveries.length})
            </button>
          </div>
          {tab === 'active' ? (
            activeDeliveries.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No active deliveries"
                description="Accept a delivery request from the Requests tab to start delivering."
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                {activeDeliveries.map((ord) => (
                  <div key={ord.id} className="card" style={{ padding: 18 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 12,
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: 16 }}>Order #{ord.id}</strong>
                        <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                          Status: <strong style={{ textTransform: 'capitalize' }}>{ord.status.replace('_', ' ')}</strong>
                        </div>
                      </div>
                      <a
                        href={`tel:${ord.studentPhone}`}
                        className="btn btn-secondary btn-sm"
                        onClick={(e) => {
                          e.preventDefault();
                          showToast(`Calling ${ord.studentName} (${ord.studentPhone})`, 'info');
                        }}
                      >
                        <Phone size={14} /> Call Student
                      </a>
                    </div>
                    {/* Mini Route Map */}
                    <div style={{ background: '#EEF2F6', borderRadius: 10, padding: 10, marginBottom: 12 }}>
                      <svg viewBox="0 0 600 120" style={{ width: '100%', height: 100, display: 'block' }}>
                        <rect x="0" y="0" width="600" height="120" rx="10" fill="#E9EEF5" />
                        <path
                          d="M 80 80 C 200 20, 400 100, 520 45"
                          fill="none"
                          stroke="#FC8019"
                          strokeWidth="4"
                          strokeDasharray="7 5"
                        />
                        <circle cx="80" cy="80" r="12" fill="#282C3F" />
                        <text x="80" y="84" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="bold">C</text>
                        <text x="80" y="106" textAnchor="middle" fill="#282C3F" fontSize="11" fontWeight="700">
                          {ord.cafeName.slice(0, 16)}
                        </text>
                        <circle cx="520" cy="45" r="12" fill="#1BA672" />
                        <text x="520" y="49" textAnchor="middle" fill="#fff" fontSize="10" fontWeight="bold">H</text>
                        <text x="520" y="74" textAnchor="middle" fill="#282C3F" fontSize="11" fontWeight="700">
                          {ord.address?.hostel?.slice(0, 16) || 'Hostel'}
                        </text>
                      </svg>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                        fontSize: 13,
                        marginBottom: 12,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <MapPin size={14} color="var(--color-primary)" />
                        <span>
                          <strong>Pickup:</strong> {ord.cafeName} • {ord.cafeLocation}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <MapPin size={14} color="var(--color-veg)" />
                        <span>
                          <strong>Drop:</strong> {ord.studentName} — {ord.address?.hostel},{' '}
                          {ord.address?.block}, {ord.address?.room}
                        </span>
                      </div>
                      {ord.deliveryInstructions && (
                        <div style={{ fontSize: 12, color: 'var(--color-primary)', fontWeight: 700 }}>
                          Delivery Note: &ldquo;{ord.deliveryInstructions}&rdquo;
                        </div>
                      )}
                    </div>
                    {/* Items summary */}
                    <div
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        background: 'var(--color-bg-subtle)',
                        fontSize: 12,
                        marginBottom: 14,
                      }}
                    >
                      <strong>Items:</strong>{' '}
                      {ord.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                    </div>
                    {/* Delivery Step Actions */}
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      {['accepted', 'preparing', 'ready'].includes(ord.status) && (
                        <button
                          className="btn btn-primary btn-block"
                          onClick={() => {
                            updateOrderStatus(ord.id, 'picked_up');
                            showToast(`Picked up Order #${ord.id}`, 'success');
                          }}
                        >
                          <PackageCheck size={16} />
                          <span>
                            {ord.status === 'ready'
                              ? 'Confirm Pickup from Cafe'
                              : 'Confirm Pickup (Cafe Preparing)'}
                          </span>
                        </button>
                      )}
                      {ord.status === 'picked_up' && (
                        <button
                          className="btn btn-primary btn-block"
                          onClick={() => {
                            updateOrderStatus(ord.id, 'on_the_way');
                            showToast('Marked On the Way to Hostel', 'info');
                          }}
                        >
                          <Navigation size={16} /> Mark On the Way to Hostel
                        </button>
                      )}
                      {ord.status === 'on_the_way' && (
                        <button
                          className="btn btn-success btn-block"
                          onClick={() => {
                            setOtpOrder(ord);
                            setOtpInput('');
                          }}
                        >
                          <CheckCircle2 size={16} /> Mark Delivered (Verify OTP)
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : pastDeliveries.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No completed deliveries yet"
              description="Your completed hostel deliveries will appear here."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {pastDeliveries.map((ord) => (
                <div
                  key={ord.id}
                  className="card"
                  style={{
                    padding: 14,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 14 }}>
                      Order #{ord.id} • {ord.cafeName}
                    </strong>
                    <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                      Delivered to {ord.address?.hostel} • {formatOrderDate(ord.updatedAt || ord.createdAt)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <strong style={{ color: 'var(--color-veg)', fontSize: 14 }}>
                      +{formatCurrency(25 + (ord.bill?.volunteerTip || 0))}
                    </strong>
                    <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>Earned</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      {/* Customer OTP Verification Modal */}
      <Modal
        isOpen={Boolean(otpOrder)}
        onClose={() => setOtpOrder(null)}
        title={`Confirm Delivery • #${otpOrder?.id}`}
        maxWidth={380}
      >
        <form onSubmit={handleConfirmOtp}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <KeyRound size={18} color="var(--color-primary)" />
            <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
              Ask <strong>{otpOrder?.studentName}</strong> for the 4-digit delivery OTP.
            </span>
          </div>
          <div
            style={{
              fontSize: 11,
              color: 'var(--color-primary)',
              background: 'var(--color-primary-light)',
              padding: '6px 10px',
              borderRadius: 6,
              marginBottom: 12,
              fontWeight: 700,
            }}
          >
            Demo hint: Student OTP is {otpOrder?.deliveryOtp}
          </div>
          <div className="form-group">
            <input
              type="text"
              maxLength={4}
              className="form-input"
              placeholder="Enter 4-digit OTP"
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              autoFocus
              required
            />
          </div>
          <button type="submit" className="btn btn-success btn-block">
            Verify OTP & Complete Delivery
          </button>
        </form>
      </Modal>
    </div>
  );
}