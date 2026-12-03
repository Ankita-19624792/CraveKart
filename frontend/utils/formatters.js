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
  const distinctCafes = new Set(items.map((l) => l.cafeId).filter(Boolean));
  const restaurantCount = items.length === 0 ? 0 : Math.max(1, distinctCafes.size);
  if (items.length === 0) {
    return {
      itemTotal: 0,
      restaurantCount: 0,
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
  const fullDeliveryFee = deliveryFeeBase * restaurantCount;
  const freeThreshold = 249 * restaurantCount;
  let deliveryFee = itemTotal >= freeThreshold ? 0 : fullDeliveryFee;
  const platformFee = 5;
  let discount = 0;
  if (coupon) {
    if (itemTotal >= (coupon.minOrder || 0)) {
      if (coupon.type === 'percent') {
        discount = Math.min(Math.round((itemTotal * coupon.value) / 100), coupon.maxDiscount || 999);
      } else if (coupon.type === 'flat') {
        discount = Math.min(coupon.value, itemTotal);
      } else if (coupon.type === 'free_delivery') {
        discount = deliveryFee;
        deliveryFee = 0;
      }
    }
  }
  const taxable = Math.max(0, itemTotal - discount);
  const taxes = Math.round(taxable * 0.05);
  const prePointsTotal = taxable + deliveryFee + platformFee + taxes + Number(volunteerTip || 0);
  // 1 Hybe Point = ₹0.50 discount, max 50% of prePointsTotal or 100 pts per order
  // 1 Hybe Point = ₹0.50 discount, max 40% of prePointsTotal or ₹50 per order
  let hybePointsUsed = 0;
  let hybeDiscount = 0;
  if (useHybePoints && availableHybePoints > 0) {
    const maxDiscountAllowed = Math.floor(prePointsTotal * 0.4);
    const maxPointsValue = Math.min(Math.floor(availableHybePoints * 0.5), 50, maxDiscountAllowed);
    hybeDiscount = Math.max(0, maxPointsValue);
    hybePointsUsed = hybeDiscount * 2;
  }
  const grandTotal = Math.max(0, prePointsTotal - hybeDiscount);
  return {
    itemTotal,
    restaurantCount,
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