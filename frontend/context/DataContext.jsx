import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  INITIAL_CAFES,
  INITIAL_COUPONS,
  INITIAL_HYBE_TRANSACTIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_REVIEWS,
} from '../services/mockData';
import { createSyncChannel, loadState, saveState } from '../services/storageService';
import { generateOrderId, generateOtp } from '../utils/formatters';
const DataContext = createContext(null);
export function DataProvider({ children }) {
  const [cafes, setCafes] = useState(() => loadState('cafes', INITIAL_CAFES));
  const [orders, setOrders] = useState(() => loadState('orders', INITIAL_ORDERS));
  const [reviews, setReviews] = useState(() => loadState('reviews', INITIAL_REVIEWS));
  const [coupons, setCoupons] = useState(() => loadState('coupons', INITIAL_COUPONS));
  const [hybeTransactions, setHybeTransactions] = useState(() =>
    loadState('hybe_tx', INITIAL_HYBE_TRANSACTIONS)
  );
  const [notifications, setNotifications] = useState(() =>
    loadState('notifications', INITIAL_NOTIFICATIONS)
  );
  const [volunteerOnline, setVolunteerOnline] = useState(() =>
    loadState('volunteer_online', true)
  );
  const syncRef = useRef(null);
  useEffect(() => {
    const channel = createSyncChannel((key) => {
      if (key === 'cafes') setCafes(loadState('cafes', INITIAL_CAFES));
      if (key === 'orders') setOrders(loadState('orders', INITIAL_ORDERS));
      if (key === 'reviews') setReviews(loadState('reviews', INITIAL_REVIEWS));
      if (key === 'coupons') setCoupons(loadState('coupons', INITIAL_COUPONS));
      if (key === 'hybe_tx') setHybeTransactions(loadState('hybe_tx', INITIAL_HYBE_TRANSACTIONS));
      if (key === 'notifications') setNotifications(loadState('notifications', INITIAL_NOTIFICATIONS));
      if (key === 'volunteer_online') setVolunteerOnline(loadState('volunteer_online', true));
    });
    syncRef.current = channel;
    return () => channel.destroy();
  }, []);
  const persist = (key, setter, valueOrFn) => {
    setter((prev) => {
      const next = typeof valueOrFn === 'function' ? valueOrFn(prev) : valueOrFn;
      saveState(key, next);
      syncRef.current?.notify(key);
      return next;
    });
  };
  const hybePoints = useMemo(() => {
    const total = hybeTransactions.reduce((sum, tx) => sum + tx.points, 0);
    return Math.max(0, total);
  }, [hybeTransactions]);
  const completedOrdersCount = useMemo(
    () => orders.filter((o) => o.status === 'delivered').length,
    [orders]
  );
  const addNotification = useCallback((notif) => {
    const next = {
      id: `notif-${Date.now()}`,
      read: false,
      createdAt: new Date().toISOString(),
      ...notif,
    };
    persist('notifications', setNotifications, (prev) => [next, ...prev]);
  }, []);
  const markNotificationsRead = useCallback(() => {
    persist('notifications', setNotifications, (prev) =>
      prev.map((n) => ({ ...n, read: true }))
    );
  }, []);
  // Student places order (supports single or multi-restaurant cart by creating one linked order per cafe)
  const placeOrder = useCallback(
    ({ cafe, user, address, items, bill, couponCode, paymentMethod, cookingInstructions, deliveryInstructions, batchId = null, batchOrderIds = null }) => {
      const orderId = generateOrderId();
      const otp = generateOtp();
      const pointsEarned = Math.max(5, Math.floor(bill.grandTotal / 10));
      const newOrder = {
        id: orderId,
        batchId,
        batchOrderIds,
        cafeId: cafe.id,
        cafeName: cafe.name,
        cafeLocation: cafe.location,
        studentId: user?.id || 'stu-1',
        studentName: user?.name || 'Student',
        studentPhone: user?.phone || '9876543210',
        address,
        items,
        bill,
        couponCode: couponCode || null,
        paymentMethod,
        cookingInstructions,
        deliveryInstructions,
        status: 'placed',
        prepMinutes: cafe.deliveryTime || 15,
        deliveryOtp: otp,
        volunteer: null,
        hybePointsEarned: pointsEarned,
        reviewed: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      persist('orders', setOrders, (prev) => [newOrder, ...prev]);
      // Deduct Hybe Points if redeemed
      if (bill.hybePointsUsed > 0) {
        const tx = {
          id: `tx-${Date.now()}`,
          id: `tx-${Date.now()}-${orderId}`,
          title: `Redeemed on Order #${orderId}`,
          points: -bill.hybePointsUsed,
          type: 'spent',
          createdAt: new Date().toISOString(),
        };
        persist('hybe_tx', setHybeTransactions, (prev) => [tx, ...prev]);
      }
      addNotification({
        title: `Order #${orderId} placed!`,
        body: `Sent to ${cafe.name}. Doorstep OTP: ${otp}`,
        type: 'order',
      });
      return newOrder;
    },
    [addNotification]
  );
  const placeMultiOrder = useCallback(
    ({ groups, cafesList, user, address, totalBill, couponCode, paymentMethod, cookingInstructions, deliveryInstructions }) => {
      if (groups.length === 1) {
        const g = groups[0];
        const cafe = cafesList.find((c) => c.id === g.cafeId) || {
          id: g.cafeId,
          name: g.cafeName,
          location: g.cafeLocation,
          deliveryTime: 18,
        };
        const single = placeOrder({
          cafe,
          user,
          address,
          items: g.items,
          bill: totalBill,
          couponCode,
          paymentMethod,
          cookingInstructions,
          deliveryInstructions,
        });
        return [single];
      }
      const batchId = `BATCH-${Date.now().toString().slice(-6)}`;
      const totalItemSum = Math.max(1, totalBill.itemTotal);
      const count = groups.length;
      // Pre-generate IDs so every sub-order knows its sibling order IDs
      const planned = groups.map((g, idx) => {
        const ratio = g.subtotal / totalItemSum;
        const isLast = idx === count - 1;
        const cafe = cafesList.find((c) => c.id === g.cafeId) || {
          id: g.cafeId,
          name: g.cafeName,
          location: g.cafeLocation,
          deliveryTime: 18,
        };
        return {
          id: generateOrderId(),
          otp: generateOtp(),
          cafe,
          items: g.items,
          subtotal: g.subtotal,
          ratio,
          isLast,
        };
      });
      const batchOrderIds = planned.map((p) => p.id);
      let usedDelivery = 0;
      let usedPlatform = 0;
      let usedTaxes = 0;
      let usedDiscount = 0;
      let usedHybePts = 0;
      let usedHybeDisc = 0;
      let usedTip = 0;
      const createdOrders = planned.map((p) => {
        const deliveryFee = p.isLast
          ? totalBill.deliveryFee - usedDelivery
          : Math.round(totalBill.deliveryFee / count);
        const platformFee = p.isLast
          ? totalBill.platformFee - usedPlatform
          : Math.round(totalBill.platformFee / count);
        const taxes = p.isLast ? totalBill.taxes - usedTaxes : Math.round(totalBill.taxes * p.ratio);
        const discount = p.isLast
          ? totalBill.discount - usedDiscount
          : Math.round(totalBill.discount * p.ratio);
        const hybePointsUsed = p.isLast
          ? totalBill.hybePointsUsed - usedHybePts
          : Math.round(totalBill.hybePointsUsed * p.ratio);
        const hybeDiscount = p.isLast
          ? totalBill.hybeDiscount - usedHybeDisc
          : Math.round(totalBill.hybeDiscount * p.ratio);
        const volunteerTip = p.isLast
          ? totalBill.volunteerTip - usedTip
          : Math.round(totalBill.volunteerTip * p.ratio);
        usedDelivery += deliveryFee;
        usedPlatform += platformFee;
        usedTaxes += taxes;
        usedDiscount += discount;
        usedHybePts += hybePointsUsed;
        usedHybeDisc += hybeDiscount;
        usedTip += volunteerTip;
        const grandTotal = Math.max(
          0,
          p.subtotal - discount + deliveryFee + platformFee + taxes + volunteerTip - hybeDiscount
        );
        const subBill = {
          itemTotal: p.subtotal,
          deliveryFee,
          platformFee,
          taxes,
          discount,
          hybePointsUsed,
          hybeDiscount,
          volunteerTip,
          grandTotal,
        };
        return {
          id: p.id,
          batchId,
          batchOrderIds,
          cafeId: p.cafe.id,
          cafeName: p.cafe.name,
          cafeLocation: p.cafe.location,
          studentId: user?.id || 'stu-1',
          studentName: user?.name || 'Student',
          studentPhone: user?.phone || '9876543210',
          address,
          items: p.items,
          bill: subBill,
          couponCode: couponCode || null,
          paymentMethod,
          cookingInstructions,
          deliveryInstructions,
          status: 'placed',
          prepMinutes: p.cafe.deliveryTime || 15,
          deliveryOtp: p.otp,
          volunteer: null,
          hybePointsEarned: Math.max(5, Math.floor(grandTotal / 10)),
          reviewed: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      });
      persist('orders', setOrders, (prev) => [...createdOrders, ...prev]);
      if (totalBill.hybePointsUsed > 0) {
        const tx = {
          id: `tx-${Date.now()}-${batchId}`,
          title: `Redeemed on Multi-Cafe Order (${createdOrders.length} cafes)`,
          points: -totalBill.hybePointsUsed,
          type: 'spent',
          createdAt: new Date().toISOString(),
        };
        persist('hybe_tx', setHybeTransactions, (prev) => [tx, ...prev]);
      }
      addNotification({
        title: `${createdOrders.length} Orders Placed!`,
        body: `Sent to ${createdOrders.map((o) => o.cafeName).join(', ')}.`,
        type: 'order',
      });
      return createdOrders;
    },
    [addNotification, placeOrder]
  );
  // Student cancels order (only allowed before cafe accepts)
  const cancelOrder = useCallback(
    (orderId, reason = 'Cancelled by student') => {
      persist('orders', setOrders, (prev) =>
        prev.map((o) =>
          o.id === orderId && o.status === 'placed'
            ? { ...o, status: 'cancelled', cancelReason: reason, updatedAt: new Date().toISOString() }
            : o
        )
      );
      addNotification({
        title: `Order #${orderId} cancelled`,
        body: 'Refund (if prepaid) will reflect in your CraveKart wallet shortly.',
        type: 'order',
      });
    },
    [addNotification]
  );
  // Cafe updates order status
  const updateOrderStatus = useCallback(
    (orderId, nextStatus, extra = {}) => {
      let targetOrder = null;
      persist('orders', setOrders, (prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o;
          targetOrder = {
            ...o,
            status: nextStatus,
            ...extra,
            updatedAt: new Date().toISOString(),
          };
          return targetOrder;
        })
      );
      if (nextStatus === 'delivered' && targetOrder) {
        const tx = {
          id: `tx-earn-${Date.now()}`,
          title: `Order #${orderId} Reward`,
          points: targetOrder.hybePointsEarned || 15,
          type: 'earned',
          createdAt: new Date().toISOString(),
        };
        persist('hybe_tx', setHybeTransactions, (prev) => [tx, ...prev]);
      }
      const labelMap = {
        accepted: 'Accepted by cafe',
        rejected: 'Rejected by cafe',
        preparing: 'Being prepared',
        ready: 'Ready for pickup',
        picked_up: 'Picked up by volunteer',
        on_the_way: 'On the way to your hostel',
        delivered: 'Delivered! Enjoy your food',
      };
      if (labelMap[nextStatus]) {
        addNotification({
          title: `Order #${orderId}: ${labelMap[nextStatus]}`,
          body: extra.rejectReason ? `Reason: ${extra.rejectReason}` : 'Tap to view live order tracking.',
          type: 'order',
        });
      }
    },
    [addNotification]
  );
  // Volunteer accepts delivery request
  const assignVolunteerToOrder = useCallback(
    (orderId, volunteerUser) => {
      persist('orders', setOrders, (prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                volunteer: {
                  id: volunteerUser?.id || 'vol-1',
                  name: volunteerUser?.name || 'Kabir Patel',
                  phone: volunteerUser?.phone || '9811223344',
                  rating: volunteerUser?.rating || 4.9,
                  vehicle: volunteerUser?.vehicle || 'Campus Cycle',
                },
                updatedAt: new Date().toISOString(),
              }
            : o
        )
      );
    },
    []
  );
  // Cafe owner management
  const toggleCafeOnline = useCallback((cafeId) => {
    persist('cafes', setCafes, (prev) =>
      prev.map((c) => (c.id === cafeId ? { ...c, isOnline: !c.isOnline } : c))
    );
  }, []);
  const addMenuItem = useCallback((cafeId, itemData) => {
    const newItem = {
      id: `item-${Date.now()}`,
      rating: 4.5,
      ratingCount: 1,
      inStock: true,
      availableQty: 20,
      variants: [],
      addons: [],
      ...itemData,
    };
    persist('cafes', setCafes, (prev) =>
      prev.map((c) => (c.id === cafeId ? { ...c, menu: [newItem, ...c.menu] } : c))
    );
    return newItem;
  }, []);
  const updateMenuItem = useCallback((cafeId, itemId, updates) => {
    persist('cafes', setCafes, (prev) =>
      prev.map((c) =>
        c.id === cafeId
          ? {
              ...c,
              menu: c.menu.map((m) => (m.id === itemId ? { ...m, ...updates } : m)),
            }
          : c
      )
    );
  }, []);
  const deleteMenuItem = useCallback((cafeId, itemId) => {
    persist('cafes', setCafes, (prev) =>
      prev.map((c) =>
        c.id === cafeId ? { ...c, menu: c.menu.filter((m) => m.id !== itemId) } : c
      )
    );
  }, []);
  // Reviews
  const submitReview = useCallback(
    ({ orderId, cafeId, author, hostel, foodRating, deliveryRating, text, photoUrl }) => {
      const hasPhoto = Boolean(photoUrl);
      const newReview = {
        id: `rev-${Date.now()}`,
        cafeId,
        orderId,
        author: author || 'Student',
        hostel: hostel || 'Campus Hostel',
        foodRating,
        deliveryRating,
        text,
        photoUrl: photoUrl || '',
        verificationStatus: hasPhoto ? 'verified' : 'unverified',
        helpfulCount: 0,
        createdAt: new Date().toISOString(),
      };
      persist('reviews', setReviews, (prev) => [newReview, ...prev]);
      persist('orders', setOrders, (prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, reviewed: true } : o))
      );
      // Award Hybe Points for reviewing (extra for verified photo review)
      const bonus = hasPhoto ? 25 : 10;
      const tx = {
        id: `tx-rev-${Date.now()}`,
        title: hasPhoto
          ? `Verified Photo Review Bonus (#${orderId})`
          : `Review Bonus (#${orderId})`,
        points: bonus,
        type: 'earned',
        createdAt: new Date().toISOString(),
      };
      persist('hybe_tx', setHybeTransactions, (prev) => [tx, ...prev]);
      return { newReview, bonus };
    },
    []
  );
  const toggleHelpfulReview = useCallback((reviewId) => {
    persist('reviews', setReviews, (prev) =>
      prev.map((r) =>
        r.id === reviewId ? { ...r, helpfulCount: (r.helpfulCount || 0) + 1 } : r
      )
    );
  }, []);
  // Redeem Hybe Reward
  const redeemHybeReward = useCallback(
    (reward) => {
      if (hybePoints < reward.cost) return { ok: false, error: 'Not enough Hybe Points' };
      const tx = {
        id: `tx-redeem-${Date.now()}`,
        title: `Redeemed: ${reward.title}`,
        points: -reward.cost,
        type: 'spent',
        createdAt: new Date().toISOString(),
      };
      persist('hybe_tx', setHybeTransactions, (prev) => [tx, ...prev]);
      // Ensure coupon exists in wallet
      persist('coupons', setCoupons, (prev) => {
        if (prev.some((c) => c.code === reward.couponCode)) return prev;
        return [
          {
            code: reward.couponCode,
            title: reward.title,
            description: reward.description,
            type: 'flat',
            value: reward.couponCode === 'HYBE75' ? 75 : 35,
            minOrder: reward.couponCode === 'HYBE75' ? 299 : 129,
            expiry: 'Unlocked via Hybe Points',
          },
          ...prev,
        ];
      });
      return { ok: true };
    },
    [hybePoints]
  );
  const toggleVolunteerOnline = useCallback(() => {
    persist('volunteer_online', setVolunteerOnline, (prev) => !prev);
  }, []);
  return (
    <DataContext.Provider
      value={{
        cafes,
        orders,
        reviews,
        coupons,
        hybePoints,
        hybeTransactions,
        completedOrdersCount,
        notifications,
        volunteerOnline,
        placeOrder,
        placeMultiOrder,
        cancelOrder,
        updateOrderStatus,
        assignVolunteerToOrder,
        toggleCafeOnline,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        submitReview,
        toggleHelpfulReview,
        redeemHybeReward,
        markNotificationsRead,
        toggleVolunteerOnline,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}
export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}