import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { loadState, saveState } from '../services/storageService';
import { calculateBillDetails, calculateItemUnitPrice } from '../utils/formatters';
const CartContext = createContext(null);
const EMPTY_CART = {
  items: [],
  cookingInstructions: '',
  deliveryInstructions: '',
  appliedCoupon: null,
  useHybePoints: false,
  volunteerTip: 0,
};
function normalizeCart(raw) {
  if (!raw || !Array.isArray(raw.items)) return EMPTY_CART;
  const fallbackCafeName = raw.cafeName || 'Campus Cafe';
  const fallbackCafeLocation = raw.cafeLocation || 'Campus Canteen';
  return {
    ...EMPTY_CART,
    ...raw,
    items: raw.items.map((it) => ({
      ...it,
      cafeId: it.cafeId || raw.cafeId || 'cafe-1',
      cafeName: it.cafeName || fallbackCafeName,
      cafeLocation: it.cafeLocation || fallbackCafeLocation,
    })),
  };
}
export function CartProvider({ children }) {
  const [cart, setCart] = useState(() => normalizeCart(loadState('cart', EMPTY_CART)));
  const persistCart = useCallback((updater) => {
    setCart((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveState('cart', next);
      return next;
    });
  }, []);
  const buildLine = (cafe, item, variant = null, addons = [], quantity = 1) => {
    const addonIds = addons
      .map((a) => a.id)
      .sort()
      .join(',');
    const lineId = `${cafe.id}__${item.id}__${variant ? variant.id : 'base'}__${addonIds}`;
    const unitPrice = calculateItemUnitPrice(item, variant, addons);
    return {
      lineId,
      itemId: item.id,
      name: item.name,
      isVeg: item.isVeg,
      variantId: variant ? variant.id : null,
      variantName: variant ? variant.name : null,
      addons,
      addonNames: addons.map((a) => a.name),
      unitPrice,
      quantity,
      image: item.image,
      cafeId: cafe.id,
      cafeName: cafe.name,
      cafeLocation: cafe.location || 'Campus Canteen',
    };
  };
  // Multi-restaurant cart: allows adding dishes from multiple restaurants into the same cart
  const addItem = useCallback(
    (cafe, item, variant = null, addons = [], quantity = 1) => {
      const newLine = buildLine(cafe, item, variant, addons, quantity);
      persistCart((prev) => {
        const existingIdx = prev.items.findIndex((l) => l.lineId === newLine.lineId);
        let nextItems;
        if (existingIdx >= 0) {
          nextItems = prev.items.map((l, idx) =>
            idx === existingIdx ? { ...l, quantity: l.quantity + quantity } : l
          );
        } else {
          nextItems = [...prev.items, newLine];
        }
        return {
          ...prev,
          items: nextItems,
        };
      });
      return { added: true };
    },
    [persistCart]
  );
  const updateLineQuantity = useCallback(
    (lineId, delta) => {
      persistCart((prev) => {
        const nextItems = prev.items
          .map((l) => (l.lineId === lineId ? { ...l, quantity: l.quantity + delta } : l))
          .filter((l) => l.quantity > 0);
        if (nextItems.length === 0) {
          return EMPTY_CART;
        }
        return { ...prev, items: nextItems };
      });
    },
    [persistCart]
  );
  const removeCafeFromCart = useCallback(
    (cafeId) => {
      persistCart((prev) => {
        const nextItems = prev.items.filter((l) => l.cafeId !== cafeId);
        if (nextItems.length === 0) return EMPTY_CART;
        return { ...prev, items: nextItems };
      });
    },
    [persistCart]
  );
  const decrementItemById = useCallback(
    (itemId) => {
      persistCart((prev) => {
        const idx = [...prev.items].reverse().findIndex((l) => l.itemId === itemId);
        if (idx === -1) return prev;
        const realIdx = prev.items.length - 1 - idx;
        const target = prev.items[realIdx];
        let nextItems;
        if (target.quantity <= 1) {
          nextItems = prev.items.filter((_, i) => i !== realIdx);
        } else {
          nextItems = prev.items.map((l, i) =>
            i === realIdx ? { ...l, quantity: l.quantity - 1 } : l
          );
        }
        if (nextItems.length === 0) return EMPTY_CART;
        return { ...prev, items: nextItems };
      });
    },
    [persistCart]
  );
  const getItemQuantity = useCallback(
    (itemId) => {
      return cart.items
        .filter((l) => l.itemId === itemId)
        .reduce((sum, l) => sum + l.quantity, 0);
    },
    [cart.items]
  );
  const setCookingInstructions = useCallback(
    (text) => persistCart((prev) => ({ ...prev, cookingInstructions: text })),
    [persistCart]
  );
  const setDeliveryInstructions = useCallback(
    (text) => persistCart((prev) => ({ ...prev, deliveryInstructions: text })),
    [persistCart]
  );
  const applyCoupon = useCallback(
    (coupon) => persistCart((prev) => ({ ...prev, appliedCoupon: coupon })),
    [persistCart]
  );
  const removeCoupon = useCallback(
    () => persistCart((prev) => ({ ...prev, appliedCoupon: null })),
    [persistCart]
  );
  const setUseHybePoints = useCallback(
    (val) => persistCart((prev) => ({ ...prev, useHybePoints: val })),
    [persistCart]
  );
  const setVolunteerTip = useCallback(
    (amount) => persistCart((prev) => ({ ...prev, volunteerTip: amount })),
    [persistCart]
  );
  const reorderItems = useCallback(
    (cafe, orderItems) => {
      const mapped = orderItems.map((it) => ({
        lineId: it.lineId || `${cafe.id}__${it.itemId}__base__`,
        itemId: it.itemId,
        name: it.name,
        isVeg: it.isVeg,
        variantName: it.variantName || null,
        addonNames: it.addonNames || [],
        addons: [],
        unitPrice: it.unitPrice,
        quantity: it.quantity,
        image: it.image,
        cafeId: cafe.id,
        cafeName: cafe.name,
        cafeLocation: cafe.location || 'Campus Canteen',
      }));
      persistCart((prev) => {
        const nextItems = [...prev.items];
        mapped.forEach((line) => {
          const idx = nextItems.findIndex((l) => l.lineId === line.lineId);
          if (idx >= 0) {
            nextItems[idx] = { ...nextItems[idx], quantity: nextItems[idx].quantity + line.quantity };
          } else {
            nextItems.push(line);
          }
        });
        return {
          ...prev,
          items: nextItems,
        };
      });
    },
    [persistCart]
  );
  const clearCart = useCallback(() => {
    persistCart(EMPTY_CART);
  }, [persistCart]);
  const cartGroups = useMemo(() => {
    const map = new Map();
    cart.items.forEach((line) => {
      const key = line.cafeId || 'unknown';
      if (!map.has(key)) {
        map.set(key, {
          cafeId: key,
          cafeName: line.cafeName || 'Campus Cafe',
          cafeLocation: line.cafeLocation || 'Campus Canteen',
          items: [],
          subtotal: 0,
        });
      }
      const group = map.get(key);
      group.items.push(line);
      group.subtotal += line.unitPrice * line.quantity;
    });
    return Array.from(map.values());
  }, [cart.items]);
  const restaurantCount = cartGroups.length;
  const totalItems = useMemo(
    () => cart.items.reduce((sum, l) => sum + l.quantity, 0),
    [cart.items]
  );
  const getBill = useCallback(
    (availableHybePoints = 0) =>
      calculateBillDetails({
        items: cart.items,
        coupon: cart.appliedCoupon,
        useHybePoints: cart.useHybePoints,
        availableHybePoints,
        volunteerTip: cart.volunteerTip,
      }),
    [cart.items, cart.appliedCoupon, cart.useHybePoints, cart.volunteerTip]
  );
  return (
    <CartContext.Provider
      value={{
        cart,
        cartGroups,
        restaurantCount,
        totalItems,
        addItem,
        updateLineQuantity,
        removeCafeFromCart,
        decrementItemById,
        getItemQuantity,
        setCookingInstructions,
        setDeliveryInstructions,
        applyCoupon,
        removeCoupon,
        setUseHybePoints,
        setVolunteerTip,
        reorderItems,
        clearCart,
        getBill,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}