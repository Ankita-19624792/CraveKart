import { useEffect, useState } from 'react';
import { ArrowLeft, PackageOpen, RefreshCw, ShoppingBag, Sparkles, Wand2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import FoodImage from '../../components/common/FoodImage';
import RatingChip from '../../components/food/RatingChip';
import VegMark from '../../components/food/VegMark';
import MoodSelector from '../../components/student/MoodSelector';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { useLocationContext } from '../../context/LocationContext';
import { useToast } from '../../context/ToastContext';
import { discoverApi } from '../../services/api';
import { MOOD_OPTIONS } from '../../services/mockData';
import { formatCurrency } from '../../utils/formatters';

function buildWhyExplanation({ mood, flavour, budget, food }) {
  const moodLabel = MOOD_OPTIONS.find((m) => m.id === mood)?.label || 'current';
  const flavourPart = flavour ? `${flavour.toLowerCase()} flavour notes` : 'balanced campus comfort';
  return `Matched from live campus menus for your ${moodLabel.toLowerCase()} mood because ${food.name} from ${food.cafeName} offers ${flavourPart} within your ${formatCurrency(budget)} budget (${food.rating || 4.5}★ • ~${food.deliveryTime || 15} min delivery).`;
}

export default function SurpriseMePage() {
  const { cafes, claimMysteryBag } = useData();
  const { user, updateUserPreferences } = useAuth();
  const { addItem } = useCart();
  const { selectedAddress, setIsPickerOpen } = useLocationContext();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mood, setMood] = useState(() => user?.preferences?.favouriteMood || 'stressed');
  const [flavour, setFlavour] = useState(null);
  const [diet, setDiet] = useState(() =>
    user?.preferences?.foodType === 'veg'
      ? 'veg'
      : user?.preferences?.foodType === 'non-veg'
        ? 'nonveg'
        : 'both'
  );
  const [budget, setBudget] = useState(() => user?.preferences?.budget || 180);
  const [spinning, setSpinning] = useState(false);
  const [candidates, setCandidates] = useState([]);
  const [pickIdx, setPickIdx] = useState(0);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [mysteryBags, setMysteryBags] = useState([]);
  const [loadingBags, setLoadingBags] = useState(false);
  const [claimingCafeId, setClaimingCafeId] = useState(null);

  useEffect(() => {
    let active = true;
    setLoadingBags(true);
    discoverApi
      .getMysteryBags({
        ...(diet === 'veg' ? { veg: 'true' } : {}),
        budget,
      })
      .then((res) => {
        if (active) setMysteryBags(res.mysteryBags || []);
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Could not load mystery bags', 'error');
      })
      .finally(() => {
        if (active) setLoadingBags(false);
      });
    return () => {
      active = false;
    };
  }, [diet, budget, showToast]);

  const currentPick = candidates.length > 0 ? candidates[pickIdx % candidates.length] : null;

  const triggerSurprise = async () => {
    setSpinning(true);
    try {
      const vegParam = diet === 'veg' ? 'true' : diet === 'nonveg' ? 'false' : undefined;
      const base = { veg: vegParam, maxPrice: budget };
      const fetchFoods = async (params) =>
        (await discoverApi.searchFoods({ ...base, ...params })).foods || [];

      // The flavour the student picked is a hard rule. Only the mood may be relaxed.
      let foods = await fetchFoods({ mood: mood || undefined, flavour: flavour || undefined });
      if (foods.length === 0 && flavour) {
        foods = await fetchFoods({ flavour });
      }

      if (foods.length === 0) {
        showToast(
          `No ${flavour ? `${flavour.toLowerCase()} ` : ''}dishes found for this mood, budget and diet. Try another mood or a bigger budget.`,
          'error'
        );
        setCandidates([]);
        setHasGenerated(false);
        return;
      }

      setCandidates(foods);
      setPickIdx((prev) => {
        if (foods.length <= 1) return 0;
        const next = Math.floor(Math.random() * foods.length);
        return next === prev ? (prev + 1) % foods.length : next;
      });
      setHasGenerated(true);

      // Persist preferences to MongoDB
      if (user) {
        updateUserPreferences({
          favouriteMood: mood || '',
          foodType: diet === 'veg' ? 'veg' : diet === 'nonveg' ? 'non-veg' : 'both',
          budget: Number(budget),
        }).catch(() => {});
      }
    } catch (error) {
      showToast(error.message || 'Could not fetch surprise recommendation', 'error');
    } finally {
      setSpinning(false);
    }
  };

  const handleAddPick = () => {
    if (!currentPick) return;
    const cafeObj = cafes.find((c) => c.id === currentPick.cafeId) || {
      id: currentPick.cafeId,
      name: currentPick.cafeName,
      location: currentPick.cafeLocation,
      deliveryTime: currentPick.deliveryTime || 15,
    };
    const res = addItem(cafeObj, currentPick);
    if (res?.added) {
      showToast(`Added ${currentPick.name} from ${currentPick.cafeName} to cart!`, 'success');
    }
  };

  const handleClaimMystery = async (bag) => {
    if (!selectedAddress) {
      showToast('Please select a hostel delivery address first', 'error');
      setIsPickerOpen(true);
      return;
    }
    setClaimingCafeId(bag.cafeId);
    try {
      const res = await claimMysteryBag({
        cafeId: bag.cafeId,
        veg: diet === 'veg',
        address: selectedAddress,
      });
      if (res.order?.status === 'payment_pending') {
        showToast('Mystery Bag reserved! Complete demo payment to confirm.', 'info');
        navigate(`/student/payment?orderId=${res.order.id}`);
      } else {
        showToast(res.message || 'Mystery Bag claimed!', 'success');
        if (res.order?.id) {
          navigate(`/student/order-confirmed/${res.order.id}`);
        }
      }
    } catch (error) {
      showToast(error.message || 'Could not claim mystery bag', 'error');
    } finally {
      setClaimingCafeId(null);
    }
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
            Live backend recommendations &amp; 40% OFF Campus Mystery Bags
          </div>
        </div>
      </div>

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
          <span>{spinning ? 'Searching Live Menus...' : 'Generate Surprise'}</span>
        </button>
      </div>

      {/* Recommendation Result */}
      {hasGenerated && currentPick && (
        <div
          className="card animate-pop"
          style={{ overflow: 'hidden', border: '1.5px solid var(--color-primary)', marginBottom: 20 }}
        >
          <div style={{ position: 'relative', height: 210 }}>
            <FoodImage
              src={currentPick.image}
              alt={currentPick.name}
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
                  <VegMark isVeg={currentPick.isVeg} size={15} />
                  <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>{currentPick.name}</h2>
                </div>
                <div
                  onClick={() => navigate(`/student/restaurant/${currentPick.cafeId}`)}
                  style={{
                    fontSize: 13,
                    color: 'var(--color-primary)',
                    fontWeight: 700,
                    marginTop: 4,
                    cursor: 'pointer',
                  }}
                >
                  {currentPick.cafeName} • {currentPick.deliveryTime || 15} mins
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 18, fontWeight: 900 }}>
                  {formatCurrency(currentPick.price)}
                </div>
                {currentPick.rating && <RatingChip rating={currentPick.rating} compact />}
              </div>
            </div>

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
                  MongoDB Discover API
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                {buildWhyExplanation({
                  mood,
                  flavour,
                  budget,
                  food: currentPick,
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

      {/* Campus Mystery Bags (40% OFF) */}
      <section>
        <div className="section-header">
          <div>
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <PackageOpen size={18} color="var(--color-primary)" /> Mystery Bags (40% OFF)
            </h2>
            <p className="section-subtitle">
              2 surprise dishes from a campus cafe at 40% off — items reveal upon delivery!
            </p>
          </div>
        </div>

        {loadingBags ? (
          <div className="card" style={{ padding: 16, fontSize: 13, color: 'var(--color-text-secondary)' }}>
            Loading mystery bags...
          </div>
        ) : mysteryBags.length === 0 ? (
          <div className="card" style={{ padding: 16, fontSize: 13, color: 'var(--color-text-secondary)' }}>
            No mystery bags under {formatCurrency(budget)}. Try increasing your budget slider.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12 }}>
            {mysteryBags.map((bag) => (
              <div key={bag.bagId} className="card" style={{ padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <VegMark isVeg={bag.isVeg} size={13} />
                      <strong style={{ fontSize: 15 }}>{bag.cafeName}</strong>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                      {bag.hint}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <strong style={{ fontSize: 17, color: 'var(--color-veg)' }}>
                      {formatCurrency(bag.mysteryPrice)}
                    </strong>
                    <div style={{ fontSize: 11, color: 'var(--color-text-muted)', textDecoration: 'line-through' }}>
                      {formatCurrency(bag.originalPrice)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm btn-block"
                  style={{ marginTop: 12 }}
                  disabled={claimingCafeId === bag.cafeId}
                  onClick={() => handleClaimMystery(bag)}
                >
                  {claimingCafeId === bag.cafeId
                    ? 'Claiming Bag...'
                    : `Claim Mystery Bag • ${bag.discountPercent}% OFF`}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}