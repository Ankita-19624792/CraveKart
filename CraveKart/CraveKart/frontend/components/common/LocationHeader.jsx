import { useState } from 'react';
import {
  Award,
  Bell,
  ChevronDown,
  ClipboardList,
  Home,
  MapPin,
  Search,
  ShoppingBag,
  Tag,
  User,
  Users,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { useLocationContext } from '../../context/LocationContext';
import { useToast } from '../../context/ToastContext';
import { getRoleHomePath } from '../../routes/ProtectedRoute';
import AddressPickerSheet from './AddressPickerSheet';
import './Common.css';
export default function LocationHeader() {
  const { user, quickSwitchRole } = useAuth();
  const { selectedAddress, setIsPickerOpen } = useLocationContext();
  const { notifications, markNotificationsRead } = useData();
  const { totalItems } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifOpen, setNotifOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const handleOpenNotifs = () => {
    setNotifOpen((prev) => !prev);
    if (unreadCount > 0) markNotificationsRead();
  };
  const handleRoleSwitch = async (role) => {
    try {
      await quickSwitchRole(role);
      const labelMap = {
        admin: 'Admin',
        cafe: 'Cafe Owner',
        volunteer: 'Volunteer',
        student: 'Student',
      };
      showToast(`Switched to ${labelMap[role] || 'Student'} view`, 'info');
      navigate(getRoleHomePath(role));
    } catch (err) {
      showToast(err.message || 'Could not switch role', 'error');
    }
  };
  return (
    <>
      <header className="ck-sticky-header">
        <div className="ck-header-inner">
          {/* Left: Brand (on web) or Location Picker */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
            <button
              onClick={() => navigate(getRoleHomePath(user?.role))}
              className="ck-brand hide-mobile"
            >
              <span className="ck-brand-badge">C</span>
              <span>CraveKart</span>
            </button>
            {(!user || user.role === 'student') && (
              <button
                className="ck-location-btn"
                onClick={() => setIsPickerOpen(true)}
                aria-label="Change delivery address"
              >
                <MapPin size={20} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                <div style={{ minWidth: 0 }}>
                  <div className="ck-location-label">
                    <span>{selectedAddress?.label || 'Hostel'}</span>
                    <ChevronDown size={16} color="var(--color-primary)" />
                  </div>
                  <div className="ck-location-sub">
                    {selectedAddress
                      ? `${selectedAddress.hostel}, ${selectedAddress.block} • ${selectedAddress.room}`
                      : 'Select campus hostel'}
                  </div>
                </div>
              </button>
            )}
            {user?.role === 'cafe' && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontWeight: 800, fontSize: 14 }}>{user.cafeName}</span>
                <span style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>
                  Partner Console • FSSAI {user.fssai}
                </span>
              </div>
            )}
            {user?.role === 'volunteer' && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontWeight: 800, fontSize: 14 }}>Volunteer Partner</span>
                <span style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>
                  {user.name} • {user.vehicle}
                </span>
              </div>
            )}
            {user?.role === 'admin' && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontWeight: 800, fontSize: 14 }}>Campus Admin Console</span>
                <span style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>
                  {user.name} • {user.college || 'Campus Operations'}
                </span>
              </div>
            )}
          </div>
          {/* Center/Right Desktop Nav for Student */}
          {(!user || user.role === 'student') && (
            <nav className="ck-nav-links hide-mobile" aria-label="Primary navigation">
              <button
                className={`ck-nav-link ${location.pathname === '/student/home' ? 'ck-nav-link--active' : ''}`}
                onClick={() => navigate('/student/home')}
              >
                <Home size={16} />
                <span>Home</span>
              </button>
              <button
                className={`ck-nav-link ${location.pathname === '/student/search' ? 'ck-nav-link--active' : ''}`}
                onClick={() => navigate('/student/search')}
              >
                <Search size={16} />
                <span>Search</span>
              </button>
              <button
                className={`ck-nav-link ${location.pathname === '/student/rewards' ? 'ck-nav-link--active' : ''}`}
                onClick={() => navigate('/student/rewards')}
              >
                <Award size={16} />
                <span>Hybe</span>
              </button>
              <button
                className={`ck-nav-link ${location.pathname === '/student/community' ? 'ck-nav-link--active' : ''}`}
                onClick={() => navigate('/student/community')}
              >
                <Users size={16} />
                <span>Community</span>
              </button>
              <button
                className={`ck-nav-link ${location.pathname === '/student/offers' ? 'ck-nav-link--active' : ''}`}
                onClick={() => navigate('/student/offers')}
              >
                <Tag size={16} />
                <span>Offers</span>
              </button>
              <button
                className={`ck-nav-link ${location.pathname === '/student/orders' ? 'ck-nav-link--active' : ''}`}
                onClick={() => navigate('/student/orders')}
              >
                <ClipboardList size={16} />
                <span>Orders</span>
              </button>
              <button
                className={`ck-nav-link ${location.pathname === '/student/cart' ? 'ck-nav-link--active' : ''}`}
                onClick={() => navigate('/student/cart')}
              >
                <ShoppingBag size={16} />
                <span>Cart {totalItems > 0 ? `(${totalItems})` : ''}</span>
              </button>
            </nav>
          )}
          {/* Right Actions: Role Switcher (dev only), Bell, Profile */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
            {import.meta.env.DEV && user && (
              <select
                aria-label="Demo role switcher"
                value={user.role}
                onChange={(e) => handleRoleSwitch(e.target.value)}
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '6px 8px',
                  borderRadius: 'var(--radius-full)',
                  border: '1px solid var(--color-border-strong)',
                  background: 'var(--color-primary-light)',
                  color: 'var(--color-primary)',
                  cursor: 'pointer',
                }}
                title="Switch role via backend demo login"
              >
                <option value="student">Student</option>
                <option value="admin">Admin</option>
                <option value="volunteer">Volunteer</option>
                <option value="cafe">Cafe</option>
              </select>
            )}
            <button
              className="ck-icon-btn"
              onClick={handleOpenNotifs}
              aria-label="Notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 && <span className="ck-badge-dot">{unreadCount}</span>}
            </button>
            <button
              className="ck-icon-btn"
              onClick={() =>
                navigate(
                  user?.role === 'admin'
                    ? '/admin/dashboard'
                    : user?.role === 'cafe'
                      ? '/cafe/profile'
                      : user?.role === 'volunteer'
                        ? '/volunteer/profile'
                        : '/student/profile'
                )
              }
              aria-label="Account profile"
            >
              <User size={18} />
            </button>
            {notifOpen && (
              <div
                className="card animate-pop"
                style={{
                  position: 'absolute',
                  top: 48,
                  right: 0,
                  width: 310,
                  maxHeight: 360,
                  overflowY: 'auto',
                  boxShadow: 'var(--shadow-floating)',
                  zIndex: 60,
                  padding: 12,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 10,
                  }}
                >
                  <strong style={{ fontSize: 14 }}>Notifications</strong>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/notifications');
                      }}
                      style={{ fontSize: 12, color: 'var(--color-primary)', fontWeight: 700 }}
                    >
                      View All
                    </button>
                    <button
                      onClick={() => setNotifOpen(false)}
                      style={{ fontSize: 12, color: 'var(--color-text-secondary)', fontWeight: 700 }}
                    >
                      Close
                    </button>
                  </div>
                </div>
                {notifications.length === 0 ? (
                  <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', margin: 0 }}>
                    No notifications yet.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {notifications.slice(0, 8).map((n) => (
                      <div
                        key={n.id}
                        style={{
                          padding: 10,
                          borderRadius: 8,
                          background: 'var(--color-bg-subtle)',
                          border: '1px solid var(--color-border)',
                        }}
                      >
                        <div style={{ fontWeight: 700, fontSize: 12 }}>{n.title}</div>
                        <div style={{ fontSize: 11, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                          {n.body}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>
      <AddressPickerSheet />
    </>
  );
}