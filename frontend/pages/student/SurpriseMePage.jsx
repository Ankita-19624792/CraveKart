import { useMemo, useState } from 'react';
import { ArrowLeft, RefreshCw, ShoppingBag, Sparkles, Wand2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import FoodImage from '../../components/common/FoodImage';
import RatingChip from '../../components/food/RatingChip';
import VegMark from '../../components/food/VegMark';
import MoodSelector from '../../components/student/MoodSelector';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { inferDishProfile, MOOD_OPTIONS } from '../../services/mockData';
import { formatCurrency } from '../../utils/formatters';
function buildWhyExplanation({ mood, flavour, budget, cafe, item }) {
  const moodLabel = MOOD_OPTIONS.find((m) => m.id === mood)?.label || 'current';
  const flavourPart = flavour ? `${flavour.toLowerCase()} flavour notes` : 'balanced campus comfort';
  return `Chosen for your ${moodLabel.toLowerCase()} mood because ${item.name} from ${cafe.name} delivers ${flavourPart} within your ${formatCurrency(budget)} budget, with a ${item.rating || 4.5}★ student rating and ~${cafe.deliveryTime} min campus delivery.`;
}
export default function SurpriseMePage() {
  const { cafes } = useData();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mood, setMood] = useState('stressed');
  const [flavour, setFlavour] = useState(null);
  const [diet, setDiet] = useState('both');
  const [budget, setBudget] = useState(180);
  const [spinning, setSpinning] = useState(false);
  const [pickIdx, setPickIdx] = useState(0);
  const [hasGenerated, setHasGenerated] = useState(false);
  const candidates = useMemo(() => {
    const matches = [];
    const fallback = [];
    cafes.forEach((cafe) => {
      if (!cafe.isOnline) return;
      cafe.menu.forEach((item) => {
        if (!item.inStock) return;
        if (diet === 'veg' && !item.isVeg) return;
        if (diet === 'nonveg' && item.isVeg) return;
        if (item.price <= budget) fallback.push({ cafe, item });
        else return;
        const profile = inferDishProfile(item, cafe);
        if (mood && !profile.moods.includes(mood)) return;
        if (flavour && !profile.flavours.includes(flavour)) return;
        matches.push({ cafe, item });
      });
    });
    return matches.length > 0 ? matches : fallback;
  }, [cafes, mood, flavour, diet, budget]);
  const currentPick =
    candidates.length > 0 ? candidates[pickIdx % candidates.length] : null;
  const triggerSurprise = () => {
    if (candidates.length === 0) {
      showToast('No dishes found under this budget/diet. Increase budget slightly!', 'error');
      return;
    }
    setSpinning(true);
    setTimeout(() => {
      setPickIdx((prev) => {
        if (candidates.length <= 1) return 0;
        const next = Math.floor(Math.random() * candidates.length);
        return next === prev ? (prev + 1) % candidates.length : next;
      });
      setHasGenerated(true);
      setSpinning(false);
    }, 550);
  };
  const handleAddPick = () => {
    if (!currentPick) return;
    addItem(currentPick.cafe, currentPick.item);
    showToast(`Added ${currentPick.item.name} from ${currentPick.cafe.name} to cart!`, 'success');
  };
  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 820 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button className="ck-icon-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
            Surprise Me <Wand2 size={18} color="var(--color-primary)" />
          </h1>
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
            Can&apos;t decide? Let CraveKart pick the perfect campus meal for your mood
          </div>
        </div>
      </div>
      {/* Reused selectors from Section C */}
      <div className="card" style={{ padding: 18, marginBottom: 16 }}>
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
        <button
          type="button"
          className="btn btn-primary btn-lg btn-block"
          style={{ marginTop: 18 }}
          disabled={spinning}
          onClick={triggerSurprise}
        >
          <Sparkles size={18} />
          <span>{spinning ? 'Finding Your Craving...' : 'Generate Surprise'}</span>
        </button>
      </div>
      {/* Recommendation Result */}
      {hasGenerated && currentPick && (
        <div className="card animate-pop" style={{ overflow: 'hidden', border: '1.5px solid var(--color-primary)' }}>
          <div style={{ position: 'relative', height: 210 }}>
            <FoodImage
              src={currentPick.item.image}
              alt={currentPick.item.name}
              style={{ width: '100%', height: '100%' }}
            />
            <span
              style={{
                position: 'absolute',
                top: 12,
                left: 12,
                background: 'var(--color-primary)',
                color: '#fff',
                fontWeight: 800,
                fontSize: 11,
                padding: '5px 10px',
                borderRadius: 999,
              }}
            >
              SURPRISE PICK FOR YOU
            </span>
          </div>
          <div style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <VegMark isVeg={currentPick.item.isVeg} size={15} />
                  <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>{currentPick.item.name}</h2>
                </div>
                <div
                  onClick={() => navigate(`/student/restaurant/${currentPick.cafe.id}`)}
                  style={{
                    fontSize: 13,
                    color: 'var(--color-primary)',
                    fontWeight: 700,
                    marginTop: 4,
                    cursor: 'pointer',
                  }}
                >
                  {currentPick.cafe.name} • {currentPick.cafe.deliveryTime} mins
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 18, fontWeight: 900 }}>
                  {formatCurrency(currentPick.item.price)}
                </div>
                {currentPick.item.rating && <RatingChip rating={currentPick.item.rating} compact />}
              </div>
            </div>
            {/* "Why this food?" explanation panel (backend/AI simulated preview) */}
            <div
              style={{
                marginTop: 14,
                padding: 12,
                borderRadius: 10,
                background: 'var(--color-bg-subtle)',
                border: '1px solid var(--color-border)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 4,
                }}
              >
                <strong style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Sparkles size={14} color="var(--color-primary)" /> Why this food?
                </strong>
                <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--color-text-muted)' }}>
                  AI Match Preview
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                {buildWhyExplanation({
                  mood,
                  flavour,
                  budget,
                  cafe: currentPick.cafe,
                  item: currentPick.item,
                })}
              </p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr', gap: 10, marginTop: 16 }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={spinning}
                onClick={triggerSurprise}
              >
                <RefreshCw size={15} /> Regenerate
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAddPick}
              >
                <ShoppingBag size={15} /> Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}