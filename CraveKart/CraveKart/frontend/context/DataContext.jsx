import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  cafeApi,
  communityApi,
  discoverApi,
  loyaltyApi,
  orderApi,
  paymentApi,
  resaleApi,
  reviewApi,
  volunteerApi,
} from '../services/api';
import {
  INITIAL_KITCHEN_GALLERIES,
  INITIAL_NOTIFICATIONS,
} from '../services/mockData';
import { connectSocket, disconnectSocket, getSocket } from '../services/socket';
import { createSyncChannel, loadState, saveState } from '../services/storageService';
import { generateOrderId, generateOtp } from '../utils/formatters';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { token, user } = useAuth();
  const { showToast } = useToast();

  const [cafes, setCafes] = useState([]);
  const [orders, setOrders] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [resaleOrders, setResaleOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [hybePoints, setHybePoints] = useState(0);
  const [pointValueInr, setPointValueInr] = useState(1);
  const [completedOrdersCount, setCompletedOrdersCount] = useState(0);
  const [ordersUntilNextCoupon, setOrdersUntilNextCoupon] = useState(10);
  const [hybeTransactions, setHybeTransactions] = useState([]);
  const [rewardCatalog, setRewardCatalog] = useState([]);
  const [driverLocations, setDriverLocations] = useState({});
  const [loadingData, setLoadingData] = useState(false);

  const [notifications, setNotifications] = useState(() =>
    loadState('notifications', INITIAL_NOTIFICATIONS)
  );
  const [volunteerOnline, setVolunteerOnline] = useState(true);
  const [kitchenGalleries, setKitchenGalleries] = useState(() =>
    loadState('kitchen_galleries', INITIAL_KITCHEN_GALLERIES)
  );
  const [verifications, setVerifications] = useState(() => loadState('verifications', {}));
  const [communityMessages, setCommunityMessages] = useState([]);
  const syncRef = useRef(null);

  const persistLocal = useCallback((key, setter, valueOrFn) => {
    setter((prev) => {
      const next = typeof valueOrFn === 'function' ? valueOrFn(prev) : valueOrFn;
      saveState(key, next);
      syncRef.current?.notify(key);
      return next;
    });
  }, []);

  const addNotification = useCallback(
    (notif) => {
      const next = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        read: false,
        createdAt: new Date().toISOString(),
        ...notif,
      };
      persistLocal('notifications', setNotifications, (prev) => [next, ...prev]);
    },
    [persistLocal]
  );

  const markNotificationsRead = useCallback(() => {
    persistLocal('notifications', setNotifications, (prev) =>
      prev.map((n) => ({ ...n, read: true }))
    );
  }, [persistLocal]);

  const refreshLoyalty = useCallback(async () => {
    if (!token) return;
    try {
      const wallet = await loyaltyApi.getWallet(token);
      setHybePoints(wallet.hybePoints || 0);
      setPointValueInr(wallet.pointValueInr || 1);
      setCompletedOrdersCount(wallet.completedOrdersCount || 0);
      setOrdersUntilNextCoupon(wallet.ordersUntilNextCoupon ?? 10);
      setCoupons(wallet.coupons || []);
      setHybeTransactions(wallet.transactions || []);
      setRewardCatalog(wallet.rewardCatalog || []);
    } catch (err) {
      showToast(err.message || 'Could not load Hybe Rewards wallet', 'error');
    }
  }, [token, showToast]);

  const refreshResale = useCallback(async () => {
    if (!token) return;
    try {
      const res = await resaleApi.list(token);
      setResaleOrders(res.listings || []);
    } catch (err) {
      showToast(err.message || 'Could not load Campus Resale listings', 'error');
    }
  }, [token, showToast]);

  const refreshFromBackend = useCallback(async () => {
    setLoadingData(true);
    try {
      const [cafesRes, reviewsRes] = await Promise.all([
        cafeApi.listAll(),
        reviewApi.list(),
      ]);
      setCafes(cafesRes.cafes || []);
      setReviews(reviewsRes.reviews || []);

      if (token) {
        const canFetchVolunteers = user?.role === 'admin' || user?.role === 'volunteer';
        const [ordersRes, volRes, resaleRes, walletRes] = await Promise.all([
          orderApi.list(token),
          canFetchVolunteers ? volunteerApi.list(token) : Promise.resolve({ volunteers: [] }),
          resaleApi.list(token),
          loyaltyApi.getWallet(token),
        ]);
        setOrders(ordersRes.orders || []);
        setVolunteers(volRes.volunteers || []);
        setResaleOrders(resaleRes.listings || []);
        setHybePoints(walletRes.hybePoints || 0);
        setPointValueInr(walletRes.pointValueInr || 1);
        setCompletedOrdersCount(walletRes.completedOrdersCount || 0);
        setOrdersUntilNextCoupon(walletRes.ordersUntilNextCoupon ?? 10);
        setCoupons(walletRes.coupons || []);
        setHybeTransactions(walletRes.transactions || []);
        setRewardCatalog(walletRes.rewardCatalog || []);

        if (user?.role === 'volunteer') {
          const me = (volRes.volunteers || []).find((v) => v.id === user.id);
          if (me) setVolunteerOnline(Boolean(me.isOnline));
        }
      } else {
        setOrders([]);
        setVolunteers([]);
        setResaleOrders([]);
        setCoupons([]);
        setHybePoints(0);
        setHybeTransactions([]);
        setNotifications(INITIAL_NOTIFICATIONS);
        setVerifications({});
        setCommunityMessages([]);
        setKitchenGalleries(INITIAL_KITCHEN_GALLERIES);
      }
    } catch (err) {
      showToast(err.message || 'Could not sync data from server', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [token, user?.id, user?.role, showToast]);

  // Initial backend sync + Socket.IO real-time subscriptions (replaces polling)
  useEffect(() => {
    refreshFromBackend();

    if (!token) {
      disconnectSocket();
      return undefined;
    }

    const socket = connectSocket(token);
    if (!socket) return undefined;

    const handleConnect = () => {
      socket.emit('join:resale');
      if (user?.role === 'cafe' && user?.cafeId) {
        socket.emit('join:cafe', { cafeId: user.cafeId });
      }
    };

    const handleOrderNew = ({ order }) => {
      if (!order) return;
      setOrders((prev) => {
        if (prev.some((o) => o.id === order.id)) {
          return prev.map((o) => (o.id === order.id ? order : o));
        }
        return [order, ...prev];
      });
      if (user?.role === 'cafe' || user?.role === 'admin') {
        addNotification({
          title: `New Order #${order.id}`,
          body: `${order.studentName} ordered from ${order.cafeName}`,
          type: 'order',
        });
      }
    };

    const handleOrderUpdated = ({ order }) => {
      if (!order) return;
      setOrders((prev) => {
        const exists = prev.some((o) => o.id === order.id);
        if (exists) return prev.map((o) => (o.id === order.id ? order : o));
        // A volunteer receives newly ready/accepted orders when status updates
        if (user?.role === 'volunteer' && ['accepted', 'preparing', 'ready'].includes(order.status)) {
          return [order, ...prev];
        }
        return prev;
      });
    };

    const handleResaleNew = ({ listing, pricing }) => {
      if (!listing) return;
      const merged = pricing ? { ...listing, pricing } : listing;
      setResaleOrders((prev) => {
        if (prev.some((l) => l._id === merged._id)) return prev;
        return [merged, ...prev];
      });
      addNotification({
        title: `Flash Resale at ${listing.cafeName}!`,
        body: `Grab cancelled meal for ₹${pricing?.resalePrice || listing.basePrice}`,
        type: 'offer',
      });
    };

    const handleResaleClaimed = ({ listingId }) => {
      if (!listingId) return;
      setResaleOrders((prev) => prev.filter((l) => l._id !== listingId));
    };

    const handleLoyaltyRewarded = (payload) => {
      if (!payload) return;
      if (typeof payload.totalHybePoints === 'number') {
        setHybePoints(payload.totalHybePoints);
      }
      if (typeof payload.completedOrdersCount === 'number') {
        setCompletedOrdersCount(payload.completedOrdersCount);
      }
      if (typeof payload.ordersUntilNextCoupon === 'number') {
        setOrdersUntilNextCoupon(payload.ordersUntilNextCoupon);
      }
      refreshLoyalty();
      addNotification({
        title: `Earned +${payload.pointsEarned} Hybe Points!`,
        body: payload.newCoupon
          ? `Milestone reached! Unlocked ₹100 coupon ${payload.newCoupon.code}.`
          : `Order #${payload.orderId} loyalty points credited.`,
        type: 'reward',
      });
    };

    const handleDriverLocation = (loc) => {
      if (!loc?.orderId) return;
      setDriverLocations((prev) => ({
        ...prev,
        [loc.orderId]: loc,
      }));
    };

    const handleCommunityMessage = (payload) => {
      const incoming = payload?.message || payload;
      if (!incoming?.id) return;
      setCommunityMessages((prev) => {
        if (prev.some((m) => m.id === incoming.id)) return prev;
        return [...prev, incoming];
      });
    };

    if (socket.connected) handleConnect();
    socket.on('connect', handleConnect);
    socket.on('order:new', handleOrderNew);
    socket.on('order:updated', handleOrderUpdated);
    socket.on('resale:new', handleResaleNew);
    socket.on('resale:claimed', handleResaleClaimed);
    socket.on('loyalty:rewarded', handleLoyaltyRewarded);
    socket.on('driver:location', handleDriverLocation);
    socket.on('community:message', handleCommunityMessage);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('order:new', handleOrderNew);
      socket.off('order:updated', handleOrderUpdated);
      socket.off('resale:new', handleResaleNew);
      socket.off('resale:claimed', handleResaleClaimed);
      socket.off('loyalty:rewarded', handleLoyaltyRewarded);
      socket.off('driver:location', handleDriverLocation);
      socket.off('community:message', handleCommunityMessage);
    };
  }, [token, user?.role, user?.cafeId, refreshFromBackend, refreshLoyalty, addNotification]);

  useEffect(() => {
    const channel = createSyncChannel((key) => {
      if (key === 'notifications') setNotifications(loadState('notifications', INITIAL_NOTIFICATIONS));
      if (key === 'kitchen_galleries') setKitchenGalleries(loadState('kitchen_galleries', INITIAL_KITCHEN_GALLERIES));
      if (key === 'verifications') setVerifications(loadState('verifications', {}));
    });
    syncRef.current = channel;
    return () => channel.destroy();
  }, []);

  const emitDriverLocation = useCallback((orderId, lat, lng, heading = 0) => {
    const socket = getSocket();
    if (socket?.connected) {
      socket.emit('driver:location', { orderId, lat, lng, heading });
    }
  }, []);

  const placeOrder = useCallback(
    async ({
      cafe,
      user: orderUser,
      address,
      items,
      bill,
      couponCode,
      paymentMethod,
      paymentMode = 'online',
      cookingInstructions,
      deliveryInstructions,
    }) => {
      if (!token) throw new Error('Please sign in to place an order.');
      const orderId = generateOrderId();
      const otp = generateOtp();
      const payloadOrder = {
        id: orderId,
        cafeId: cafe.id,
        cafeName: cafe.name,
        cafeLocation: cafe.location,
        studentName: orderUser?.name || 'Student',
        studentPhone: orderUser?.phone || '9876543210',
        address,
        items,
        bill,
        couponCode: couponCode || null,
        paymentMethod,
        paymentMode,
        cookingInstructions,
        deliveryInstructions,
        status: paymentMode === 'cod' ? 'placed' : 'payment_pending',
        prepMinutes: cafe.deliveryTime || 15,
        deliveryOtp: otp,
      };

      const res = await orderApi.create(token, {
        orders: [payloadOrder],
        couponCode: couponCode || null,
        pointsToUse: bill?.hybePointsUsed || 0,
      });

      const saved = res.orders?.[0];
      if (!saved) throw new Error('Order could not be saved.');

      setOrders((prev) => [saved, ...prev.filter((o) => o.id !== saved.id)]);
      if (saved.status !== 'payment_pending') {
        if (bill?.hybePointsUsed > 0 || couponCode) {
          await refreshLoyalty();
        }
        addNotification({
          title: `Order #${saved.id} placed!`,
          body: `Sent to ${cafe.name}. Doorstep OTP: ${saved.deliveryOtp}`,
          type: 'order',
        });
      }
      return saved;
    },
    [addNotification, refreshLoyalty, token]
  );

  const simulateMockPayment = useCallback(
    async ({ orderId, outcome, paymentMethod }) => {
      if (!token) throw new Error('Please sign in to complete payment.');
      const res = await paymentApi.simulate(token, { orderId, outcome, paymentMethod });
      if (res?.order) {
        setOrders((prev) => {
          const exists = prev.some((o) => o.id === res.order.id);
          if (exists) return prev.map((o) => (o.id === res.order.id ? res.order : o));
          return [res.order, ...prev];
        });
      }
      if (res?.success && res?.order) {
        await refreshLoyalty();
        addNotification({
          title: `Order #${res.order.id} placed!`,
          body: `Demo payment succeeded for ${res.order.cafeName}. Doorstep OTP: ${res.order.deliveryOtp}`,
          type: 'order',
        });
      }
      return res;
    },
    [addNotification, refreshLoyalty, token]
  );

  const cancelOrder = useCallback(
    async (orderId, reason = 'Cancelled by user') => {
      if (!token) throw new Error('Authentication required.');
      const res = await orderApi.cancel(token, orderId, { cancelReason: reason });
      if (res?.order) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      }
      if (res?.resale?.listing) {
        await refreshResale();
      }
      addNotification({
        title: `Order #${orderId} cancelled`,
        body: res?.resale
          ? 'Order listed on Campus Flash Resale.'
          : 'Refund (if prepaid) will reflect in your CraveKart wallet shortly.',
        type: 'order',
      });
      return res;
    },
    [addNotification, refreshResale, token]
  );

  const updateOrderStatus = useCallback(
    async (orderId, nextStatus, extra = {}) => {
      if (!token) throw new Error('Authentication required.');
      const res = await orderApi.updateStatus(token, orderId, { status: nextStatus, ...extra });
      if (res?.order) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      }
      if (res?.resale?.listing) {
        await refreshResale();
      }
      if (nextStatus === 'delivered') {
        await refreshLoyalty();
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
      return res;
    },
    [addNotification, refreshLoyalty, refreshResale, token]
  );

  const assignVolunteerToOrder = useCallback(
    async (orderId) => {
      if (!token) throw new Error('Authentication required.');
      const res = await orderApi.assignVolunteer(token, orderId);
      if (res?.order) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      }
      return res;
    },
    [token]
  );

  const toggleCafeOnline = useCallback(
    async (cafeId) => {
      if (!token) throw new Error('Authentication required.');
      const res = await cafeApi.toggleOnline(token, cafeId);
      if (res?.cafe) {
        setCafes((prev) => prev.map((c) => (c.id === cafeId ? res.cafe : c)));
      }
      return res;
    },
    [token]
  );

  const addMenuItem = useCallback(
    async (cafeId, itemData) => {
      if (!token) throw new Error('Authentication required.');
      const res = await cafeApi.addMenuItem(token, cafeId, itemData);
      if (res?.cafe) {
        setCafes((prev) => prev.map((c) => (c.id === cafeId ? res.cafe : c)));
      }
      return res?.item;
    },
    [token]
  );

  const updateMenuItem = useCallback(
    async (cafeId, itemId, updates) => {
      if (!token) throw new Error('Authentication required.');
      const res = await cafeApi.updateMenuItem(token, cafeId, itemId, updates);
      if (res?.cafe) {
        setCafes((prev) => prev.map((c) => (c.id === cafeId ? res.cafe : c)));
      }
      return res;
    },
    [token]
  );

  const deleteMenuItem = useCallback(
    async (cafeId, itemId) => {
      if (!token) throw new Error('Authentication required.');
      const res = await cafeApi.deleteMenuItem(token, cafeId, itemId);
      if (res?.cafe) {
        setCafes((prev) => prev.map((c) => (c.id === cafeId ? res.cafe : c)));
      }
      return res;
    },
    [token]
  );

  const submitReview = useCallback(
    async ({ orderId, cafeId, author, hostel, foodRating, deliveryRating, text, photoUrl }) => {
      if (!token) throw new Error('Authentication required.');
      const res = await reviewApi.create(token, {
        orderId,
        cafeId,
        author,
        hostel,
        foodRating,
        deliveryRating,
        text,
        photoUrl,
      });
      if (res?.review) {
        setReviews((prev) => [res.review, ...prev]);
      }
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, reviewed: true } : o)));
      await refreshLoyalty();
      return { newReview: res?.review, bonus: res?.bonus || 10 };
    },
    [refreshLoyalty, token]
  );

  const toggleHelpfulReview = useCallback(
    async (reviewId) => {
      if (!token) throw new Error('Please sign in to mark reviews helpful.');
      const res = await reviewApi.helpful(token, reviewId);
      if (res?.review) {
        setReviews((prev) => prev.map((r) => (r.id === reviewId ? res.review : r)));
      }
      return res;
    },
    [token]
  );

  const replyToReview = useCallback(
    async (reviewId, replyText) => {
      if (!token) throw new Error('Authentication required.');
      const res = await reviewApi.reply(token, reviewId, replyText);
      if (res?.review) {
        setReviews((prev) => prev.map((r) => (r.id === reviewId ? res.review : r)));
      }
      return res;
    },
    [token]
  );

  const redeemHybeReward = useCallback(
    async (reward) => {
      if (!token) return { ok: false, error: 'Please sign in to redeem rewards.' };
      try {
        const res = await loyaltyApi.redeem(token, { rewardId: reward.id });
        await refreshLoyalty();
        return { ok: true, coupon: res.coupon };
      } catch (err) {
        return { ok: false, error: err.message || 'Could not redeem reward.' };
      }
    },
    [refreshLoyalty, token]
  );

  const toggleVolunteerOnline = useCallback(async () => {
    if (!token) throw new Error('Authentication required.');
    const res = await volunteerApi.toggleMyOnline(token);
    if (typeof res?.isOnline === 'boolean') {
      setVolunteerOnline(res.isOnline);
    }
    if (res?.volunteer) {
      setVolunteers((prev) =>
        prev.map((v) => (v.id === res.volunteer.id ? res.volunteer : v))
      );
    }
    return res;
  }, [token]);

  const toggleVolunteerStatusById = useCallback(
    async (volId) => {
      if (!token) throw new Error('Authentication required.');
      const res = await volunteerApi.toggleStatusById(token, volId);
      if (res?.volunteer) {
        setVolunteers((prev) => prev.map((v) => (v.id === volId ? res.volunteer : v)));
      }
      return res;
    },
    [token]
  );

  const listOrderForResale = useCallback(
    async (order, discountPercent = 40, expiryMinutes = 25) => {
      if (!token) throw new Error('Authentication required.');
      const res = await resaleApi.listFromOrder(token, order.id, {
        discountPercent,
        freshnessMinutes: expiryMinutes,
      });
      await refreshResale();
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, listedForResale: true } : o))
      );
      return {
        ...res.listing,
        resalePrice: res.pricing?.resalePrice || res.listing?.basePrice,
      };
    },
    [refreshResale, token]
  );

  const quickBuyResaleOrder = useCallback(
    async (resaleListing, buyerUser, address, paymentMode = 'online') => {
      if (!token) throw new Error('Please sign in to claim a resale meal.');
      const listingId = resaleListing._id || resaleListing.id;
      const res = await resaleApi.claim(token, listingId, {
        address,
        studentName: buyerUser?.name,
        studentPhone: buyerUser?.phone,
        paymentMethod: 'UPI • Campus Resale',
        paymentMode,
      });
      if (res?.order) {
        setOrders((prev) => [res.order, ...prev]);
      }
      setResaleOrders((prev) => prev.filter((l) => (l._id || l.id) !== listingId));
      return res.order;
    },
    [token]
  );

  const claimMysteryBag = useCallback(
    async ({ cafeId, veg, address, paymentMethod = 'UPI', paymentMode = 'online' }) => {
      if (!token) throw new Error('Please sign in to claim a mystery bag.');
      const res = await discoverApi.claimMysteryBag(token, {
        cafeId,
        veg,
        address,
        studentName: user?.name,
        studentPhone: user?.phone,
        paymentMethod,
        paymentMode,
      });
      if (res?.order) {
        setOrders((prev) => [res.order, ...prev]);
      }
      return res;
    },
    [token, user?.name, user?.phone]
  );

  const submitUnboxingVerification = useCallback(
    ({ orderId, photoUrl, receivedQuantities, issueType, notes, refundAmount }) => {
      const hasIssue = issueType !== 'none';
      const record = {
        orderId,
        photoUrl,
        receivedQuantities,
        issueType,
        notes,
        refundAmount: hasIssue ? refundAmount : 0,
        status: hasIssue ? 'refund_requested' : 'verified_ok',
        submittedAt: new Date().toISOString(),
      };
      persistLocal('verifications', setVerifications, (prev) => ({
        ...prev,
        [orderId]: record,
      }));
      addNotification({
        title: hasIssue
          ? `Refund Request Logged (#${orderId})`
          : `Unboxing Verified (#${orderId})`,
        body: hasIssue
          ? `Refund of ₹${refundAmount} is under instant campus verification.`
          : 'Thanks for verifying your meal delivery!',
        type: 'order',
      });
      return record;
    },
    [addNotification, persistLocal]
  );

  const addKitchenPhoto = useCallback(
    (cafeId, url, caption) => {
      const newPhoto = {
        id: `kp-${Date.now()}`,
        url,
        caption: caption?.trim() || 'Fresh kitchen hygiene check',
      };
      persistLocal('kitchen_galleries', setKitchenGalleries, (prev) => {
        const current = prev[cafeId] || { photos: [], updatedAt: new Date().toISOString() };
        return {
          ...prev,
          [cafeId]: {
            updatedAt: new Date().toISOString(),
            photos: [newPhoto, ...current.photos],
          },
        };
      });
      return newPhoto;
    },
    [persistLocal]
  );

  const removeKitchenPhoto = useCallback(
    (cafeId, photoId) => {
      persistLocal('kitchen_galleries', setKitchenGalleries, (prev) => {
        const current = prev[cafeId];
        if (!current) return prev;
        return {
          ...prev,
          [cafeId]: {
            ...current,
            photos: current.photos.filter((p) => p.id !== photoId),
          },
        };
      });
    },
    [persistLocal]
  );

  const loadCommunityMessages = useCallback(
    async (roomId, limit = 50) => {
      if (!token || !roomId) return [];
      const res = await communityApi.listMessages(token, roomId, limit);
      const msgs = res.messages || [];
      setCommunityMessages((prev) => [...prev.filter((m) => m.roomId !== roomId), ...msgs]);
      return msgs;
    },
    [token]
  );

  const sendCommunityMessage = useCallback(
    async (roomId, text) => {
      if (!token) throw new Error('Please sign in to send messages.');
      const res = await communityApi.sendMessage(token, roomId, text);
      if (res?.message) {
        setCommunityMessages((prev) => {
          if (prev.some((m) => m.id === res.message.id)) return prev;
          return [...prev, res.message];
        });
      }
      return res?.message;
    },
    [token]
  );

  return (
    <DataContext.Provider
      value={{
        cafes,
        orders,
        reviews,
        coupons,
        hybePoints,
        pointValueInr,
        hybeTransactions,
        completedOrdersCount,
        ordersUntilNextCoupon,
        rewardCatalog,
        notifications,
        volunteerOnline,
        resaleOrders,
        kitchenGalleries,
        verifications,
        communityMessages,
        volunteers,
        driverLocations,
        loadingData,
        refreshFromBackend,
        refreshLoyalty,
        refreshResale,
        emitDriverLocation,
        placeOrder,
        simulateMockPayment,
        cancelOrder,
        updateOrderStatus,
        assignVolunteerToOrder,
        toggleCafeOnline,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        submitReview,
        toggleHelpfulReview,
        replyToReview,
        redeemHybeReward,
        markNotificationsRead,
        toggleVolunteerOnline,
        toggleVolunteerStatusById,
        listOrderForResale,
        quickBuyResaleOrder,
        claimMysteryBag,
        submitUnboxingVerification,
        addKitchenPhoto,
        removeKitchenPhoto,
        loadCommunityMessages,
        sendCommunityMessage,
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
