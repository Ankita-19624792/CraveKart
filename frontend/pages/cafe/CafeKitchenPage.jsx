import { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  LayoutDashboard,
  Plus,
  Trash2,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import FoodImage from '../../components/common/FoodImage';
import ImageUpload from '../../components/common/ImageUpload';
import Modal from '../../components/common/Modal';
import Sidebar from '../../components/common/SideBar';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatTimeAgo } from '../../utils/formatters';
export default function CafeKitchenPage() {
  const { user } = useAuth();
  const { cafes, orders, kitchenGalleries, addKitchenPhoto, removeKitchenPhoto } = useData();
  const { showToast } = useToast();
  const [selectedCafeId, setSelectedCafeId] = useState(user?.cafeId || 'cafe-1');
  const cafe = cafes.find((c) => c.id === selectedCafeId) || cafes[0];
  const [uploadOpen, setUploadOpen] = useState(false);
  const [photoUrl, setPhotoUrl] = useState('');
  const [caption, setCaption] = useState('');
  const gallery = kitchenGalleries[cafe?.id] || { photos: [], updatedAt: null };
  const isStale =
    !gallery.updatedAt ||
    Date.now() - new Date(gallery.updatedAt).getTime() > 7 * 86400000;
  const incomingCount = orders.filter(
    (o) => o.cafeId === cafe?.id && o.status === 'placed'
  ).length;
  const sidebarItems = [
    { path: '/cafe/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/cafe/orders', label: 'Orders', icon: ClipboardList, badge: incomingCount },
    { path: '/cafe/menu', label: 'Menu', icon: UtensilsCrossed },
    { path: '/cafe/kitchen', label: 'Kitchen', icon: Camera },
    { path: '/cafe/analytics', label: 'Analytics', icon: BarChart3 },
    { path: '/cafe/profile', label: 'Profile', icon: User },
  ];
  const handleAddPhoto = (e) => {
    e.preventDefault();
    if (!photoUrl) {
      showToast('Please select or upload a kitchen photo', 'error');
      return;
    }
    addKitchenPhoto(cafe.id, photoUrl, caption);
    showToast('Kitchen photo published to student restaurant page!', 'success');
    setPhotoUrl('');
    setCaption('');
    setUploadOpen(false);
  };
  if (!cafe) return null;
  return (
    <div className="dashboard-layout">
      <Sidebar items={sidebarItems} title="Cafe Partner" />
      <main className="dashboard-main mobile-safe-bottom">
        <div style={{ maxWidth: 940, margin: '0 auto' }}>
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
                Kitchen Transparency Gallery • {cafe.name}
              </h1>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                Build student trust by sharing fresh prep-area and hygiene photos weekly
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <select
                aria-label="Select cafe"
                className="form-select"
                style={{ width: 'auto', padding: '8px 12px', fontSize: 12, fontWeight: 700 }}
                value={cafe.id}
                onChange={(e) => setSelectedCafeId(e.target.value)}
              >
                {cafes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button className="btn btn-primary btn-sm" onClick={() => setUploadOpen(true)}>
                <Plus size={15} /> Upload Kitchen Photo
              </button>
            </div>
          </div>
          {/* Last-updated timestamp + Stale reminder */}
          <div
            className="card"
            style={{
              padding: 14,
              marginBottom: 16,
              background: isStale ? 'var(--color-warning-bg)' : 'var(--color-veg-bg)',
              borderColor: isStale ? 'var(--color-warning)' : 'var(--color-veg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {isStale ? (
                <AlertTriangle size={20} color="#B45309" />
              ) : (
                <CheckCircle2 size={20} color="var(--color-veg)" />
              )}
              <div>
                <strong style={{ fontSize: 14, color: isStale ? '#92400E' : 'var(--color-veg)' }}>
                  {isStale
                    ? 'Reminder: Your kitchen photos are stale (over 7 days old)'
                    : 'Kitchen Gallery Up to Date'}
                </strong>
                <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                  <Clock size={12} />
                  <span>
                    Last updated: {gallery.updatedAt ? formatTimeAgo(gallery.updatedAt) : 'Never'}
                  </span>
                </div>
              </div>
            </div>
            {isStale && (
              <button className="btn btn-primary btn-sm" onClick={() => setUploadOpen(true)}>
                Update Now
              </button>
            )}
          </div>
          {/* Gallery Grid */}
          {gallery.photos.length === 0 ? (
            <div className="card" style={{ padding: 32, textAlign: 'center' }}>
              <Camera size={36} color="var(--color-text-muted)" style={{ margin: '0 auto 10px' }} />
              <strong style={{ display: 'block', fontSize: 15 }}>No kitchen photos yet</strong>
              <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', margin: '6px 0 14px' }}>
                Upload clean photos of your prep counter and storage to earn higher student trust.
              </p>
              <button className="btn btn-primary btn-sm" onClick={() => setUploadOpen(true)}>
                Upload First Photo
              </button>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                gap: 14,
              }}
            >
              {gallery.photos.map((photo) => (
                <div key={photo.id} className="card" style={{ overflow: 'hidden' }}>
                  <FoodImage
                    src={photo.url}
                    alt={photo.caption}
                   style={{ width: '100%', height: 170 }}
                  />
                  <div
                    style={{
                      padding: 12,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: 13 }}>{photo.caption}</span>
                    <button
                      className="ck-icon-btn"
                      style={{ color: 'var(--color-error)', flexShrink: 0 }}
                      aria-label="Remove photo"
                      onClick={() => {
                        removeKitchenPhoto(cafe.id, photo.id);
                        showToast('Kitchen photo removed', 'info');
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Modal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Kitchen Photo"
        maxWidth={440}
      >
        <form onSubmit={handleAddPhoto}>
          <div className="form-group">
            <label className="form-label">Photo *</label>
            <ImageUpload
              value={photoUrl}
              onChange={setPhotoUrl}
              label="Select Kitchen Photo"
              helperText="Shows live on your student restaurant page"
              allowSampleQuickPick
            />
          </div>
          <div className="form-group">
            <label className="form-label">Caption *</label>
            <input
              className="form-input"
              placeholder="e.g. Morning Sanitized Prep Table"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-block">
            Publish Kitchen Photo
          </button>
        </form>
      </Modal>
    </div>
  );
}