import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Modal from '../components/common/Modal';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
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
  if (!raw || !Array.isArray(raw.items) || raw.items.length === 0) return EMPTY_CART;
  const fallbackCafeName = raw.cafeName || 'Campus Cafe';
  const fallbackCafeLocation = raw.cafeLocation || 'Campus Canteen';
  const normalized = raw.items.map((it) => ({
    ...it,
    cafeId: it.cafeId || raw.cafeId || 'cafe-1',
    cafeName: it.cafeName || fallbackCafeName,
    cafeLocation: it.cafeLocation || fallbackCafeLocation,
  }));
  const primaryCafeId = normalized[0].cafeId;
  return {
    ...EMPTY_CART,
    ...raw,
    // Enforce single-cafe cart even if older multi-cafe data existed in localStorage
    items: normalized.filter((it) => it.cafeId === primaryCafeId),
  };
}

export function CartProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [cart, setCart] = useState(() => normalizeCart(loadState('cart', EMPTY_CART)));
  const [pendingReplace, setPendingReplace] = useState(null);
  const cartRef = useRef(cart);
  cartRef.current = cart;
  const { showToast } = useToast();

  // Clear in-memory cart state whenever the user logs out
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setCart(EMPTY_CART);
      setPendingReplace(null);
    }
  }, [isAuthenticated, user]);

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

  // Single-cafe cart: only items from one cafe can be in the cart at a time
  const addItem = useCallback(
    (cafe, item, variant = null, addons = [], quantity = 1) => {
      const newLine = buildLine(cafe, item, variant, addons, quantity);
      const currentItems = cartRef.current.items;
      if (currentItems.length > 0 && currentItems[0].cafeId !== cafe.id) {
        setPendingReplace({
          newCafe: cafe,
          lines: [newLine],
          label: item.name,
        });
        return { added: false, conflict: true };
      }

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
    (cafe, orderItems, onReplaced = null) => {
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
      const currentItems = cartRef.current.items;
      if (currentItems.length > 0 && currentItems[0].cafeId !== cafe.id) {
        setPendingReplace({
          newCafe: cafe,
          lines: mapped,
          label: 'items',
          onSuccess: onReplaced,
        });
        return { added: false, conflict: true };
      }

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
      return { added: true };
    },
    [persistCart]
  );

  const clearCart = useCallback(() => {
    persistCart(EMPTY_CART);
  }, [persistCart]);

  const activeCafe = useMemo(() => {
    if (cart.items.length === 0) return null;
    const first = cart.items[0];
    return {
      id: first.cafeId,
      name: first.cafeName || 'Campus Cafe',
      location: first.cafeLocation || 'Campus Canteen',
    };
  }, [cart.items]);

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

  const handleConfirmReplace = () => {
    if (!pendingReplace) return;
    persistCart({
      ...EMPTY_CART,
      items: pendingReplace.lines,
    });
    showToast(
      `Replaced cart with ${pendingReplace.label} from ${pendingReplace.newCafe.name}`,
      'success'
    );
    const cb = pendingReplace.onSuccess;
    setPendingReplace(null);
    if (typeof cb === 'function') cb();
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        activeCafe,
        totalItems,
        addItem,
        updateLineQuantity,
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
      <Modal
        isOpen={Boolean(pendingReplace)}
        onClose={() => setPendingReplace(null)}
        title="Replace cart items?"
        maxWidth={400}
      >
        <p style={{ margin: '0 0 18px', fontSize: 13, lineHeight: 1.5, color: 'var(--color-text-secondary)' }}>
          Your cart currently has items from <strong>{activeCafe?.name || 'another cafe'}</strong>.
          You can only order from one cafe at a time. Discard your current cart and add from{' '}
          <strong>{pendingReplace?.newCafe?.name}</strong>?
        </p>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ flex: 1 }}
            onClick={() => setPendingReplace(null)}
          >
            No, Keep Current
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={handleConfirmReplace}
          >
            Yes, Replace Cart
          </button>
        </div>
      </Modal>
    </CartContext.Provider>
  );
}
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}