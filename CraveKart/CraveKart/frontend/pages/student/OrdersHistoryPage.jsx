import { useState } from 'react';
import { ClipboardList, CreditCard, Navigation, RotateCcw, ShieldCheck, Star } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import ReviewModal from '../../components/student/ReviewModal';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatOrderDate } from '../../utils/formatters';
export default function OrdersHistoryPage() {
  const { orders, cafes } = useData();
  const { reorderItems } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [reviewOrder, setReviewOrder] = useState(null);
  const handleReorder = (order) => {
    const cafe = cafes.find((c) => c.id === order.cafeId);
    if (!cafe) return;
    const res = reorderItems(cafe, order.items, () => navigate('/student/cart'));
    if (res?.added) {
      showToast(`Added items from ${cafe.name} to cart`, 'success');
      navigate('/student/cart');
    }
  };
  if (orders.length === 0) {
    return (
      <div className="page-container mobile-safe-bottom" style={{ maxWidth: 740 }}>
        <EmptyState
          icon={ClipboardList}
          title="No orders yet"
          description="Your campus food orders will appear here once you place your first order."
          actionLabel="Explore Campus Cafes"
          onAction={() => navigate('/student/home')}
        />
      </div>
    );
  }
  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 760 }}>
      <h1 className="section-title" style={{ marginBottom: 16 }}>
        My Orders ({orders.length})
      </h1>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {orders.map((order) => {
          const isPaymentPending = order.status === 'payment_pending';
          const isActive =
            !isPaymentPending && !['delivered', 'cancelled', 'rejected'].includes(order.status);
          return (
            <div key={order.id} className="card" style={{ padding: 16 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 10,
                  marginBottom: 10,
                }}
              >
                <div>
                  <strong style={{ fontSize: 16 }}>{order.cafeName}</strong>
                  <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
                    #{order.id} • {formatOrderDate(order.createdAt)}
                  </div>
                </div>
                <span
                  className="pill"
                  style={{
                    background: isPaymentPending
                      ? order.paymentStatus === 'FAILED'
                        ? 'var(--color-error-bg)'
                        : '#FFF7ED'
                      : isActive
                        ? 'var(--color-primary-light)'
                        : order.status === 'delivered'
                          ? 'var(--color-veg-bg)'
                          : 'var(--color-error-bg)',
                    color: isPaymentPending
                      ? order.paymentStatus === 'FAILED'
                        ? 'var(--color-error)'
                        : '#9A3412'
                      : isActive
                        ? 'var(--color-primary)'
                        : order.status === 'delivered'
                          ? 'var(--color-veg)'
                          : 'var(--color-error)',
                    textTransform: 'capitalize',
                  }}
                >
                  {isPaymentPending
                    ? order.paymentStatus === 'FAILED'
                      ? 'Payment Failed'
                      : 'Payment Pending'
                    : order.status.replace('_', ' ')}
                </span>
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: 'var(--color-text-primary)',
                  padding: '8px 0',
                  borderTop: '1px dashed var(--color-border)',
                  borderBottom: '1px dashed var(--color-border)',
                  marginBottom: 12,
                }}
              >
                {order.items.map((it) => `${it.quantity}× ${it.name}`).join(', ')}
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>
                    {formatCurrency(order.bill?.grandTotal)}
                  </div>
                  {order.hybePointsEarned > 0 && order.status === 'delivered' && (
                    <div style={{ fontSize: 11, color: 'var(--color-veg)', fontWeight: 700 }}>
                      +{order.hybePointsEarned} Hybe Points earned
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {isPaymentPending ? (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => navigate(`/student/payment?orderId=${order.id}`)}
                    >
                      <CreditCard size={14} /> Retry Payment
                    </button>
                  ) : isActive ? (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => navigate(`/student/track/${order.id}`)}
                    >
                      <Navigation size={14} /> Track Live
                    </button>
                  ) : (
                    <>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => navigate(`/student/track/${order.id}`)}
                      >
                        Details
                      </button>
                      {order.status === 'delivered' && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => navigate(`/student/verify/${order.id}`)}
                        >
                          <ShieldCheck size={14} /> Verify / Refund
                        </button>
                      )}
                      {order.status === 'delivered' && !order.reviewed && (
                        <button
                          className="btn btn-success btn-sm"
                          onClick={() => setReviewOrder(order)}
                        >
                          <Star size={14} /> Rate
                        </button>
                      )}
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => handleReorder(order)}
                      >
                        <RotateCcw size={14} /> Reorder
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <ReviewModal
        isOpen={Boolean(reviewOrder)}
        onClose={() => setReviewOrder(null)}
        order={reviewOrder}
      />
    </div>
  );
}