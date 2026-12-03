import { Award, Bike, ClipboardList, LayoutDashboard, LogOut, Star, User, Wallet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/common/SideBar';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { formatCurrency } from '../../utils/formatters';
export default function VolunteerProfilePage() {
  const { user, logout } = useAuth();
  const { orders } = useData();
  const navigate = useNavigate();
  const volId = user?.id || 'vol-1';
  const delivered = orders.filter((o) => o.volunteer?.id === volId && o.status === 'delivered');
  const totalEarnings = delivered.reduce((s, o) => s + 25 + (o.bill?.volunteerTip || 0), 0);
  const availableRequests = orders.filter(
    (o) => ['accepted', 'preparing', 'ready'].includes(o.status) && !o.volunteer
  ).length;
  const activeCount = orders.filter(
    (o) =>
      o.volunteer?.id === volId &&
      !['delivered', 'cancelled', 'rejected'].includes(o.status)
  ).length;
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
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          <div className="card" style={{ padding: 20, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 14,
                  background: 'var(--color-primary-light)',
                  color: 'var(--color-primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Bike size={26} />
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{user?.name}</h1>
                <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                  +91 {user?.phone} • {user?.vehicle || 'Campus Cycle'}
                </div>
              </div>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 10,
                paddingTop: 14,
                borderTop: '1px solid var(--color-border)',
                textAlign: 'center',
              }}
            >
              <div>
                <div style={{ fontSize: 18, fontWeight: 900 }}>{delivered.length}</div>
                <div style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>Deliveries</div>
              </div>
              <div>
                <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--color-veg)' }}>
                  {formatCurrency(totalEarnings)}
                </div>
                <div style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>Earned</div>
              </div>
              <div>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 900,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Star size={15} fill="#FC8019" color="#FC8019" />
                  <span>{user?.rating || 4.9}</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>Rating</div>
              </div>
            </div>
          </div>
          <div
            className="card"
            style={{
              padding: 16,
              marginBottom: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Award size={20} color="var(--color-primary)" />
            <div style={{ fontSize: 13 }}>
              <strong>Campus Volunteer Perks:</strong> Earn ₹25 per campus delivery + 100% of
              student tips + bonus Hybe Points!
            </div>
          </div>
          <button
            className="btn btn-secondary btn-block"
            style={{ color: 'var(--color-error)', borderColor: '#F5C2C7' }}
            onClick={() => {
              logout();
              navigate('/auth');
            }}
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </main>
    </div>
  );
}