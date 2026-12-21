import { useState } from 'react';
import {
  Award,
  Bell,
  ChevronRight,
  CreditCard,
  Edit3,
  Heart,
  HelpCircle,
  LogOut,
  MapPin,
  ShoppingBag,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Modal from '../../components/common/Modal';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useLocationContext } from '../../context/LocationContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../services/api';
export default function ProfilePage() {
  const { user, token: useAuthToken, updateProfile, logout } = useAuth();
  const { addresses, setIsPickerOpen } = useLocationContext();
  const { cafes, hybePoints, orders } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    college: user?.college || '',
    hostel: user?.hostel || '',
  });
  const favCafes = cafes.filter((c) => user?.favourites?.includes(c.id));
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const result = await apiRequest('/api/users/profile', { method: 'PATCH', token: useAuthToken, body: { name: form.name, phone: form.phone, college: form.college, hostel: form.hostel } });
      updateProfile(result.user);
      setEditOpen(false);
      showToast('Profile updated successfully', 'success');
    } catch (error) {
      showToast(error.message || 'Could not update profile', 'error');
    }
  };
  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 760 }}>
      {/* Header Card */}
      <div className="card" style={{ padding: 20, marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{user?.name}</h1>
            <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 4 }}>
              +91 {user?.phone} • {user?.email}
            </div>
            <div style={{ fontSize: 12, color: 'var(--color-primary)', fontWeight: 700, marginTop: 6 }}>
              {user?.college} • {user?.hostel}
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => setEditOpen(true)}>
            <Edit3 size={14} /> Edit
          </button>
        </div>
        {/* Quick stats */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 10,
            marginTop: 16,
            paddingTop: 14,
            borderTop: '1px solid var(--color-border)',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 800, fontSize: 18 }}>
              {orders.filter((o) => o.status !== 'payment_pending').length}
            </div>
            <div style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>Orders</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 800, fontSize: 18, color: 'var(--color-primary)' }}>
              {hybePoints}
            </div>
            <div style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>Hybe Points</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 800, fontSize: 18 }}>{addresses.length}</div>
            <div style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>Addresses</div>
          </div>
        </div>
      </div>
      {/* Menu rows */}
      <div className="card" style={{ overflow: 'hidden', marginBottom: 16 }}>
        <ProfileRow
          icon={MapPin}
          title="Manage Addresses"
          subtitle={`${addresses.length} saved campus locations`}
          onClick={() => setIsPickerOpen(true)}
        />
        <ProfileRow
          icon={ShoppingBag}
          title="My Orders & Reorder"
          subtitle="Track active orders or reorder past meals"
          onClick={() => navigate('/student/orders')}
        />
        <ProfileRow
          icon={Award}
          title="Hybe Points & Coupon Wallet"
          subtitle={`${hybePoints} points available to redeem`}
          onClick={() => navigate('/student/rewards')}
        />
        <ProfileRow
          icon={HelpCircle}
          title="Help & Support"
          subtitle="FAQs, order issues & campus helpline"
          onClick={() => navigate('/help')}
        />
      </div>
      {/* Favourites */}
      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Heart size={17} color="var(--color-nonveg)" fill="var(--color-nonveg)" />
          <strong style={{ fontSize: 15 }}>Favourite Cafes</strong>
        </div>
        {favCafes.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }}>
            Tap the heart icon on any campus cafe to save it here.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {favCafes.map((cafe) => (
              <div
                key={cafe.id}
                onClick={() => navigate(`/student/restaurant/${cafe.id}`)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--color-bg-subtle)',
                  cursor: 'pointer',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14 }}>{cafe.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                    {cafe.cuisines.join(', ')} • {cafe.deliveryTime} mins
                  </div>
                </div>
                <ChevronRight size={16} color="var(--color-text-muted)" />
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Saved Payment Methods */}
      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <CreditCard size={17} color="var(--color-primary)" />
          <strong style={{ fontSize: 15 }}>Saved Payment Methods</strong>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {(user?.savedPaymentMethods || []).map((pm) => (
            <div
              key={pm.id}
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                background: 'var(--color-bg-subtle)',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {pm.label}
            </div>
          ))}
        </div>
      </div>
      {/* Preferences & Logout */}
      <div className="card" style={{ padding: 16 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Bell size={18} color="var(--color-text-secondary)" />
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>Order & Offer Notifications</div>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                Receive live order alerts and campus coupons
              </div>
            </div>
          </div>
          <input
            type="checkbox"
            checked={user?.notificationsEnabled ?? true}
            onChange={(e) => {
              updateProfile({ notificationsEnabled: e.target.checked });
              showToast('Notification preference updated');
            }}
            style={{ width: 18, height: 18, accentColor: 'var(--color-primary)' }}
          />
        </div>
        <button
          className="btn btn-secondary btn-block"
          style={{ color: 'var(--color-error)', borderColor: '#F5C2C7' }}
          onClick={() => {
            logout();
            navigate('/login/student');
          }}
        >
          <LogOut size={16} />
          <span>Logout</span>
        </button>
      </div>
      <Modal isOpen={editOpen} onClose={() => setEditOpen(false)} title="Edit Profile">
        <form onSubmit={handleSaveProfile}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              className="form-input"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input
              className="form-input"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input className="form-input" value={form.email} readOnly disabled />
          </div>
          <div className="form-group">
            <label className="form-label">College</label>
            <input
              className="form-input"
              value={form.college}
              onChange={(e) => setForm((f) => ({ ...f, college: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Hostel</label>
            <input
              className="form-input"
              value={form.hostel}
              onChange={(e) => setForm((f) => ({ ...f, hostel: e.target.value }))}
            />
          </div>
          <button type="submit" className="btn btn-primary btn-block">
            Save Changes
          </button>
        </form>
      </Modal>
    </div>
  );
}
function ProfileRow({ icon: Icon, title, subtitle, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        width: '100%',
        padding: '14px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid var(--color-border)',
        textAlign: 'left',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Icon size={18} color="var(--color-primary)" />
        <div>
          <div style={{ fontWeight: 700, fontSize: 14 }}>{title}</div>
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{subtitle}</div>
        </div>
      </div>
      <ChevronRight size={17} color="var(--color-text-muted)" />
    </button>
  );
}