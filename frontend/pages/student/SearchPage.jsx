import { useMemo, useState } from 'react';
import { ArrowLeft, Clock, Flame } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import SearchBar from '../../components/common/SearchBar';
import CustomisationSheet from '../../components/food/CustomisationSheet';
import FoodCard from '../../components/food/FoodCard';
import RestaurantCard from '../../components/food/RestaurantCard';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { loadState, saveState } from '../../services/storageService';
const POPULAR_SEARCHES = ['Biryani', 'Cold Coffee', 'Momos', 'Maggi', 'Dosa', 'Pizza', 'Rolls'];
export default function SearchPage() {
  const { cafes } = useData();
  const { addItem, decrementItemById, getItemQuantity } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('restaurants'); // restaurants | dishes
  const [recentSearches, setRecentSearches] = useState(() =>
    loadState('recent_searches', ['Chicken Biryani', 'Cold Coffee'])
  );
  const [customiseTarget, setCustomiseTarget] = useState(null);
  const commitSearch = (term) => {
    const clean = term.trim();
    if (!clean) return;
    setQuery(clean);
    const updated = [clean, ...recentSearches.filter((r) => r !== clean)].slice(0, 6);
    setRecentSearches(updated);
    saveState('recent_searches', updated);
  };
  const trimmed = query.trim().toLowerCase();
  const matchingCafes = useMemo(() => {
    if (!trimmed) return [];
    return cafes.filter(
      (c) =>
        c.name.toLowerCase().includes(trimmed) ||
        c.cuisines.some((cu) => cu.toLowerCase().includes(trimmed)) ||
        c.menu.some((m) => m.name.toLowerCase().includes(trimmed))
    );
  }, [cafes, trimmed]);
  const matchingDishes = useMemo(() => {
    if (!trimmed) return [];
    const results = [];
    cafes.forEach((cafe) => {
      cafe.menu.forEach((item) => {
        if (
          item.name.toLowerCase().includes(trimmed) ||
          item.category.toLowerCase().includes(trimmed) ||
          item.description?.toLowerCase().includes(trimmed)
        ) {
          results.push({ cafe, item });
        }
      });
    });
    return results;
  }, [cafes, trimmed]);
  const handleAddClick = (cafe, item) => {
    const hasCustom = (item.variants?.length || 0) > 0 || (item.addons?.length || 0) > 0;
    if (hasCustom) {
      setCustomiseTarget({ cafe, item });
    } else {
      const res = addItem(cafe, item);
      if (res.added) showToast(`Added ${item.name} to cart`, 'success');
    }
  };
  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 860 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button className="ck-icon-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ArrowLeft size={18} />
        </button>
        <div style={{ flex: 1 }}>
          <SearchBar
            value={query}
            onChange={setQuery}
            autoFocus
            placeholder="Search for campus cafes or dishes..."
          />
        </div>
      </div>
      {!trimmed ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {recentSearches.length > 0 && (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 10,
                }}
              >
                <strong style={{ fontSize: 14 }}>Recent Searches</strong>
                <button
                  className="btn-ghost"
                  style={{ fontSize: 12 }}
                  onClick={() => {
                    setRecentSearches([]);
                    saveState('recent_searches', []);
                  }}
                >
                  Clear
                </button>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    className="ck-chip"
                    onClick={() => commitSearch(term)}
                  >
                    <Clock size={13} color="var(--color-text-muted)" />
                    <span>{term}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <Flame size={16} color="var(--color-primary)" />
              <strong style={{ fontSize: 14 }}>Popular on Campus</strong>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {POPULAR_SEARCHES.map((term) => (
                <button
                  key={term}
                  className="ck-chip"
                  onClick={() => commitSearch(term)}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Live Tabs: Restaurants vs Dishes */}
          <div
            style={{
              display: 'flex',
              gap: 10,
              borderBottom: '1px solid var(--color-border)',
              marginBottom: 16,
            }}
          >
            <button
              onClick={() => setActiveTab('restaurants')}
              style={{
                padding: '10px 14px',
                fontWeight: 800,
                fontSize: 14,
                borderBottom:
                  activeTab === 'restaurants'
                    ? '2.5px solid var(--color-primary)'
                    : '2.5px solid transparent',
                color:
                  activeTab === 'restaurants'
                    ? 'var(--color-primary)'
                    : 'var(--color-text-secondary)',
              }}
            >
              Restaurants ({matchingCafes.length})
            </button>
            <button
              onClick={() => setActiveTab('dishes')}
              style={{
                padding: '10px 14px',
                fontWeight: 800,
                fontSize: 14,
                borderBottom:
                  activeTab === 'dishes'
                    ? '2.5px solid var(--color-primary)'
                    : '2.5px solid transparent',
                color:
                  activeTab === 'dishes'
                    ? 'var(--color-primary)'
                    : 'var(--color-text-secondary)',
              }}
            >
              Dishes ({matchingDishes.length})
            </button>
          </div>
          {activeTab === 'restaurants' ? (
            matchingCafes.length === 0 ? (
              <EmptyState
                title="No restaurants found"
                description={`We couldn't find any campus cafe matching "${query}".`}
              />
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                  gap: 16,
                }}
              >
                {matchingCafes.map((cafe) => (
                  <RestaurantCard key={cafe.id} cafe={cafe} />
                ))}
              </div>
            )
          ) : matchingDishes.length === 0 ? (
            <EmptyState
              title="No dishes found"
              description={`No menu items matched "${query}". Try another keyword.`}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {matchingDishes.map(({ cafe, item }) => (
                <div key={`${cafe.id}_${item.id}`} className="card" style={{ padding: '12px 16px' }}>
                  <div
                    onClick={() => navigate(`/student/restaurant/${cafe.id}`)}
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: 'var(--color-text-secondary)',
                      marginBottom: 4,
                      cursor: 'pointer',
                    }}
                  >
                    By <span style={{ color: 'var(--color-primary)' }}>{cafe.name}</span> •{' '}
                    {cafe.deliveryTime} mins
                  </div>
                  <FoodCard
                    cafe={cafe}
                    item={item}
                    quantity={getItemQuantity(item.id)}
                    onAddClick={(it) => handleAddClick(cafe, it)}
                    onIncrement={(it) => handleAddClick(cafe, it)}
                    onDecrement={(it) => decrementItemById(it.id)}
                  />
                </div>
              ))}
            </div>
          )}
        </>
      )}
      <CustomisationSheet
        isOpen={Boolean(customiseTarget)}
        onClose={() => setCustomiseTarget(null)}
        item={customiseTarget?.item}
        onConfirm={(item, variant, addons) => {
          const res = addItem(customiseTarget.cafe, item, variant, addons);
          setCustomiseTarget(null);
          if (res.added) showToast(`Added ${item.name} to cart`, 'success');
        }}
      />
    </div>
  );
}