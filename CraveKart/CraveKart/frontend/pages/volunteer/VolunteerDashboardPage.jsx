import { useMemo, useState } from 'react';
import {
  Bike,
  Check,
  ClipboardList,
  LayoutDashboard,
  MapPin,
  Navigation,
  PackageCheck,
  Phone,
  Power,
  User,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import CampusRouteMap from '../../components/common/CampusRouteMap';
import EmptyState from '../../components/common/EmptyState';
import Sidebar from '../../components/common/SideBar';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';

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
  const [previewOrderId, setPreviewOrderId] = useState(null);

  const volId = user?.id || 'vol-1';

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
          o.volunteer?.id === volId &&
          !['delivered', 'cancelled', 'rejected'].includes(o.status)
      ),
    [orders, volId]
  );

  const mapOrder = useMemo(() => {
    if (previewOrderId) {
      const found = [...myActiveDeliveries, ...availableRequests].find(
        (o) => o.id === previewOrderId
      );
      if (found) return found;
    }
    return myActiveDeliveries[0] || availableRequests[0] || null;
  }, [previewOrderId, myActiveDeliveries, availableRequests]);

  const mapCafe = cafes.find((c) => c.id === mapOrder?.cafeId);

  const sidebarItems = [
    {
      path: '/volunteer/dashboard',
      label: 'Orders & Map',
      icon: LayoutDashboard,
      badge: availableRequests.length,
    },
    {
      path: '/volunteer/orders',
      label: 'Active Deliveries',
      icon: ClipboardList,
      badge: myActiveDeliveries.length,
    },
    { path: '/volunteer/profile', label: 'Profile', icon: User },
  ];

  const handleAcceptDelivery = async (order) => {
    try {
      await assignVolunteerToOrder(order.id);
      showToast(`Accepted Order #${order.id}! Pickup from ${order.cafeName}`, 'success');
      navigate('/volunteer/orders');
    } catch (error) {
      showToast(error.message || 'Could not accept delivery', 'error');
    }
  };

  const handleRejectDelivery = (orderId) => {
    setDismissedIds((prev) => [...prev, orderId]);
    showToast('Pickup request skipped', 'info');
  };

  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Volunteer Hub" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          {/* Compact Online / Availability Header */}
          <div
            className="card"
            style={{
              padding: 16,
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
                <Bike size={20} color="var(--color-veg)" />
                <h1 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
                  {user?.name || 'Volunteer'} — Pickup &amp; Drop Hub
                </h1>
                <span
                  className="pill"
                  style={{
                    background: volunteerOnline ? 'var(--color-veg-bg)' : 'var(--color-error-bg)',
                    color: volunteerOnline ? 'var(--color-veg)' : 'var(--color-error)',
                  }}
                >
                  {volunteerOnline ? 'Online' : 'Offline'}
                </span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 3 }}>
                View order items, pickup cafe, drop hostel &amp; live campus route map
              </div>
            </div>

            <button
              className={`btn btn-sm ${volunteerOnline ? 'btn-success' : 'btn-secondary'}`}
              onClick={async () => {
                try {
                  const wasOnline = volunteerOnline;
                  await toggleVolunteerOnline();
                  showToast(
                    `You are now ${wasOnline ? 'Offline' : 'Online'}`,
                    wasOnline ? 'info' : 'success'
                  );
                } catch (error) {
                  showToast(error.message || 'Could not update availability', 'error');
                }
              }}
            >
              <Power size={15} />
              <span>{volunteerOnline ? 'Go Offline' : 'Go Online'}</span>
            </button>
          </div>

          {/* Interactive Campus Map for Selected / Active Order */}
          {volunteerOnline && mapOrder && (
            <section className="card" style={{ padding: 16, marginBottom: 16 }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 12,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--color-primary)' }}>
                    {mapOrder.volunteer?.id === volId ? 'CURRENT ASSIGNED DELIVERY' : 'ROUTE PREVIEW'}
                  </div>
                  <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
                    Order #{mapOrder.id} • {mapOrder.cafeName} → {mapOrder.address?.hostel}
                  </h2>
                </div>
                {mapOrder.volunteer?.id === volId && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => navigate('/volunteer/orders')}
                  >
                    <Navigation size={14} /> Open Delivery Controls
                  </button>
                )}
              </div>

              <CampusRouteMap order={mapOrder} distanceLabel={mapCafe?.distance || '0.4 km'} />

              {/* Order Items + Pickup + Drop Summary */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: 10,
                  marginTop: 12,
                }}
              >
                <div style={{ padding: 12, borderRadius: 10, background: 'var(--color-bg-subtle)' }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--color-text-muted)', marginBottom: 4 }}>
                    ORDER ITEMS
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>
                    {mapOrder.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
                  </div>
                  {mapOrder.deliveryInstructions && (
                    <div style={{ fontSize: 11, color: 'var(--color-primary)', marginTop: 4, fontWeight: 700 }}>
                      Note: &ldquo;{mapOrder.deliveryInstructions}&rdquo;
                    </div>
                  )}
                </div>

                <div style={{ padding: 12, borderRadius: 10, background: 'var(--color-bg-subtle)' }}>
                  <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--color-text-muted)', marginBottom: 4 }}>
                    DROP CONTACT
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{mapOrder.studentName}</div>
                  <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                    {mapOrder.address?.hostel}, {mapOrder.address?.block} • {mapOrder.address?.room}
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ marginTop: 8 }}
                    onClick={() => showToast(`Calling ${mapOrder.studentName} (${mapOrder.studentPhone})`, 'info')}
                  >
                    <Phone size={12} /> Call Student
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Available Orders to Pick Up */}
          <div className="section-header">
            <div>
              <h2 className="section-title">
                Available Pickup Orders ({volunteerOnline ? availableRequests.length : 0})
              </h2>
              <p className="section-subtitle">
                Tap any order to preview its pickup-to-drop map or accept delivery
              </p>
            </div>
          </div>

          {!volunteerOnline ? (
            <EmptyState
              icon={Power}
              title="You are currently offline"
              description="Go online to see orders ready for pickup and their delivery routes."
              actionLabel="Go Online Now"
              onAction={toggleVolunteerOnline}
            />
          ) : availableRequests.length === 0 ? (
            <EmptyState
              icon={PackageCheck}
              title="No unassigned pickup requests right now"
              description={
                myActiveDeliveries.length > 0
                  ? 'You have an active delivery above. Open Active Deliveries to complete handover.'
                  : 'New orders accepted by cafes will appear here with pickup & drop map.'
              }
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {availableRequests.map((ord) => {
                const cafeObj = cafes.find((c) => c.id === ord.cafeId);
                const isSelected = mapOrder?.id === ord.id;
                return (
                  <div
                    key={ord.id}
                    className="card"
                    style={{
                      padding: 16,
                      borderColor: isSelected ? 'var(--color-primary)' : 'var(--color-border)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: 12,
                        marginBottom: 10,
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong style={{ fontSize: 16 }}>Order #{ord.id}</strong>
                          <span
                            className="pill"
                            style={{
                              background:
                                ord.status === 'ready' ? 'var(--color-veg-bg)' : 'var(--color-primary-light)',
                              color: ord.status === 'ready' ? 'var(--color-veg)' : 'var(--color-primary)',
                              textTransform: 'capitalize',
                            }}
                          >
                            {ord.status === 'ready' ? 'Ready for Pickup' : `Cafe ${ord.status}`}
                          </span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 4 }}>
                          <strong>Order:</strong>{' '}
                          {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setPreviewOrderId(ord.id)}
                      >
                        <MapPin size={13} /> {isSelected ? 'On Map' : 'Show on Map'}
                      </button>
                    </div>

                    <div
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        background: 'var(--color-bg-subtle)',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                        gap: 8,
                        marginBottom: 12,
                        fontSize: 13,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <MapPin size={15} color="#FC8019" />
                        <span>
                          <strong>Pick from:</strong> {ord.cafeName} ({ord.cafeLocation})
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Navigation size={15} color="#1BA672" />
                        <span>
                          <strong>Drop to:</strong> {ord.address?.hostel}, {ord.address?.block} ({ord.address?.room})
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: 10 }}>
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
                        <Check size={15} /> Accept &amp; View Route ({cafeObj?.distance || '0.4 km'})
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
