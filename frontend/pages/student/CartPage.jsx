import { useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  ChevronRight,
  MapPin,
  Plus,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import BottomSheet from '../../components/common/BottomSheet';
import EmptyState from '../../components/common/EmptyState';
import QuantityStepper from '../../components/food/QuantityStepper';
import VegMark from '../../components/food/VegMark';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { useLocationContext } from '../../context/LocationContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';
export default function CartPage() {
  const {
    cart,
    cartGroups,
    restaurantCount,
    totalItems,
    updateLineQuantity,
    removeCafeFromCart,
    setCookingInstructions,
    setDeliveryInstructions,
    applyCoupon,
    removeCoupon,
    setUseHybePoints,
    setVolunteerTip,
    clearCart,
    getBill,
  } = useCart();
  const { coupons, hybePoints } = useData();
  const { selectedAddress, setIsPickerOpen } = useLocationContext();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [couponSheetOpen, setCouponSheetOpen] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const bill = getBill(hybePoints);
  if (cart.items.length === 0) {
    return (
      <div className="page-container mobile-safe-bottom" style={{ maxWidth: 680 }}>
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Looks like you haven't added any hostel cravings yet. Add dishes from one or multiple campus cafes!"
          actionLabel="Browse Campus Cafes"
          onAction={() => navigate('/student/home')}
        />
      </div>
    );
  }
  const handleApplyCouponCode = (codeStr) => {
    const clean = codeStr.trim().toUpperCase();
    const found = coupons.find((c) => c.code === clean);
    if (!found) {
      showToast('Invalid coupon code', 'error');
      return;
    }
    if (bill.itemTotal < (found.minOrder || 0)) {
      showToast(`Add ${formatCurrency(found.minOrder - bill.itemTotal)} more to use ${found.code}`, 'error');
      return;
    }
    applyCoupon(found);
    setCouponSheetOpen(false);
    setCouponInput('');
    showToast(`Coupon ${found.code} applied!`, 'success');
  };
  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 740 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="ck-icon-btn" onClick={() => navigate(-1)} aria-label="Back">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
              {restaurantCount === 1 ? cartGroups[0].cafeName : `Your Multi-Cafe Cart (${restaurantCount})`}
            </h1>
            <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
              {totalItems} {totalItems === 1 ? 'item' : 'items'} across {restaurantCount}{' '}
              {restaurantCount === 1 ? 'restaurant' : 'restaurants'}
            </div>
          </div>
        </div>
        <button
          className="btn-ghost"
          style={{ color: 'var(--color-error)', fontSize: 12, fontWeight: 700 }}
          onClick={() => {
            clearCart();
            showToast('Cart cleared');
          }}
        >
          <Trash2 size={14} /> Clear All
        </button>
      </div>
      {/* Multi-Restaurant Info Banner when 2+ cafes */}
      {restaurantCount > 1 && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 10,
            background: 'var(--color-primary-light)',
            border: '1px dashed var(--color-primary)',
            color: 'var(--color-primary)',
            fontSize: 12,
            fontWeight: 700,
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Store size={16} style={{ flexShrink: 0 }} />
          <span>
            Multi-restaurant order: Each cafe prepares its items separately and generates a tracked campus order at checkout.
          </span>
        </div>
      )}
     {/* Restaurant-grouped Item Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 14 }}>
        {cartGroups.map((group) => (
          <div key={group.cafeId} className="card" style={{ padding: 16 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingBottom: 10,
                borderBottom: '1px solid var(--color-border)',
                marginBottom: 4,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Store size={15} color="var(--color-primary)" />
                  <strong style={{ fontSize: 15 }}>{group.cafeName}</strong>
                </div>
                <div style={{ fontSize: 11, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                  {group.cafeLocation} • Subtotal {formatCurrency(group.subtotal)}
                </div>
              </div>
              {restaurantCount > 1 && (
                <button
                  type="button"
                  className="btn-ghost"
                  style={{ color: 'var(--color-error)', fontSize: 11, fontWeight: 700 }}
                  onClick={() => {
                    removeCafeFromCart(group.cafeId);
                    showToast(`Removed ${group.cafeName} from cart`);
                  }}
                >
                  <Trash2 size={13} /> Remove
                </button>
              )}
            </div>
            {group.items.map((line) => (
              <div
                key={line.lineId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '10px 0',
                  borderBottom: '1px solid var(--color-border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, minWidth: 0, flex: 1 }}>
                  <VegMark isVeg={line.isVeg} size={15} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{line.name}</div>
                    {(line.variantName || (line.addonNames && line.addonNames.length > 0)) && (
                      <div style={{ fontSize: 11, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                        {[line.variantName, ...(line.addonNames || [])].filter(Boolean).join(' • ')}
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <QuantityStepper
                    size="sm"
                    quantity={line.quantity}
                    onIncrement={() => updateLineQuantity(line.lineId, 1)}
                    onDecrement={() => updateLineQuantity(line.lineId, -1)}
                  />
                  <div style={{ minWidth: 56, textAlign: 'right', fontWeight: 800, fontSize: 14 }}>
                    {formatCurrency(line.unitPrice * line.quantity)}
                  </div>
                </div>
              </div>
            ))}
            {/* Add more items shortcut for this restaurant */}
            <button
              type="button"
              onClick={() => navigate(`/student/restaurant/${group.cafeId}`)}
              style={{
                width: '100%',
                paddingTop: 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                color: 'var(--color-primary)',
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Plus size={16} /> Add more from {group.cafeName}
              </span>
              <ChevronRight size={16} />
            </button>
          </div>
        ))}
        {/* Add from another restaurant shortcut */}
        <button
          type="button"
          className="btn btn-secondary btn-block"
          onClick={() => navigate('/student/home')}
          style={{ borderStyle: 'dashed', color: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}
        >
          <Plus size={16} /> Add items from another restaurant
        </button>
      </div>
      {/* Cooking & Delivery Instructions */}
      <div className="card" style={{ padding: 16, marginBottom: 14 }}>
        <div className="form-group">
          <label className="form-label">Cooking Instructions (Optional)</label>
          <input
            className="form-input"
            placeholder="e.g. Less spicy, extra oregano, no onions"
            value={cart.cookingInstructions}
            onChange={(e) => setCookingInstructions(e.target.value)}
          />
        </div>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label className="form-label">Delivery Instructions</label>
          <input
            className="form-input"
            placeholder="e.g. Leave at hostel gate, call on arrival"
            value={cart.deliveryInstructions}
            onChange={(e) => setDeliveryInstructions(e.target.value)}
          />
        </div>
      </div>
      {/* Offers & Coupons */}
      <div className="card" style={{ padding: 16, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Tag size={18} color="var(--color-primary)" />
            <div>
              <strong style={{ fontSize: 14 }}>
                {cart.appliedCoupon
                  ? `${cart.appliedCoupon.code} Applied!`
                  : 'Apply Coupon & Offers'}
              </strong>
              <div style={{ fontSize: 12, color: 'var(--color-veg)' }}>
                {cart.appliedCoupon
                  ? `You saved ${formatCurrency(bill.discount)} on this order`
                  : `${coupons.length} campus coupons available`}
              </div>
            </div>
          </div>
          {cart.appliedCoupon ? (
            <button
              className="btn-ghost"
              style={{ color: 'var(--color-error)', fontWeight: 700, fontSize: 12 }}
              onClick={removeCoupon}
            >
              Remove
            </button>
            ) : (
            <button
              className="btn btn-secondary btn-sm"
              style={{ color: 'var(--color-primary)', borderColor: 'var(--color-primary)' }}
              onClick={() => setCouponSheetOpen(true)}
            >
              View Coupons
            </button>
          )}
        </div>
      </div>
      {/* Hybe Points Toggle */}
      {hybePoints > 0 && (
        <div className="card" style={{ padding: 14, marginBottom: 14 }}>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Award size={20} color="var(--color-primary)" />
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>
                  Use Hybe Points ({hybePoints} pts available)
                </div>
                <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                  Redeem points for instant discount at checkout
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={cart.useHybePoints}
              onChange={(e) => setUseHybePoints(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: 'var(--color-primary)' }}
            />
          </label>
        </div>
      )}
      {/* Optional Volunteer Tip */}
      <div className="card" style={{ padding: 16, marginBottom: 14 }}>
        <strong style={{ fontSize: 14 }}>Tip your Student Volunteer</strong>
        <p style={{ margin: '4px 0 10px', fontSize: 12, color: 'var(--color-text-secondary)' }}>
          100% of your tip goes directly to the campus volunteer delivering your meal.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[0, 10, 20, 30, 50].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => setVolunteerTip(amt)}
              className={`ck-chip ${cart.volunteerTip === amt ? 'ck-chip--active' : ''}`}
            >
              {amt === 0 ? 'No tip' : `₹${amt}`}
            </button>
          ))}
        </div>
      </div>
      {/* Bill Details */}
      <div className="card" style={{ padding: 16, marginBottom: 14 }}>
        <strong style={{ fontSize: 15, display: 'block', marginBottom: 10 }}>Bill Details</strong>
        <BillRow label="Item Total" value={formatCurrency(bill.itemTotal)} />
        <BillRow
          label={
            restaurantCount > 1
              ? `Campus Delivery Fee (${restaurantCount} restaurants)`
              : 'Campus Delivery Fee'
          }
          value={bill.deliveryFee === 0 ? 'FREE' : formatCurrency(bill.deliveryFee)}
          highlight={bill.deliveryFee === 0}
        />
        <BillRow label="Platform Fee" value={formatCurrency(bill.platformFee)} />
        <BillRow label="GST & Restaurant Charges" value={formatCurrency(bill.taxes)} />
        {bill.discount > 0 && (
          <BillRow
            label={`Coupon (${cart.appliedCoupon?.code})`}
            value={`-${formatCurrency(bill.discount)}`}
            highlight
          />
        )}
        {bill.hybeDiscount > 0 && (
          <BillRow
            label={`Hybe Points (${bill.hybePointsUsed} pts)`}
            value={`-${formatCurrency(bill.hybeDiscount)}`}
            highlight
          />
        )}
        {bill.volunteerTip > 0 && (
          <BillRow label="Volunteer Tip" value={formatCurrency(bill.volunteerTip)} />
        )}
        <div
          style={{
            borderTop: '1.5px solid var(--color-border)',
            marginTop: 10,
            paddingTop: 10,
            display: 'flex',
            justifyContent: 'space-between',
            fontWeight: 900,
            fontSize: 16,
          }}
        >
          <span>To Pay</span>
          <span>{formatCurrency(bill.grandTotal)}</span>
        </div>
      </div>
      {/* Delivery Address Selector */}
      <div className="card" style={{ padding: 16, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <MapPin size={18} color="var(--color-primary)" style={{ marginTop: 2 }} />
            <div>
              <strong style={{ fontSize: 14 }}>
                Delivering to {selectedAddress?.label || 'Hostel'}
              </strong>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                {selectedAddress
                  ? `${selectedAddress.hostel}, ${selectedAddress.block}, ${selectedAddress.room}`
                  : 'Select an address'}
              </div>
            </div>
          </div>
          <button
            className="btn-ghost"
            style={{ fontSize: 12, fontWeight: 800 }}
            onClick={() => setIsPickerOpen(true)}
          >
            Change
          </button>
        </div>
      </div>
      {/* Cancellation Policy Note */}
      <div
        style={{
          padding: 12,
          borderRadius: 10,
          background: 'var(--color-bg-surface)',
          border: '1px solid var(--color-border)',
          fontSize: 12,
          color: 'var(--color-text-secondary)',
          marginBottom: 18,
        }}
      >
        <strong>Cancellation Policy:</strong> Orders can be cancelled free of charge before the
        cafe accepts. Once preparation begins, cancellation is unavailable to prevent food waste.
      </div>
      <button
        className="btn btn-primary btn-lg btn-block"
        onClick={() => {
          if (!selectedAddress) {
            showToast('Please select a delivery address', 'error');
            setIsPickerOpen(true);
            return;
          }
          navigate('/student/payment');
        }}
      >
        Proceed to Pay • {formatCurrency(bill.grandTotal)}
      </button>
      {/* Coupons Bottom Sheet */}
      <BottomSheet
        isOpen={couponSheetOpen}
        onClose={() => setCouponSheetOpen(false)}
        title="Available Coupons"
      >
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <input
            className="form-input"
            placeholder="Enter coupon code (e.g. CRAVE40)"
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value)}
          />
          <button
            className="btn btn-primary"
            onClick={() => handleApplyCouponCode(couponInput)}
          >
            Apply
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {coupons.map((c) => {
            const eligible = bill.itemTotal >= (c.minOrder || 0);
            const applied = cart.appliedCoupon?.code === c.code;
            return (
              <div
                key={c.code}
                className="card"
                style={{
                  padding: 14,
                  opacity: eligible ? 1 : 0.6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
                  <button
                    className="btn btn-sm btn-primary"
                    disabled={!eligible || applied}
                    onClick={() => handleApplyCouponCode(c.code)}
                  >
                    {applied ? (
                      <>
                        <Check size={13} /> Applied
                      </>
                    ) : (
                      'Apply'
                    )}
                  </button>
                </div>
                <div style={{ fontWeight: 700, fontSize: 14, marginTop: 8 }}>{c.title}</div>
                <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                  {c.description}
                </div>
              </div>
            );
          })}
        </div>
      </BottomSheet>
    </div>
  );
}
function BillRow({ label, value, highlight = false }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: 13,
        marginBottom: 8,
        color: highlight ? 'var(--color-veg)' : 'var(--color-text-secondary)',
        fontWeight: highlight ? 700 : 500,
      }}
    >
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}