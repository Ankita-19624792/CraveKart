export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return `₹${num.toFixed(num % 1 === 0 ? 0 : 2)}`;
}
export function formatTimeAgo(isoString) {
  if (!isoString) return '';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}
export function formatOrderDate(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}
export function generateOrderId() {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `CK-${num}`;
}
export function generateOtp() {
  return String(Math.floor(1000 + Math.random() * 9000));
}
export function calculateItemUnitPrice(item, selectedVariant, selectedAddons = []) {
  const base = selectedVariant ? selectedVariant.price : item.price;
  const addonsTotal = selectedAddons.reduce((sum, addon) => sum + addon.price, 0);
  return base + addonsTotal;
}
export function calculateBillDetails({
  items = [],
  coupon = null,
  useHybePoints = false,
  availableHybePoints = 0,
  volunteerTip = 0,
  deliveryFeeBase = 20,
}) {
  const itemTotal = items.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  if (items.length === 0) {
    return {
      itemTotal: 0,
      deliveryFee: 0,
      platformFee: 0,
      taxes: 0,
      discount: 0,
      hybePointsUsed: 0,
      hybeDiscount: 0,
      volunteerTip: 0,
      grandTotal: 0,
    };
  }
  const freeThreshold = 249;
  let deliveryFee = itemTotal >= freeThreshold ? 0 : deliveryFeeBase;
  const platformFee = 5;
  const isFreeDelivery = coupon?.type === 'free_delivery' || coupon?.discountType === 'free_delivery';
  let discount = 0;
  if (coupon) {
    if (itemTotal >= (coupon.minOrder || 0)) {
      if (coupon.type === 'percent') {
        discount = Math.min(Math.round((itemTotal * coupon.value) / 100), coupon.maxDiscount || 999);
      } else if (coupon.type === 'flat') {
        discount = Math.min(coupon.value, itemTotal);
      } else if (isFreeDelivery) {
        discount = deliveryFee;
        deliveryFee = 0;
      }
    }
  }
  const taxable = isFreeDelivery ? itemTotal : Math.max(0, itemTotal - discount);
  const taxes = Math.round(taxable * 0.05);
  const prePointsBeforeTip = taxable + deliveryFee + platformFee + taxes;
  const prePointsTotal = prePointsBeforeTip + Number(volunteerTip || 0);
  // 1 Hybe Point = ₹1 discount, max 40% of order total (before tip) or ₹50 per order (matches backend)
  let hybePointsUsed = 0;
  let hybeDiscount = 0;
  if (useHybePoints && availableHybePoints > 0) {
    const maxDiscountAllowed = Math.floor(prePointsBeforeTip * 0.4);
    const maxPointsValue = Math.min(Math.floor(availableHybePoints), 50, maxDiscountAllowed, taxable);
    hybeDiscount = Math.max(0, maxPointsValue);
    hybePointsUsed = hybeDiscount;
  }
  const grandTotal = Math.max(0, prePointsTotal - hybeDiscount);
  return {
    itemTotal,
    deliveryFee,
    platformFee,
    taxes,
    discount,
    hybePointsUsed,
    hybeDiscount,
    volunteerTip: Number(volunteerTip || 0),
    grandTotal,
  };
}
export const ORDER_STEPS = [
  { key: 'placed', label: 'Order Placed', desc: 'Waiting for cafe confirmation' },
  { key: 'accepted', label: 'Accepted', desc: 'Cafe has accepted your order' },
  { key: 'preparing', label: 'Preparing', desc: 'Chef is freshly preparing your meal' },
  { key: 'ready', label: 'Ready for Pickup', desc: 'Waiting for campus volunteer pickup' },
  { key: 'picked_up', label: 'Picked Up', desc: 'Volunteer has collected your order' },
  { key: 'on_the_way', label: 'On the Way', desc: 'Heading to your hostel block' },
  { key: 'delivered', label: 'Delivered', desc: 'Enjoy your meal!' },
];