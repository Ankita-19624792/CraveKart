import { useEffect, useState } from 'react';
import { LayoutDashboard, Store, UtensilsCrossed, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../services/api';
import Sidebar from '../../components/common/SideBar';

const EMPTY_FORM = { name: '', description: '', cuisine: '', address: '', phone: '', openingHours: '' };

export default function CafeRestaurantsPage() {
  const { token } = useAuth();
  const { showToast } = useToast();
  const [restaurants, setRestaurants] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadRestaurants = async () => {
    try {
      const data = await apiRequest('/api/cafes/restaurants', { token });
      setRestaurants(data.restaurants || []);
    } catch (error) {
      showToast(error.message || 'Could not load restaurants', 'error');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { loadRestaurants(); }, []);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, cuisine: form.cuisine.split(',').map((item) => item.trim()).filter(Boolean) };
      const result = editingId
        ? await apiRequest(`/api/cafes/restaurants/${editingId}`, { method: 'PATCH', token, body: payload })
        : await apiRequest('/api/cafes/restaurants', { method: 'POST', token, body: payload });
      showToast(result.message || 'Saved successfully', 'success');
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadRestaurants();
    } catch (error) {
      showToast(error.message || 'Could not save restaurant', 'error');
    } finally {
      setSaving(false);
    }
  };

  const edit = (restaurant) => {
    setEditingId(restaurant._id);
    setForm({
      name: restaurant.name || '', description: restaurant.description || '',
      cuisine: (restaurant.cuisine || []).join(', '), address: restaurant.address || '',
      phone: restaurant.phone || '', openingHours: restaurant.openingHours || '',
    });
  };

  const deactivate = async (restaurantId) => {
    try {
      const result = await apiRequest(`/api/cafes/restaurants/${restaurantId}`, { method: 'DELETE', token });
      showToast(result.message || 'Restaurant deactivated', 'success');
      await loadRestaurants();
    } catch (error) {
      showToast(error.message || 'Could not deactivate restaurant', 'error');
    }
  };

  return (
    <div className="dashboard-layout">
      <Sidebar title="Cafe Partner" items={[
        { path: '/cafe/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/cafe/restaurants', label: 'Restaurants', icon: Store },
        { path: '/cafe/menu', label: 'Menu', icon: UtensilsCrossed },
        { path: '/cafe/profile', label: 'Profile', icon: User },
      ]} />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Restaurant Management</h1>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 13 }}>Add and manage restaurants linked to your cafe-owner account.</p>

          <form className="card" onSubmit={submit} style={{ padding: 18, marginBottom: 18 }}>
            <h2 style={{ fontSize: 16 }}>{editingId ? 'Update restaurant' : 'Add a restaurant'}</h2>
            {[
              ['name', 'Restaurant name *'], ['description', 'Description'], ['cuisine', 'Cuisine (comma separated)'],
              ['address', 'Address'], ['phone', 'Phone'], ['openingHours', 'Opening hours'],
            ].map(([key, label]) => (
              <div className="form-group" key={key}>
                <label className="form-label">{label}</label>
                <input className="form-input" required={key === 'name'} value={form[key]}
                  onChange={(event) => setForm((previous) => ({ ...previous, [key]: event.target.value }))} />
              </div>
            ))}
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Add restaurant'}</button>
              {editingId && <button className="btn btn-secondary" type="button" onClick={() => { setEditingId(null); setForm(EMPTY_FORM); }}>Cancel</button>}
            </div>
          </form>

          <h2 style={{ fontSize: 17 }}>Your restaurants</h2>
          {loading ? <p>Loading restaurants…</p> : restaurants.length === 0 ? (
            <p className="card" style={{ padding: 16 }}>No restaurants have been added yet.</p>
          ) : restaurants.map((restaurant) => (
            <div className="card" key={restaurant._id} style={{ padding: 16, marginBottom: 10, display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
              <div>
                <strong>{restaurant.name}</strong>
                <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{restaurant.cuisine?.join(', ') || 'Cuisine not specified'} · {restaurant.isActive ? 'Active' : 'Inactive'}</div>
                {restaurant.address && <div style={{ fontSize: 12 }}>{restaurant.address}</div>}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => edit(restaurant)}>Edit</button>
                {restaurant.isActive && <button type="button" className="btn btn-secondary btn-sm" onClick={() => deactivate(restaurant._id)}>Deactivate</button>}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
