import { useMemo, useState } from 'react';
import {
  Bike,
  Check,
  ClipboardList,
  IndianRupee,
  LayoutDashboard,
  MapPin,
  Navigation,
  Power,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import Sidebar from '../../components/common/SideBar';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';
export default function VolunteerDashboardPage() {
  const { user } = useAuth();
  const {
    orders,
    cafes,
    volunteerOnline,
    toggleVolunteerOnline,
    assignVolunteerToOrder,
  } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [dismissedIds, setDismissedIds] = useState([]);
  const availableRequests = useMemo(
    () =>
      orders.filter(
        (o) =>
          ['accepted', 'preparing', 'ready'].includes(o.status) &&
          !o.volunteer &&
          !dismissedIds.includes(o.id)
      ),
    [orders, dismissedIds]
  );
  const myActiveDeliveries = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.volunteer?.id === (user?.id || 'vol-1') &&
          !['delivered', 'cancelled', 'rejected'].includes(o.status)
      ),
    [orders, user?.id]
  );
  const completedCount = useMemo(
    () =>
      orders.filter(
        (o) => o.volunteer?.id === (user?.id || 'vol-1') && o.status === 'delivered'
      ).length,
    [orders, user?.id]
  );
  const sidebarItems = [
    {
      path: '/volunteer/dashboard',
      label: 'Requests',
      icon: LayoutDashboard,
      badge: availableRequests.length,
    },
    {
      path: '/volunteer/orders',
      label: 'Deliveries',
      icon: ClipboardList,
      badge: myActiveDeliveries.length,
    },
    { path: '/volunteer/earnings', label: 'Earnings', icon: Wallet },
    { path: '/volunteer/profile', label: 'Profile', icon: User },
  ];
  const handleAcceptDelivery = (order) => {
    assignVolunteerToOrder(order.id, user);
    showToast(`Accepted delivery for Order #${order.id}!`, 'success');
    navigate('/volunteer/orders');
  };
  const handleRejectDelivery = (orderId) => {
    setDismissedIds((prev) => [...prev, orderId]);
    showToast('Delivery request skipped', 'info');
  };
  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Volunteer Hub" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 920, margin: '0 auto' }}>
          {/* Status Header */}
          <div
            className="card"
            style={{
              padding: 18,
              marginBottom: 16,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bike size={20} color="var(--color-primary)" />
                <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
                  Hey, {user?.name || 'Volunteer'}
                </h1>
                <span
                  className="pill"
                  style={{
                    background: volunteerOnline ? 'var(--color-veg-bg)' : 'var(--color-error-bg)',
                    color: volunteerOnline ? 'var(--color-veg)' : 'var(--color-error)',
                  }}
                >
                  {volunteerOnline ? 'Online for Deliveries' : 'Offline'}
                </span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 4 }}>
                {user?.vehicle || 'Campus Cycle'} • {completedCount} total deliveries completed
              </div>
            </div>
            <button
              className={`btn btn-sm ${volunteerOnline ? 'btn-success' : 'btn-secondary'}`}
              onClick={() => {
                toggleVolunteerOnline();
                showToast(
                  `You are now ${volunteerOnline ? 'Offline' : 'Online'}`,
                  volunteerOnline ? 'info' : 'success'
                );
              }}
            >
              <Power size={15} />
              <span>{volunteerOnline ? 'Go Offline' : 'Go Online'}</span>
            </button>
          </div>
          {/* Active delivery quick banner */}
          {myActiveDeliveries.length > 0 && (
            <div
              className="card"
              style={{
                padding: 16,
                marginBottom: 16,
                background: 'var(--color-primary-light)',
                borderColor: 'var(--color-primary)',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <strong style={{ fontSize: 15, color: 'var(--color-primary)' }}>
                  {myActiveDeliveries.length} Active Delivery in Progress
                </strong>
                <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                  Pickup from {myActiveDeliveries[0].cafeName} → Drop at{' '}
                  {myActiveDeliveries[0].address?.hostel}
                </div>
              </div>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => navigate('/volunteer/orders')}
              >
                <Navigation size={14} /> Open Active Delivery
              </button>
            </div>
          )}
          {/* New Delivery Requests */}
          <div className="section-header">
            <div>
              <h2 className="section-title">
                New Delivery Requests ({volunteerOnline ? availableRequests.length : 0})
              </h2>
              <p className="section-subtitle">
                Accepted cafe orders waiting for a student volunteer pickup
              </p>
            </div>
          </div>
          {!volunteerOnline ? (
            <EmptyState
              icon={Power}
              title="You are currently offline"
              description="Toggle your availability online to receive nearby campus delivery requests."
              actionLabel="Go Online Now"
              onAction={toggleVolunteerOnline}
            />
          ) : availableRequests.length === 0 ? (
            <EmptyState
              icon={Bike}
              title="No new delivery requests right now"
              description="When a cafe accepts a student order, it appears here for pickup."
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {availableRequests.map((ord) => {
                const cafeObj = cafes.find((c) => c.id === ord.cafeId);
                const payout = 25 + (ord.bill?.volunteerTip || 0);
                return (
                  <div key={ord.id} className="card" style={{ padding: 16 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 12,
                        marginBottom: 12,
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong style={{ fontSize: 16 }}>Order #{ord.id}</strong>
                          <span
                            className="pill"
                            style={{
                              background:
                                ord.status === 'ready'
                                  ? 'var(--color-veg-bg)'
                                  : 'var(--color-primary-light)',
                              color:
                                ord.status === 'ready'
                                  ? 'var(--color-veg)'
                                  : 'var(--color-primary)',
                              textTransform: 'capitalize',
                            }}
                          >
                            {ord.status === 'ready' ? 'Ready for Pickup' : `Cafe ${ord.status}`}
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 4 }}>
                          {ord.items.reduce((s, i) => s + i.quantity, 0)} item(s) • Distance:{' '}
                          {cafeObj?.distance || '0.4 km'}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 2,
                            fontWeight: 900,
                            fontSize: 16,
                            color: 'var(--color-veg)',
                          }}
                        >
                          <IndianRupee size={15} />
                          <span>{formatCurrency(payout).replace('₹', '')}</span>
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                          Est. Earnings
                        </div>
                      </div>
                    </div>
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        background: 'var(--color-bg-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        marginBottom: 14,
                        fontSize: 13,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <MapPin size={15} color="var(--color-text-primary)" />
                        <span>
                          <strong>Pickup:</strong> {ord.cafeName} ({ord.cafeLocation})
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <MapPin size={15} color="var(--color-veg)" />
                        <span>
                          <strong>Drop:</strong> {ord.address?.hostel}, {ord.address?.block} ({ord.address?.room})
                        </span>
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <button
                        className="btn btn-secondary"
                        onClick={() => handleRejectDelivery(ord.id)}
                      >
                        <X size={15} /> Skip
                      </button>
                      <button
                        className="btn btn-primary"
                        onClick={() => handleAcceptDelivery(ord)}
                      >
                        <Check size={15} /> Accept Delivery
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}