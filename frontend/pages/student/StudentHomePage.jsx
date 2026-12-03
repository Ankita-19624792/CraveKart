import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import BottomSheet from '../../components/common/BottomSheet';
import EmptyState from '../../components/common/EmptyState';
import FoodImage from '../../components/common/FoodImage';
import SearchBar from '../../components/common/SearchBar';
import { RestaurantCardSkeleton } from '../../components/common/Skeleton';
import FilterChips from '../../components/food/FilterChips';
import RestaurantCard from '../../components/food/RestaurantCard';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { FOOD_CATEGORIES, OFFER_BANNERS } from '../../services/mockData';
import { formatCurrency } from '../../utils/formatters';
export default function StudentHomePage() {
  const { cafes, orders } = useData();
  const { reorderItems } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [activeFilters, setActiveFilters] = useState([]);
  const [sortBy, setSortBy] = useState('relevance');
  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  // Infinite scroll simulation
  const [visibleCount, setVisibleCount] = useState(4);
  const [loadingMore, setLoadingMore] = useState(false);
  const sentinelRef = useRef(null);
  const toggleFilter = (id) => {
    setActiveFilters((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  };
  const filteredCafes = useMemo(() => {
    let list = [...cafes];
    if (selectedCategory) {
      const term = selectedCategory.toLowerCase();
      list = list.filter(
        (c) =>
          c.cuisines.some((cu) => cu.toLowerCase().includes(term)) ||
          c.menu.some(
            (m) =>
              m.name.toLowerCase().includes(term) ||
              m.category.toLowerCase().includes(term)
          )
      );
    }
    if (activeFilters.includes('fast')) {
      list = list.filter((c) => c.deliveryTime <= 18);
    }
    if (activeFilters.includes('rating4')) {
      list = list.filter((c) => c.rating >= 4.0);
    }
    if (activeFilters.includes('pureVeg')) {
      list = list.filter((c) => c.pureVeg);
    }
    if (activeFilters.includes('offers')) {
      list = list.filter((c) => Boolean(c.offerText));
    }
    if (activeFilters.includes('under150')) {
      list = list.filter((c) => c.menu.some((m) => m.price <= 150));
    }
    if (sortBy === 'Delivery Time') {
      list.sort((a, b) => a.deliveryTime - b.deliveryTime);
    } else if (sortBy === 'Rating') {
      list.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'Cost: Low to High') {
      const avg = (c) =>
        c.menu.reduce((s, m) => s + m.price, 0) / Math.max(1, c.menu.length);
      list.sort((a, b) => avg(a) - avg(b));
    }
    return list;
  }, [cafes, activeFilters, sortBy, selectedCategory]);
  // Infinite scroll observer
  useEffect(() => {
    if (!sentinelRef.current) return undefined;
    if (visibleCount >= filteredCafes.length) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loadingMore) {
          setLoadingMore(true);
          setTimeout(() => {
            setVisibleCount((prev) => Math.min(prev + 4, filteredCafes.length));
            setLoadingMore(false);
          }, 400);
        }
      },
      { rootMargin: '120px' }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [visibleCount, filteredCafes.length, loadingMore]);
  const topPicks = useMemo(
    () => cafes.filter((c) => c.tags?.includes('top-pick')),
    [cafes]
  );
  const popularCafes = useMemo(
    () => cafes.filter((c) => c.tags?.includes('popular')),
    [cafes]
  );
  const budgetCafes = useMemo(
    () => cafes.filter((c) => c.tags?.includes('budget')),
    [cafes]
  );
  const recentDelivered = orders.filter((o) => o.status === 'delivered').slice(0, 3);
  const handleQuickReorder = (order) => {
    const cafe = cafes.find((c) => c.id === order.cafeId);
    if (!cafe) return;
    reorderItems(cafe, order.items);
    showToast(`Added items from ${cafe.name} to cart`, 'success');
    navigate('/student/cart');
  };
  return (
    <div className="page-container mobile-safe-bottom">
      {/* Search Bar */}
      <div style={{ marginBottom: 16 }}>
        <SearchBar readOnly onClick={() => navigate('/student/search')} />
      </div>
      {/* Offer Banner Carousel */}
      <section style={{ marginBottom: 22 }}>
        <div
          className="no-scrollbar"
          style={{
            display: 'flex',
            gap: 12,
            overflowX: 'auto',
            scrollSnapType: 'x mandatory',
            paddingBottom: 4,
          }}
        >
          {OFFER_BANNERS.map((banner) => (
            <div
              key={banner.id}
              onClick={() => navigate('/student/rewards')}
              style={{
                minWidth: 290,
                flex: '0 0 auto',
                scrollSnapAlign: 'start',
                borderRadius: 'var(--radius-lg)',
                background: banner.gradient,
                color: '#fff',
                padding: '18px 18px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span
                style={{
                  alignSelf: 'flex-start',
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: '0.06em',
                  background: 'rgba(255,255,255,0.2)',
                  padding: '3px 8px',
                  borderRadius: 999,
                }}
              >
                {banner.badge}
              </span>
              <div>
                <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, lineHeight: 1.25 }}>
                  {banner.title}
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: 12, opacity: 0.92 }}>
                  {banner.subtitle}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
      {/* What's on your mind? circular category carousel */}
      <section style={{ marginBottom: 22 }}>
        <div className="section-header">
          <h2 className="section-title">What&apos;s on your mind?</h2>
          {selectedCategory && (
            <button
              className="btn-ghost"
              style={{ fontSize: 12, fontWeight: 700 }}
              onClick={() => setSelectedCategory(null)}
            >
              Clear ({selectedCategory})
            </button>
          )}
        </div>
        <div
          className="no-scrollbar"
          style={{ display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 6 }}
        >
          {FOOD_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setSelectedCategory((prev) => (prev === cat.name ? null : cat.name))
                }
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                  flexShrink: 0,
                  width: 78,
                }}
              >
                <div
                  style={{
                    width: 68,
                    height: 68,
                    borderRadius: '50%',
                    overflow: 'hidden',
                    border: active
                      ? '2.5px solid var(--color-primary)'
                      : '1px solid var(--color-border)',
                    padding: 2,
                    background: '#fff',
                  }}
                >
                  <FoodImage
                    src={cat.image}
                    alt={cat.name}
                    style={{ width: '100%', height: '100%', borderRadius: '50%' }}
                  />
                </div>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: active ? 800 : 600,
                    color: active ? 'var(--color-primary)' : 'var(--color-text-primary)',
                    textAlign: 'center',
                  }}
                >
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>
      {/* Order Again (Recently Ordered) */}
      {recentDelivered.length > 0 && (
        <section style={{ marginBottom: 24 }}>
          <div className="section-header">
            <h2 className="section-title">Order again</h2>
          </div>
          <div className="no-scrollbar" style={{ display: 'flex', gap: 12, overflowX: 'auto' }}>
            {recentDelivered.map((ord) => (
              <div
                key={ord.id}
                className="card"
                style={{
                  minWidth: 260,
                  padding: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 13 }}>{ord.cafeName}</div>
                  <div
                    style={{
                      fontSize: 12,
                      color: 'var(--color-text-secondary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      maxWidth: 165,
                    }}
                  >
                    {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>
                    {formatCurrency(ord.bill?.grandTotal)}
                  </div>
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ color: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}
                  onClick={() => handleQuickReorder(ord)}
                >
                  <RotateCcw size={13} /> Reorder
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
      {/* Top picks in your college */}
      {!selectedCategory && activeFilters.length === 0 && (
        <section style={{ marginBottom: 24 }}>
          <div className="section-header">
            <div>
              <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                Top picks in your college <Sparkles size={16} color="var(--color-primary)" />
              </h2>
              <p className="section-subtitle">Highest rated by hostel students this week</p>
            </div>
          </div>
          <div className="no-scrollbar" style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 4 }}>
            {topPicks.map((cafe) => (
              <RestaurantCard key={cafe.id} cafe={cafe} compact />
            ))}
          </div>
        </section>
      )}
      {/* Popular near you & Budget-friendly meals */}
      {!selectedCategory && activeFilters.length === 0 && (
        <>
          <section style={{ marginBottom: 24 }}>
            <div className="section-header">
              <h2 className="section-title">Popular near you</h2>
            </div>
            <div className="no-scrollbar" style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 4 }}>
              {popularCafes.map((cafe) => (
                <RestaurantCard key={cafe.id} cafe={cafe} compact />
              ))}
            </div>
          </section>
          <section style={{ marginBottom: 24 }}>
            <div className="section-header">
              <h2 className="section-title">Budget-friendly meals</h2>
            </div>
            <div className="no-scrollbar" style={{ display: 'flex', gap: 14, overflowX: 'auto', paddingBottom: 4 }}>
              {budgetCafes.map((cafe) => (
                <RestaurantCard key={cafe.id} cafe={cafe} compact />
              ))}
            </div>
          </section>
        </>
      )}
      {/* Filter Chips + Restaurants to Explore */}
      <section>
        <div className="section-header">
          <h2 className="section-title">
            Restaurants to explore ({filteredCafes.length})
          </h2>
        </div>
        <div style={{ marginBottom: 14 }}>
          <FilterChips
            activeFilters={activeFilters}
            onToggleFilter={toggleFilter}
            sortBy={sortBy}
            onOpenSortSheet={() => setSortSheetOpen(true)}
          />
        </div>
        {filteredCafes.length === 0 ? (
          <EmptyState
            title="No campus cafes match your filters"
            description="Try clearing a filter chip or picking another food category."
            actionLabel="Reset Filters"
            onAction={() => {
              setActiveFilters([]);
              setSelectedCategory(null);
              setSortBy('relevance');
            }}
          />
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
              gap: 16,
            }}
          >
            {filteredCafes.slice(0, visibleCount).map((cafe) => (
              <RestaurantCard key={cafe.id} cafe={cafe} />
            ))}
            {loadingMore && (
              <>
                <RestaurantCardSkeleton />
                <RestaurantCardSkeleton />
              </>
            )}
          </div>
        )}
        <div ref={sentinelRef} style={{ height: 24 }} />
      </section>
      {/* Sort & Filter Bottom Sheet */}
      <BottomSheet
        isOpen={sortSheetOpen}
        onClose={() => setSortSheetOpen(false)}
        title="Sort Restaurants"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {['relevance', 'Delivery Time', 'Rating', 'Cost: Low to High'].map((option) => (
            <label
              key={option}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 14px',
                borderRadius: 10,
                border: `1.5px solid ${sortBy === option ? 'var(--color-primary)' : 'var(--color-border)'}`,
                background: sortBy === option ? 'var(--color-primary-light)' : '#fff',
                cursor: 'pointer',
              }}
            >
              <span style={{ fontWeight: 700, textTransform: 'capitalize' }}>{option}</span>
              <input
                type="radio"
                name="sortBy"
                checked={sortBy === option}
                onChange={() => {
                  setSortBy(option);
                  setSortSheetOpen(false);
                }}
                style={{ accentColor: 'var(--color-primary)' }}
              />
            </label>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}