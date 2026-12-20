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
} from 'lucide-react';
import CampusRouteMap from '../../components/common/CampusRouteMap';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import Sidebar from '../../components/common/SideBar';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatOrderDate } from '../../utils/formatters';

export default function VolunteerOrdersPage() {
  const { user } = useAuth();
  const { orders, cafes, updateOrderStatus, emitDriverLocation } = useData();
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
      label: 'Orders & Map',
      icon: LayoutDashboard,
      badge: availableRequestsCount,
    },
    {
      path: '/volunteer/orders',
      label: 'Active Deliveries',
      icon: ClipboardList,
      badge: activeDeliveries.length,
    },
    { path: '/volunteer/profile', label: 'Profile', icon: User },
  ];

  const handleConfirmOtp = async (e) => {
    e.preventDefault();
    if (!otpOrder) return;
    try {
      await updateOrderStatus(otpOrder.id, 'delivered', { otp: otpInput.trim() });
      showToast(`Order #${otpOrder.id} delivered!`, 'success');
      setOtpOrder(null);
      setOtpInput('');
    } catch (error) {
      showToast(error.message || 'Incorrect OTP', 'error');
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Volunteer Hub" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <h1 style={{ margin: '0 0 12px', fontSize: 20, fontWeight: 800 }}>
            My Assigned Deliveries
          </h1>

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
              Completed Drops ({pastDeliveries.length})
            </button>
          </div>

          {tab === 'active' ? (
            activeDeliveries.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No active deliveries"
                description="Accept a pickup request from Orders & Map to see pickup, drop, and route map."
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {activeDeliveries.map((ord) => {
                  const cafeObj = cafes.find((c) => c.id === ord.cafeId);
                  return (
                    <div key={ord.id} className="card" style={{ padding: 18 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 10,
                          marginBottom: 12,
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <strong style={{ fontSize: 17 }}>Order #{ord.id}</strong>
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
                          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                            Ask student for 4-digit doorstep OTP on arrival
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
                          <Phone size={14} /> Call {ord.studentName}
                        </a>
                      </div>

                      {/* Interactive Campus Map */}
                      <div style={{ marginBottom: 14 }}>
                        <CampusRouteMap order={ord} distanceLabel={cafeObj?.distance || '0.4 km'} />
                      </div>

                      {/* What is the order + Pickup & Drop */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                          gap: 10,
                          marginBottom: 14,
                          fontSize: 13,
                        }}
                      >
                        <div style={{ padding: 12, borderRadius: 10, background: 'var(--color-bg-subtle)' }}>
                          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--color-text-muted)', marginBottom: 4 }}>
                            WHAT IS THE ORDER
                          </div>
                          <div style={{ fontWeight: 700 }}>
                            {ord.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                          </div>
                          {ord.deliveryInstructions && (
                            <div style={{ fontSize: 12, color: 'var(--color-primary)', fontWeight: 700, marginTop: 6 }}>
                              Note: &ldquo;{ord.deliveryInstructions}&rdquo;
                            </div>
                          )}
                        </div>

                        <div style={{ padding: 12, borderRadius: 10, background: 'var(--color-bg-subtle)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                            <MapPin size={14} color="#FC8019" />
                            <span>
                              <strong>Pick from:</strong> {ord.cafeName} ({ord.cafeLocation})
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Navigation size={14} color="#1BA672" />
                            <span>
                              <strong>Drop to:</strong> {ord.studentName} — {ord.address?.hostel},{' '}
                              {ord.address?.block}, {ord.address?.room}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Delivery Step Actions */}
                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        {['accepted', 'preparing', 'ready'].includes(ord.status) && (
                          ord.status === 'ready' ? (
                            <button
                              className="btn btn-primary btn-block"
                              onClick={async () => {
                                try {
                                  await updateOrderStatus(ord.id, 'picked_up');
                                  emitDriverLocation(ord.id, 25.4922, 81.8639, 45);
                                  showToast(`Picked up Order #${ord.id}`, 'success');
                                } catch (error) {
                                  showToast(error.message || 'Could not update pickup status', 'error');
                                }
                              }}
                            >
                              <PackageCheck size={16} />
                              <span>Confirm Pickup from Cafe</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled
                              className="btn btn-secondary btn-block"
                              style={{ opacity: 0.7, cursor: 'not-allowed' }}
                            >
                              <PackageCheck size={16} />
                              <span>Waiting for cafe to mark ready</span>
                            </button>
                          )
                        )}
                        {ord.status === 'picked_up' && (
                          <button
                            className="btn btn-primary btn-block"
                            onClick={async () => {
                              try {
                                await updateOrderStatus(ord.id, 'on_the_way');
                                emitDriverLocation(ord.id, 25.4945, 81.8662, 90);
                                showToast('Marked On the Way to Hostel', 'info');
                              } catch (error) {
                                showToast(error.message || 'Could not update delivery status', 'error');
                              }
                            }}
                          >
                            <Navigation size={16} /> Mark On the Way to Drop Point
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
                  );
                })}
              </div>
            )
          ) : pastDeliveries.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No completed deliveries yet"
              description="Your completed hostel drops will appear here."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {pastDeliveries.map((ord) => (
                <div key={ord.id} className="card" style={{ padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <div>
                      <strong style={{ fontSize: 14 }}>
                        Order #{ord.id} • {ord.cafeName} → {ord.address?.hostel}
                      </strong>
                      <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                        {ord.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')} •{' '}
                        {formatOrderDate(ord.updatedAt || ord.createdAt)}
                      </div>
                    </div>
                    <span className="pill" style={{ background: 'var(--color-veg-bg)', color: 'var(--color-veg)' }}>
                      Delivered
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <Modal
        isOpen={Boolean(otpOrder)}
        onClose={() => setOtpOrder(null)}
        title={`Complete Delivery • #${otpOrder?.id || ''}`}
      >
        <p style={{ margin: '0 0 12px', fontSize: 13, color: 'var(--color-text-secondary)' }}>
          Ask <strong>{otpOrder?.studentName}</strong> for the 4-digit doorstep OTP.
        </p>
        <form onSubmit={handleConfirmOtp}>
          <div className="form-group">
            <label className="form-label">4-Digit Delivery OTP</label>
            <input
              className="form-input"
              maxLength={4}
              placeholder="Enter 4-digit OTP"
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              autoFocus
            />
          </div>
          <button type="submit" className="btn btn-success btn-block">
            <KeyRound size={16} /> Confirm Handover &amp; Deliver
          </button>
        </form>
      </Modal>
    </div>
  );
}
