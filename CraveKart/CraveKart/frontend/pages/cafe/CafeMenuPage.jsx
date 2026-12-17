import { useMemo, useState } from 'react';
import {
  BarChart3,
  Camera,
  ClipboardList,
  Edit3,
  LayoutDashboard,
  Plus,
  Store,
  Trash2,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import FoodImage from '../../components/common/FoodImage';
import ImageUpload from '../../components/common/ImageUpload';
import Modal from '../../components/common/Modal';
import SearchBar from '../../components/common/SearchBar';
import Sidebar from '../../components/common/SideBar';
import VegMark from '../../components/food/VegMark';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';
const EMPTY_FORM = {
  name: '',
  category: 'Main Course',
  price: '120',
  availableQty: '25',
  isVeg: true,
  isBestseller: false,
  inStock: true,
  description: '',
  image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80',
};
export default function CafeMenuPage() {
  const { user } = useAuth();
  const { cafes, orders, addMenuItem, updateMenuItem, deleteMenuItem } = useData();
  const { showToast } = useToast();
  const cafe = cafes.find(
    (c) => c.id === user?.cafeId || (c.owner && c.owner === user?.id)
  );
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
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
  const filteredMenu = useMemo(() => {
    if (!cafe) return [];
    const q = query.trim().toLowerCase();
    if (!q) return cafe.menu;
    return cafe.menu.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.category?.toLowerCase().includes(q)
    );
  }, [cafe, query]);
  const openAddModal = () => {
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };
  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category || 'Recommended',
      price: String(item.price),
      availableQty: String(item.availableQty ?? 20),
      isVeg: Boolean(item.isVeg),
      isBestseller: Boolean(item.isBestseller),
      inStock: Boolean(item.inStock),
      description: item.description || '',
      image: item.image || EMPTY_FORM.image,
    });
    setModalOpen(true);
  };
  const handleSave = async (e) => {
    e.preventDefault();
    const priceNum = Number(form.price);
    const qtyNum = Number(form.availableQty);
    if (!form.name.trim() || Number.isNaN(priceNum) || priceNum <= 0) {
      showToast('Enter a valid dish name and price', 'error');
      return;
    }
    const payload = {
      name: form.name.trim(),
      category: form.category.trim() || 'Specials',
      price: priceNum,
      availableQty: Number.isNaN(qtyNum) ? 20 : qtyNum,
      isVeg: form.isVeg,
      isBestseller: form.isBestseller,
      inStock: form.inStock,
      description: form.description.trim(),
      image: form.image,
    };
    try {
      if (editingItem) {
        await updateMenuItem(cafe.id, editingItem.id, payload);
        showToast(`Updated ${payload.name}`, 'success');
      } else {
        await addMenuItem(cafe.id, payload);
        showToast(`Added ${payload.name} to menu`, 'success');
      }
      setModalOpen(false);
    } catch (error) {
      showToast(error.message || 'Could not save menu item', 'error');
    }
  };
  if (!cafe) return null;
  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Cafe Partner" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              marginBottom: 16,
            }}
          >
            <div>
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
                Menu Management • {cafe.name}
              </h1>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                Add dishes, adjust prices, or mark items out of stock in real time
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-primary btn-sm" onClick={openAddModal}>
                <Plus size={15} /> Add Dish
              </button>
            </div>
          </div>
          <div style={{ marginBottom: 14 }}>
            <SearchBar value={query} onChange={setQuery} placeholder="Search menu items or categories..." />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredMenu.map((item) => (
              <div
                key={item.id}
                className="card"
                style={{
                  padding: 14,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                  opacity: item.inStock ? 1 : 0.72,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 220, flex: 1 }}>
                  <FoodImage
                    src={item.image}
                    alt={item.name}
                    style={{ width: 64, height: 64, borderRadius: 10, flexShrink: 0 }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <VegMark isVeg={item.isVeg} size={14} />
                      <strong style={{ fontSize: 14 }}>{item.name}</strong>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                      {item.category} • {formatCurrency(item.price)} • Qty: {item.availableQty ?? 20}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    className={`btn btn-sm ${item.inStock ? 'btn-success' : 'btn-secondary'}`}
                    onClick={async () => {
                      try {
                        const wasInStock = item.inStock;
                        await updateMenuItem(cafe.id, item.id, { inStock: !wasInStock });
                        showToast(
                          `${item.name} marked ${wasInStock ? 'Out of Stock' : 'In Stock'}`,
                          'info'
                        );
                      } catch (error) {
                        showToast(error.message || 'Could not update item stock', 'error');
                      }
                    }}
                  >
                    {item.inStock ? 'In Stock' : 'Out of Stock'}
                  </button>
                  <button
                    className="ck-icon-btn"
                    aria-label="Edit item"
                    onClick={() => openEditModal(item)}
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    className="ck-icon-btn"
                    aria-label="Delete item"
                    style={{ color: 'var(--color-error)' }}
                    onClick={async () => {
                      try {
                        await deleteMenuItem(cafe.id, item.id);
                        showToast(`Removed ${item.name}`, 'info');
                      } catch (error) {
                        showToast(error.message || 'Could not delete item', 'error');
                      }
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? `Edit ${editingItem.name}` : 'Add New Dish'}
        maxWidth={480}
      >
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label">Dish Name *</label>
            <input
              className="form-input"
              placeholder="e.g. Paneer Tikka Sandwich"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <input
                className="form-input"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Price (₹) *</label>
              <input
                type="number"
                min={1}
                className="form-input"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                required
              />
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Available Qty</label>
              <input
                type="number"
                min={0}
                className="form-input"
                value={form.availableQty}
                onChange={(e) => setForm((f) => ({ ...f, availableQty: e.target.value }))}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Dietary Type</label>
              <select
                className="form-select"
                value={form.isVeg ? 'veg' : 'nonveg'}
                onChange={(e) => setForm((f) => ({ ...f, isVeg: e.target.value === 'veg' }))}
              >
                <option value="veg">Pure Veg</option>
                <option value="nonveg">Non-Veg</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              rows={2}
              placeholder="Short description of ingredients and serving size..."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Dish Photo</label>
            <ImageUpload
              value={form.image}
              onChange={(url) => setForm((f) => ({ ...f, image: url }))}
              label="Upload Dish Photo"
              allowSampleQuickPick
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16, fontSize: 13, fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={form.isBestseller}
              onChange={(e) => setForm((f) => ({ ...f, isBestseller: e.target.checked }))}
              style={{ accentColor: 'var(--color-primary)' }}
            />
            Mark as Bestseller
          </label>
          <button type="submit" className="btn btn-primary btn-block">
            {editingItem ? 'Save Dish Changes' : 'Add Dish to Menu'}
          </button>
        </form>
      </Modal>
    </div>
  );
}