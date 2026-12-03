import { useEffect, useState } from 'react';
import { ArrowLeft, Clock, Flame, MapPin, ShoppingBag, Zap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import FoodImage from '../../components/common/FoodImage';
import VegMark from '../../components/food/VegMark';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useLocationContext } from '../../context/LocationContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';
function formatCountdown(expiresAt, now) {
  const diff = Math.max(0, new Date(expiresAt).getTime() - now);
  const mins = Math.floor(diff / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}
export default function CancelledOrdersPage() {
  const { resaleOrders, quickBuyResaleOrder } = useData();
  const { user } = useAuth();
  const { selectedAddress, setIsPickerOpen } = useLocationContext();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const available = resaleOrders.filter(
    (r) => r.status === 'available' && new Date(r.expiresAt).getTime() > now
  );
  const handleQuickBuy = (resaleItem) => {
    if (!selectedAddress) {
      showToast('Select a hostel address first', 'error');
      setIsPickerOpen(true);
      return;
    }
    const order = quickBuyResaleOrder(resaleItem, user, selectedAddress);
    showToast(`Quick-bought! Order #${order.id} is ready for pickup.`, 'success');
    navigate(`/student/order-confirmed/${order.id}`);
  };
  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 820 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button className="ck-icon-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
            Cancelled Order Resale <Flame size={18} color="var(--color-primary)" />
            </h1>
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
            Rescue freshly cooked cancelled orders nearby at deep discounts &amp; zero delivery fee
          </div>
        </div>
      </div>
      {available.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No flash resale orders right now"
          description="Whenever a campus order is cancelled before pickup, cafes can list it here at 30%–50% off."
          actionLabel="Browse Regular Menu"
          onAction={() => navigate('/student/home')}
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {available.map((item) => {
            const countdown = formatCountdown(item.expiresAt, now);
            return (
              <div
                key={item.id}
                className="card"
                style={{ overflow: 'hidden', border: '1.5px solid var(--color-border)' }}
              >
                {/* Top urgency strip */}
                <div
                  style={{
                    padding: '8px 16px',
                    background: 'var(--color-primary-light)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <span
                    style={{
                      background: 'var(--color-primary)',
                      color: '#fff',
                      fontWeight: 900,
                      fontSize: 11,
                      padding: '3px 9px',
                      borderRadius: 999,
                    }}
                  >
                    {item.discountPercent}% OFF • FLASH RESALE
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: 12,
                      fontWeight: 800,
                      color: 'var(--color-error)',
                    }}
                  >
                    <Clock size={13} /> Expires in {countdown}
                  </span>
                </div>
                <div style={{ padding: 16 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 12,
                      marginBottom: 10,
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: 16 }}>{item.cafeName}</strong>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          fontSize: 12,
                          color: 'var(--color-text-secondary)',
                          marginTop: 2,
                        }}
                      >
                        <MapPin size={13} color="var(--color-primary)" />
                        <span>
                          {item.cafeLocation} • {item.distance}
                        </span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 19, fontWeight: 900, color: 'var(--color-veg)' }}>
                        {formatCurrency(item.resalePrice)}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          color: 'var(--color-text-muted)',
                          textDecoration: 'line-through',
                        }}
                      >
                        {formatCurrency(item.originalTotal)}
                      </div>
                    </div>
                  </div>
                  <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                    {item.reason}
                  </p>
                  {/* Items included */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                    {item.items.map((dish, idx) => (
                      <div
                        key={dish.lineId || `${dish.itemId}_${idx}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: 8,
                          borderRadius: 8,
                          background: 'var(--color-bg-subtle)',
                        }}
                      >
                        <FoodImage
                          src={dish.image}
                          alt={dish.name}
                          style={{ width: 44, height: 44, borderRadius: 8, flexShrink: 0 }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <VegMark isVeg={dish.isVeg} size={13} />
                            <strong style={{ fontSize: 13 }}>
                              {dish.quantity}× {dish.name}
                            </strong>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    className="btn btn-primary btn-block"
                    onClick={() => handleQuickBuy(item)}
                  >
                    <Zap size={16} />
                    <span>Quick Buy Now • {formatCurrency(item.resalePrice)} (+₹5 platform fee)</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
                