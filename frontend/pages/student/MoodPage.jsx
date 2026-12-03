import { useMemo, useState } from 'react';
import { ArrowLeft, RotateCcw, Sparkles } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import CustomisationSheet from '../../components/food/CustomisationSheet';
import FoodCard from '../../components/food/FoodCard';
import MoodSelector from '../../components/student/MoodSelector';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { inferDishProfile, MOOD_OPTIONS } from '../../services/mockData';
export default function MoodPage() {
  const [searchParams] = useSearchParams();
  const initialMood = searchParams.get('mood') || 'happy';
  const { cafes } = useData();
  const { addItem, decrementItemById, getItemQuantity } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mood, setMood] = useState(initialMood);
  const [flavour, setFlavour] = useState(null);
  const [diet, setDiet] = useState('both');
  const [budget, setBudget] = useState(200);
  const [customiseTarget, setCustomiseTarget] = useState(null);
  const matchedDishes = useMemo(() => {
    const list = [];
    cafes.forEach((cafe) => {
      if (!cafe.isOnline) return;
      cafe.menu.forEach((item) => {
        if (!item.inStock) return;
        if (diet === 'veg' && !item.isVeg) return;
        if (diet === 'nonveg' && item.isVeg) return;
        if (item.price > budget) return;
        const profile = inferDishProfile(item, cafe);
        if (mood && !profile.moods.includes(mood)) return;
        if (flavour && !profile.flavours.includes(flavour)) return;
        list.push({ cafe, item, profile });
      });
    });
    return list.sort((a, b) => (b.item.rating || 4) - (a.item.rating || 4));
  }, [cafes, mood, flavour, diet, budget]);
  const activeMoodObj = MOOD_OPTIONS.find((m) => m.id === mood);
  const handleAddClick = (cafe, item) => {
    const hasCustom = (item.variants?.length || 0) > 0 || (item.addons?.length || 0) > 0;
    if (hasCustom) {
      setCustomiseTarget({ cafe, item });
    } else {
      const res = addItem(cafe, item);
      if (res.added) showToast(`Added ${item.name} from ${cafe.name}`, 'success');
    }
  };
  const handleReset = () => {
    setMood(null);
    setFlavour(null);
    setDiet('both');
    setBudget(250);
  };
  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 860 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="ck-icon-btn" onClick={() => navigate(-1)} aria-label="Back">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
              Pick Your Mood <Sparkles size={18} color="var(--color-primary)" />
            </h1>
            <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
              CraveKart matches campus dishes to how you feel right now
            </div>
          </div>
        </div>
        <button
          className="btn btn-secondary btn-sm"
          onClick={() => navigate('/student/surprise')}
        >
          Try Surprise Me
        </button>
      </div>
      <div className="card" style={{ padding: 18, marginBottom: 18 }}>
        <MoodSelector
          mood={mood}
          onMoodChange={setMood}
          flavour={flavour}
          onFlavourChange={setFlavour}
          diet={diet}
          onDietChange={setDiet}
          budget={budget}
          onBudgetChange={setBudget}
        />
      </div>
      {/* Results Header */}
      <div className="section-header">
        <div>
          <h2 className="section-title">
            {activeMoodObj ? `${activeMoodObj.emoji} ${activeMoodObj.label} Picks` : 'Mood Matches'} (
            {matchedDishes.length})
          </h2>
          <p className="section-subtitle">
            Add from multiple cafes directly into your CraveKart cart
          </p>
        </div>
        <button className="btn-ghost" style={{ fontSize: 12, fontWeight: 700 }} onClick={handleReset}>
          <RotateCcw size={13} /> Not what you wanted? Try again
        </button>
      </div>
      {matchedDishes.length === 0 ? (
        <EmptyState
          title="No dishes match this mood & budget combo"
          description="Try raising your budget slider or clearing the flavour filter."
          actionLabel="Not what you wanted? Try again"
          onAction={handleReset}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {matchedDishes.map(({ cafe, item }) => (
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
                <span style={{ color: 'var(--color-primary)' }}>{cafe.name}</span> • {cafe.deliveryTime} mins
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
    