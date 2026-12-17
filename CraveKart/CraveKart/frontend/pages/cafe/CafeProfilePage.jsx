import { BarChart3, Camera, ClipboardList, LayoutDashboard, LogOut, ShieldCheck, Store, User, UtensilsCrossed } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/common/SideBar';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../services/api';
export default function CafeProfilePage() {
  const { user, token, updateProfile, logout } = useAuth();
  const { cafes, orders } = useData();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [cafeProfile, setCafeProfile] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', phone: '', address: '' });
  useEffect(() => {
    apiRequest('/api/cafes/profile', { token }).then(({ cafe }) => {
      setCafeProfile(cafe);
      setForm({ name: cafe.name || '', description: cafe.description || '', phone: cafe.phone || '', address: cafe.address || '' });
    }).catch((error) => showToast(error.message || 'Could not load cafe profile', 'error'));
  }, [token]);
  const saveCafeProfile = async (event) => {
    event.preventDefault();
    try {
      const result = await apiRequest('/api/cafes/profile', { method: 'PUT', token, body: form });
      setCafeProfile(result.cafe);
      if (result.cafe?.name) {
        updateProfile({ cafeName: result.cafe.name });
      }
      showToast('Cafe profile updated', 'success');
    } catch (error) { showToast(error.message || 'Could not update cafe profile', 'error'); }
  };
  const cafe = cafes.find((c) => c.id === user?.cafeId) || cafes[0];
  const incomingCount = orders.filter(
    (o) => o.cafeId === cafe?.id && o.status === 'placed'
  ).length;
  const sidebarItems = [
    { path: '/cafe/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/cafe/orders', label: 'Orders', icon: ClipboardList, badge: incomingCount },
    { path: '/cafe/menu', label: 'Menu', icon: UtensilsCrossed },
    { path: '/cafe/restaurants', label: 'Restaurants', icon: Store },
    { path: '/cafe/kitchen', label: 'Kitchen', icon: Camera },
    { path: '/cafe/analytics', label: 'Analytics', icon: BarChart3 },
    { path: '/cafe/profile', label: 'Profile', icon: User },
  ];
  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Cafe Partner" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          <div className="card" style={{ padding: 20, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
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
                <Store size={26} />
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
                  {cafeProfile?.name || user?.cafeName || cafe?.name}
                </h1>
                <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                  Partner: {user?.name} • +91 {user?.phone}
                </div>
              </div>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                paddingTop: 14,
                borderTop: '1px solid var(--color-border)',
                fontSize: 13,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>College Campus</span>
                <strong>{user?.college || cafe?.college}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Location</span>
                <strong>{cafeProfile?.address || cafe?.location || 'Not provided'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>FSSAI Licence</span>
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--color-veg)' }}>
                  <ShieldCheck size={14} /> {cafeProfile?.fssai || user?.fssai || cafe?.fssai}
                </strong>
              </div>
            </div>
          </div>
          <form className="card" onSubmit={saveCafeProfile} style={{ padding: 18, marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, marginTop: 0 }}>Edit cafe details</h2>
            {[
              ['name', 'Cafe name'], ['description', 'Description'], ['phone', 'Phone'], ['address', 'Address'],
            ].map(([key, label]) => (
              <div className="form-group" key={key}>
                <label className="form-label">{label}</label>
                <input className="form-input" value={form[key]} onChange={(event) => setForm((previous) => ({ ...previous, [key]: event.target.value }))} required={key === 'name'} />
              </div>
            ))}
            <button className="btn btn-primary btn-block" type="submit">Save cafe profile</button>
          </form>
          <button
            className="btn btn-secondary btn-block"
            style={{ color: 'var(--color-error)', borderColor: '#F5C2C7' }}
            onClick={() => {
              logout();
              navigate('/login/cafe');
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