import { useMemo } from 'react';
import { Bike, MapPin, Phone, Power, Star } from 'lucide-react';
import Sidebar from '../../components/common/SideBar';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { getAdminSidebarItems, isLiveOrder } from './adminMetrics';

export default function AdminVolunteersPage() {
  const { orders, volunteers, toggleVolunteerStatusById } = useData();
  const { showToast } = useToast();

  const liveOrders = useMemo(() => orders.filter(isLiveOrder), [orders]);
  const activeVolunteers = useMemo(() => volunteers.filter((v) => v.isOnline), [volunteers]);

  const sidebarItems = getAdminSidebarItems({
    liveOrdersCount: liveOrders.length,
    activeVolunteersCount: activeVolunteers.length,
  });

  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Admin Command" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 1040, margin: '0 auto' }}>
          <div style={{ marginBottom: 16 }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
              Active Volunteers ({activeVolunteers.length} Online / {volunteers.length} Total)
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--color-text-secondary)' }}>
              Live status, assigned deliveries, and campus rider availability
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: 14,
            }}
          >
            {volunteers.map((vol) => {
              const currentOrder = liveOrders.find((o) => o.volunteer?.id === vol.id);
              const deliveredByVol = orders.filter(
                (o) => o.volunteer?.id === vol.id && o.status === 'delivered'
              ).length;

              return (
                <div key={vol.id} className="card" style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 12,
                          background: vol.isOnline ? 'var(--color-veg-bg)' : 'var(--color-bg-subtle)',
                          color: vol.isOnline ? 'var(--color-veg)' : 'var(--color-text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Bike size={20} />
                      </div>
                      <div>
                        <strong style={{ fontSize: 15 }}>{vol.name}</strong>
                        <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                          {vol.vehicle} • {vol.hostel}
                        </div>
                      </div>
                    </div>

                    <span
                      className="pill"
                      style={{
                        background: !vol.isOnline
                          ? 'var(--color-error-bg)'
                          : currentOrder
                            ? 'var(--color-primary-light)'
                            : 'var(--color-veg-bg)',
                        color: !vol.isOnline
                          ? 'var(--color-error)'
                          : currentOrder
                            ? 'var(--color-primary)'
                            : 'var(--color-veg)',
                      }}
                    >
                      {!vol.isOnline ? 'Offline' : currentOrder ? 'On Delivery' : 'Online'}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, 1fr)',
                      gap: 8,
                      marginTop: 14,
                      padding: 10,
                      borderRadius: 10,
                      background: 'var(--color-bg-subtle)',
                      textAlign: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 900 }}>{vol.deliveriesToday}</div>
                      <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>Today</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 900 }}>
                        {Math.max(vol.totalDeliveries, deliveredByVol)}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>Total Trips</div>
                    </div>
                    <div>
                      <div
                        style={{
                          fontSize: 15,
                          fontWeight: 900,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                        }}
                      >
                        <Star size={13} fill="#FC8019" color="#FC8019" />
                        <span>{vol.rating}</span>
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--color-text-muted)' }}>Rating</div>
                    </div>
                  </div>

                  {currentOrder ? (
                    <div
                      style={{
                        marginTop: 12,
                        padding: 10,
                        borderRadius: 8,
                        background: 'var(--color-primary-light)',
                        fontSize: 12,
                      }}
                    >
                      <div style={{ fontWeight: 800, color: 'var(--color-primary)' }}>
                        Current Order: #{currentOrder.id} ({currentOrder.status.replace('_', ' ')})
                      </div>
                      <div style={{ marginTop: 3, color: 'var(--color-text-primary)' }}>
                        <MapPin size={12} style={{ display: 'inline', verticalAlign: 'middle' }} />{' '}
                        {currentOrder.cafeName} → {currentOrder.address?.hostel} ({currentOrder.address?.room})
                      </div>
                    </div>
                  ) : (
                    <div
                      style={{
                        marginTop: 12,
                        padding: 10,
                        borderRadius: 8,
                        background: 'var(--color-bg-subtle)',
                        fontSize: 12,
                        color: 'var(--color-text-secondary)',
                      }}
                    >
                      {vol.isOnline
                        ? 'Standby near campus food court — ready for next pickup.'
                        : 'Volunteer is currently offline.'}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => showToast(`Calling ${vol.name} (+91 ${vol.phone})`, 'info')}
                    >
                      <Phone size={13} /> Call
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${vol.isOnline ? 'btn-secondary' : 'btn-success'}`}
                      style={{ flex: 1 }}
                      onClick={async () => {
                        try {
                          const wasOnline = vol.isOnline;
                          await toggleVolunteerStatusById(vol.id);
                          showToast(
                            `${vol.name} marked ${wasOnline ? 'Offline' : 'Online'}`,
                            'info'
                          );
                        } catch (error) {
                          showToast(error.message || 'Could not update volunteer status', 'error');
                        }
                      }}
                    >
                      <Power size={13} /> {vol.isOnline ? 'Set Offline' : 'Set Online'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
