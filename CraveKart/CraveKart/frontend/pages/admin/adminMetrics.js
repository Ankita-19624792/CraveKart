import { Bike, ClipboardList, LayoutDashboard, Store } from 'lucide-react';

export const ACTIVE_ORDER_STATUSES = [
  'placed',
  'accepted',
  'preparing',
  'ready',
  'picked_up',
  'on_the_way',
];

export function isLiveOrder(order) {
  return ACTIVE_ORDER_STATUSES.includes(order.status);
}

export function getAdminSidebarItems({ liveOrdersCount = 0, activeVolunteersCount = 0 } = {}) {
  return [
    { path: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
    { path: '/admin/orders', label: 'All Orders', icon: ClipboardList, badge: liveOrdersCount },
    { path: '/admin/volunteers', label: 'Volunteers', icon: Bike, badge: activeVolunteersCount },
    { path: '/admin/cafes', label: 'Restaurants', icon: Store },
  ];
}

export function computeRestaurantStats(cafes, orders) {
  const statsMap = new Map();
  cafes.forEach((cafe) => {
    statsMap.set(cafe.id, {
      cafe,
      totalOrders: 0,
      liveOrders: 0,
      deliveredOrders: 0,
      revenue: 0,
    });
  });

  orders.forEach((ord) => {
    const entry = statsMap.get(ord.cafeId);
    if (!entry) return;
    entry.totalOrders += 1;
    if (isLiveOrder(ord)) entry.liveOrders += 1;
    if (ord.status === 'delivered') entry.deliveredOrders += 1;
    if (!['cancelled', 'rejected'].includes(ord.status)) {
      entry.revenue += ord.bill?.grandTotal || ord.bill?.itemTotal || 0;
    }
  });

  return Array.from(statsMap.values()).sort(
    (a, b) => b.totalOrders - a.totalOrders || b.revenue - a.revenue
  );
}
