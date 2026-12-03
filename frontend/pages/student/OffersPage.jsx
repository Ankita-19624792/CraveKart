import { ArrowLeft, Check, Copy, Flame, Tag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
export default function OffersPage() {
  const { coupons, cafes } = useData();
  const { cart, applyCoupon } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const copyCode = (code) => {
    navigator.clipboard?.writeText(code);
    showToast(`Copied ${code}`, 'success');
  };
  const handleApplyToCart = (coupon) => {
    applyCoupon(coupon);
    showToast(`${coupon.code} ready in your cart!`, 'success');
    navigate('/student/cart');
  };
  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 820 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button className="ck-icon-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Campus Offers &amp; Coupons</h1>
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
            Active promo codes &amp; restaurant deals across your college
          </div>
        </div>
      </div>
      {/* Flash Resale Banner */}
      <div
        onClick={() => navigate('/student/resale')}
        style={{
          padding: 16,
          borderRadius: 'var(--radius-card)',
          background: 'linear-gradient(135deg, #FC8019 0%, #E43B4F 100%)',
          color: '#fff',
          marginBottom: 18,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800 }}>
            <Flame size={14} /> CANCELLED ORDER RESALE
          </div>
          <div style={{ fontSize: 16, fontWeight: 800, marginTop: 2 }}>
            Save up to 50% on freshly prepared cancelled orders nearby
          </div>
        </div>
        <span className="btn btn-secondary btn-sm" style={{ color: 'var(--color-primary)', border: 'none' }}>
          View Deals
        </span>
      </div>
      {/* Active Coupons */}
      <h2 className="section-title" style={{ marginBottom: 12 }}>
        Available Coupon Codes ({coupons.length})
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 22 }}>
        {coupons.map((c) => {
          const isApplied = cart.appliedCoupon?.code === c.code;
          return (
            <div
              key={c.code}
              className="card"
              style={{
                padding: 16,
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      background: 'var(--color-primary-light)',
                      color: 'var(--color-primary)',
                      fontWeight: 900,
                      fontSize: 12,
                      padding: '4px 10px',
                      borderRadius: 6,
                      border: '1px dashed var(--color-primary)',
                    }}
                  >
                    {c.code}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{c.expiry}</span>
                </div>
                <div style={{ fontWeight: 800, fontSize: 15, marginTop: 6 }}>{c.title}</div>
                <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>{c.description}</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary btn-sm" onClick={() => copyCode(c.code)}>
                  <Copy size={13} /> Copy
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  disabled={isApplied}
                  onClick={() => handleApplyToCart(c)}
                >
                  {isApplied ? (
                    <>
                      <Check size={13} /> Applied
                    </>
                  ) : (
                    'Apply'
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {/* Cafe-specific offers */}
      <h2 className="section-title" style={{ marginBottom: 12 }}>
        Cafe Offer Deals
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
        {cafes
          .filter((c) => Boolean(c.offerText))
          .map((cafe) => (
            <div
              key={cafe.id}
              className="card"
              style={{ padding: 14, cursor: 'pointer' }}
              onClick={() => navigate(`/student/restaurant/${cafe.id}`)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--color-primary)', fontWeight: 800, fontSize: 12 }}>
                <Tag size={14} /> {cafe.offerText}
              </div>
              <div style={{ fontWeight: 800, fontSize: 15, marginTop: 6 }}>{cafe.name}</div>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                {cafe.cuisines.join(', ')} • {cafe.deliveryTime} mins
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}