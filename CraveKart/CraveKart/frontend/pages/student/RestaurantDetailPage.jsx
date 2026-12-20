import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  Heart,
  MapPin,
  Menu as MenuIcon,
  ShieldCheck,
  Sparkles,
  Tag,
  ThumbsUp,
} from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import BottomSheet from '../../components/common/BottomSheet';
import EmptyState from '../../components/common/EmptyState';
import FoodImage from '../../components/common/FoodImage';
import Modal from '../../components/common/Modal';
import SearchBar from '../../components/common/SearchBar';
import CustomisationSheet from '../../components/food/CustomisationSheet';
import FoodCard from '../../components/food/FoodCard';
import RatingChip from '../../components/food/RatingChip';
import VegMark from '../../components/food/VegMark';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { discoverApi } from '../../services/api';
import { formatCurrency, formatTimeAgo } from '../../utils/formatters';
export default function RestaurantDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const requestedItemId = searchParams.get('item') || '';
  const navigate = useNavigate();
  const { cafes, reviews, kitchenGalleries, toggleHelpfulReview } = useData();
  const { user, toggleFavouriteCafe } = useAuth();
  const { addItem, decrementItemById, getItemQuantity } = useCart();
  const { showToast } = useToast();
  const cafe = cafes.find((c) => c.id === id);
  const kitchenGallery = kitchenGalleries[id] || { photos: [], updatedAt: null };
  const [vegOnly, setVegOnly] = useState(false);
  const [menuQuery, setMenuQuery] = useState('');
  const [collapsedCats, setCollapsedCats] = useState({});
  const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);
  const [customiseItem, setCustomiseItem] = useState(null);
  const [detailItem, setDetailItem] = useState(null);
  const [similarDishes, setSimilarDishes] = useState([]);

  useEffect(() => {
    if (!requestedItemId || !cafe?.menu?.length) return;
    const target = cafe.menu.find((m) => m.id === requestedItemId);
    if (target) {
      setDetailItem(target);
    }
  }, [requestedItemId, cafe?.id]);

  useEffect(() => {
    if (!detailItem?.id) {
      setSimilarDishes([]);
      return;
    }
    let active = true;
    discoverApi
      .getSimilarDishes(detailItem.id, 4)
      .then((res) => {
        if (active) setSimilarDishes(res.similar || []);
      })
      .catch(() => {
        if (active) setSimilarDishes([]);
      });
    return () => {
      active = false;
    };
  }, [detailItem?.id]);
  const cafeReviews = useMemo(
    () => reviews.filter((r) => r.cafeId === id),
    [reviews, id]
  );
  const groupedMenu = useMemo(() => {
    if (!cafe) return [];
    const q = menuQuery.trim().toLowerCase();
    const filtered = cafe.menu.filter((item) => {
      if (vegOnly && !item.isVeg) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.description?.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    const map = new Map();
    filtered.forEach((item) => {
      const cat = item.category || 'Recommended';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(item);
    });
    return Array.from(map.entries());
  }, [cafe, vegOnly, menuQuery]);
  if (!cafe) {
    return (
      <div className="page-container">
        <EmptyState
          title="Cafe not found"
          description="This campus cafe may have moved or been removed."
          actionLabel="Back to Home"
          onAction={() => navigate('/student/home')}
        />
      </div>
    );
  }
  const isFav = user?.favourites?.includes(cafe.id);
  const handleAddClick = (item) => {
    const hasCustom = (item.variants?.length || 0) > 0 || (item.addons?.length || 0) > 0;
    if (hasCustom) {
      setCustomiseItem(item);
    } else {
      const res = addItem(cafe, item);
      if (res.added) showToast(`Added ${item.name}`, 'success');
    }
  };
  const scrollToCategory = (cat) => {
    setMenuDrawerOpen(false);
    setCollapsedCats((prev) => ({ ...prev, [cat]: false }));
    const el = document.getElementById(`cat-${cat}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 860 }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <button className="ck-icon-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ArrowLeft size={18} />
        </button>
        <button
          className="ck-icon-btn"
          onClick={() => toggleFavouriteCafe(cafe.id)}
          aria-label="Toggle favourite"
        >
          <Heart
            size={18}
            fill={isFav ? '#E43B4F' : 'none'}
            color={isFav ? '#E43B4F' : 'var(--color-text-primary)'}
          />
        </button>
      </div>
      {/* Restaurant Header Card */}
      <div className="card" style={{ padding: 18, marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>{cafe.name}</h1>
            <div style={{ fontSize: 13, color: 'var(--color-text-secondary)', marginTop: 4 }}>
              {cafe.cuisines.join(', ')}
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                color: 'var(--color-text-secondary)',
                marginTop: 6,
              }}
            >
              <MapPin size={14} color="var(--color-primary)" />
              <span>{cafe.location} • {cafe.distance}</span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <RatingChip rating={cafe.rating} count={cafe.ratingCount} />
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 4,
                fontSize: 12,
                fontWeight: 700,
                marginTop: 6,
              }}
            >
              <Clock size={13} color="var(--color-text-secondary)" />
              <span>{cafe.deliveryTime} mins</span>
            </div>
          </div>
        </div>
        {/* Offers Strip */}
        {cafe.offerText && (
          <div
            style={{
              marginTop: 14,
              padding: '10px 12px',
              borderRadius: 10,
              background: 'var(--color-primary-light)',
              border: '1px dashed var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              color: 'var(--color-primary)',
              fontWeight: 800,
              fontSize: 13,
            }}
          >
            <Tag size={15} />
            <span>{cafe.offerText}</span>
          </div>
        )}
        {/* Controls: Veg Only + In-menu Search */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 12,
            marginTop: 14,
            paddingTop: 14,
            borderTop: '1px solid var(--color-border)',
          }}
        >
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '7px 12px',
              borderRadius: 999,
              border: `1.5px solid ${vegOnly ? 'var(--color-veg)' : 'var(--color-border-strong)'}`,
              background: vegOnly ? 'var(--color-veg-bg)' : '#fff',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: 12,
            }}
          >
            <VegMark isVeg size={14} />
            <span>Veg Only</span>
            <input
              type="checkbox"
              checked={vegOnly}
              onChange={(e) => setVegOnly(e.target.checked)}
              style={{ accentColor: 'var(--color-veg)' }}
            />
          </label>
          <div style={{ flex: 1, minWidth: 200 }}>
            <SearchBar
              value={menuQuery}
              onChange={setMenuQuery}
              placeholder="Search in menu..."
            />
          </div>
        </div>
      </div>
      {/* Offline Banner */}
      {!cafe.isOnline && (
        <div
          style={{
            padding: 12,
            borderRadius: 10,
            background: 'var(--color-error-bg)',
            color: 'var(--color-error)',
            fontWeight: 700,
            fontSize: 13,
            marginBottom: 16,
          }}
        >
          This cafe is currently offline and not accepting orders.
        </div>
      )}
      {/* Collapsible Menu Sections */}
      {groupedMenu.length === 0 ? (
        <EmptyState
          title="No matching dishes"
          description="Try turning off the Veg Only toggle or clearing your search."
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {groupedMenu.map(([category, items]) => {
            const collapsed = Boolean(collapsedCats[category]);
            return (
              <section
                key={category}
                id={`cat-${category}`}
                className="card"
                style={{ padding: '4px 16px' }}
              >
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedCats((prev) => ({ ...prev, [category]: !prev[category] }))
                  }
                  style={{
                    width: '100%',
                    padding: '14px 0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontWeight: 800,
                    fontSize: 16,
                  }}
                >
                  <span>
                    {category} ({items.length})
                  </span>
                  {collapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
                </button>
                {!collapsed && (
                  <div>
                    {items.map((item) => (
                     <FoodCard
                        key={item.id}
                        cafe={cafe}
                        item={item}
                        quantity={getItemQuantity(item.id)}
                        onAddClick={handleAddClick}
                        onIncrement={handleAddClick}
                        onDecrement={(it) => decrementItemById(it.id)}
                        onOpenDetails={(it) => setDetailItem(it)}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
      {/* P1: Kitchen Transparency Gallery */}
      <section className="card" style={{ padding: 18, marginTop: 18 }}>
        <div className="section-header">
          <div>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Camera size={18} color="var(--color-primary)" /> Kitchen Transparency Gallery
            </h2>
            <p className="section-subtitle">
              {kitchenGallery.updatedAt
                ? `Last updated ${formatTimeAgo(kitchenGallery.updatedAt)}`
                : 'No kitchen hygiene photos uploaded yet'}
            </p>
          </div>
          {kitchenGallery.photos.length > 0 && (
            <span
              className="pill"
              style={{ background: 'var(--color-veg-bg)', color: 'var(--color-veg)', fontSize: 11 }}
            >
              Verified Hygiene
            </span>
          )}
        </div>
        {kitchenGallery.photos.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }}>
            This cafe hasn&apos;t uploaded live kitchen photos yet.
          </p>
        ) : (
          <div className="no-scrollbar" style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 4 }}>
            {kitchenGallery.photos.map((kp) => (
              <div
                key={kp.id}
                style={{
                  minWidth: 210,
                  borderRadius: 10,
                  overflow: 'hidden',
                  border: '1px solid var(--color-border)',
                  flexShrink: 0,
                }}
              >
                <FoodImage
                  src={kp.url}
                  alt={kp.caption}
                  style={{ width: '100%', height: 126 }}
                />
                <div style={{ padding: '8px 10px', fontSize: 12, fontWeight: 700 }}>
                  {kp.caption}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      {/* Ratings & Reviews Section */}
      <section className="card" style={{ padding: 18, marginTop: 18 }}>
        <div className="section-header">
          <h2 className="section-title">Ratings & Reviews ({cafeReviews.length})</h2>
        </div>
        {cafeReviews.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-secondary)' }}>
            No reviews yet. Be the first student to rate your meal!
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {cafeReviews.map((rev) => (
              <div
                key={rev.id}
                style={{
                  paddingBottom: 14,
                  borderBottom: '1px solid var(--color-border)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong style={{ fontSize: 14 }}>{rev.author}</strong>
                    <span style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginLeft: 6 }}>
                      • {rev.hostel}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span
                      className="pill"
                      style={{
                        background:
                          rev.verificationStatus === 'verified'
                            ? 'var(--color-veg-bg)'
                            : 'var(--color-bg-subtle)',
                        color:
                          rev.verificationStatus === 'verified'
                            ? 'var(--color-veg)'
                            : 'var(--color-text-secondary)',
                        fontSize: 11,
                      }}
                    >
                      {rev.verificationStatus === 'verified' ? '✓ Verified Photo' : 'Unverified'}
                    </span>
                    <RatingChip rating={rev.foodRating} compact />
                  </div>
                </div>
                <p style={{ margin: '8px 0', fontSize: 13, color: 'var(--color-text-primary)' }}>
                  {rev.text}
                </p>
                {rev.photoUrl && (
                  <FoodImage
                    src={rev.photoUrl}
                    alt="Review meal photo"
                    style={{ width: 96, height: 76, borderRadius: 8, marginBottom: 8 }}
                  />
                )}
                {rev.ownerReply && (
                  <div
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: 'var(--color-bg-subtle)',
                      fontSize: 12,
                      color: 'var(--color-text-secondary)',
                      marginBottom: 8,
                    }}
                  >
                    <strong style={{ color: 'var(--color-text-primary)' }}>Cafe Reply:</strong>{' '}
                    {rev.ownerReply}
                  </div>
                )}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>
                    {formatTimeAgo(rev.createdAt)}
                  </span>
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ padding: '4px 10px', fontSize: 11 }}
                    onClick={() => toggleHelpfulReview(rev.id)}
                  >
                    <ThumbsUp size={12} /> Helpful ({rev.helpfulCount})
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      {/* FSSAI Licence Footer on Restaurant Page (PDF Section 2) */}
      <div
        style={{
          marginTop: 18,
          padding: 14,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          color: 'var(--color-text-muted)',
          fontSize: 12,
        }}
      >
        <ShieldCheck size={18} />
        <span>FSSAI Licence No. {cafe.fssai} • {cafe.college}</span>
      </div>
      {/* Floating Menu Button */}
      <button
        type="button"
        onClick={() => setMenuDrawerOpen(true)}
        style={{
          position: 'fixed',
          right: 20,
          bottom: 144,
          zIndex: 25,
          background: 'var(--color-bg-dark)',
          color: '#fff',
          padding: '10px 16px',
          borderRadius: 999,
          boxShadow: 'var(--shadow-floating)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontWeight: 800,
          fontSize: 13,
        }}
      >
        <MenuIcon size={15} />
        <span>MENU</span>
      </button>
      {/* Menu Category Jump Sheet */}
      <BottomSheet
        isOpen={menuDrawerOpen}
        onClose={() => setMenuDrawerOpen(false)}
        title="Menu Categories"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {groupedMenu.map(([cat, items]) => (
            <button
              key={cat}
              onClick={() => scrollToCategory(cat)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
                borderRadius: 10,
                background: 'var(--color-bg-subtle)',
                fontWeight: 700,
                fontSize: 14,
              }}
            >
              <span>{cat}</span>
              <span style={{ color: 'var(--color-primary)' }}>{items.length}</span>
            </button>
          ))}
        </div>
      </BottomSheet>
      {/* Customisation Sheet */}
      <CustomisationSheet
        isOpen={Boolean(customiseItem)}
        onClose={() => setCustomiseItem(null)}
        item={customiseItem}
        onConfirm={(item, variant, addons) => {
          const res = addItem(cafe, item, variant, addons);
          setCustomiseItem(null);
          if (res.added) showToast(`Added ${item.name}`, 'success');
        }}
      />
      {/* Food Item Details Modal */}
      <Modal
        isOpen={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={detailItem?.name}
      >
        {detailItem && (
          <div>
            <FoodImage
              src={detailItem.image}
              alt={detailItem.name}
              style={{ width: '100%', height: 200, borderRadius: 12, marginBottom: 12 }}
            />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <VegMark isVeg={detailItem.isVeg} />
                <strong style={{ fontSize: 16 }}>{formatCurrency(detailItem.price)}</strong>
              </div>
              {detailItem.rating && <RatingChip rating={detailItem.rating} compact />}
            </div>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', margin: '0 0 16px' }}>
              {detailItem.description}
            </p>
            <button
              className="btn btn-primary btn-block"
              disabled={!detailItem.inStock || !cafe.isOnline}
              onClick={() => {
                const target = detailItem;
                setDetailItem(null);
                handleAddClick(target);
              }}
            >
              Add to Cart
            </button>
            {similarDishes.length > 0 && (
              <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--color-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 800, marginBottom: 10 }}>
                  <Sparkles size={14} color="var(--color-primary)" /> Similar Dishes You Might Like
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {similarDishes.map((sim) => (
                    <button
                      key={sim.id}
                      type="button"
                      onClick={() => {
                        setDetailItem(null);
                        navigate(`/student/restaurant/${sim.cafeId}?item=${encodeURIComponent(sim.id)}`);
                      }}
                      style={{
                        textAlign: 'left',
                        padding: 8,
                        borderRadius: 10,
                        border: '1px solid var(--color-border)',
                        background: 'var(--color-bg-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <FoodImage
                        src={sim.image}
                        alt={sim.name}
                        style={{ width: 42, height: 42, borderRadius: 8, flexShrink: 0 }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {sim.name}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>
                          {sim.cafeName} • {formatCurrency(sim.price)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}