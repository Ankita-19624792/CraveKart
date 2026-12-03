import { CheckCircle2, Clock, Navigation } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { formatCurrency } from '../../utils/formatters';
export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const { orders } = useData();
  const navigate = useNavigate();
  const order = orders.find((o) => o.id === orderId);
  const batchOrders =
    order?.batchOrderIds?.length > 1
      ? orders.filter((o) => order.batchOrderIds.includes(o.id))
      : order
        ? [order]
        : [];
  const isMulti = batchOrders.length > 1;
  const totalPaid = batchOrders.reduce((s, o) => s + (o.bill?.grandTotal || 0), 0);
  return (
    <div
      className="page-container mobile-safe-bottom"
      style={{
        maxWidth: 560,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        paddingTop: 32,
      }}
    >
      <div className="card animate-pop" style={{ width: '100%', padding: 28, textAlign: 'center' }}>
        <div
          style={{
            width: 74,
            height: 74,
            borderRadius: '50%',
            background: 'var(--color-veg-bg)',
            color: 'var(--color-veg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          <CheckCircle2 size={42} />
        </div>
        <h1 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 800 }}>
          {isMulti ? `${batchOrders.length} Orders Confirmed!` : 'Order Confirmed!'}
        </h1>
        <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--color-text-secondary)' }}>
          Your order <strong>#{orderId}</strong> has been sent to{' '}
          <strong>{order?.cafeName || 'the cafe'}</strong>.
          {isMulti
            ? `Your multi-restaurant checkout (${formatCurrency(totalPaid)}) has been dispatched to ${batchOrders.length} campus cafes.`
            : (
              <>
                Your order <strong>#{orderId}</strong> has been sent to{' '}
                <strong>{order?.cafeName || 'the cafe'}</strong>.
              </>
            )}
        </p>
        {batchOrders.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
            {batchOrders.map((ord) => (
              <div
                key={ord.id}
                style={{
                  background: 'var(--color-bg-subtle)',
                  borderRadius: 12,
                  padding: 14,
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  border: '1px solid var(--color-border)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 14 }}>{ord.cafeName}</strong>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                    #{ord.id}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>Amount</span>
                  <strong>{formatCurrency(ord.bill?.grandTotal)}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>Est. Arrival</span>
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={14} color="var(--color-primary)" /> {ord.prepMinutes + 5} mins
                  </strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--color-text-secondary)' }}>Doorstep OTP</span>
                  <strong style={{ color: 'var(--color-primary)', letterSpacing: '0.1em' }}>
                    {ord.deliveryOtp}
                  </strong>
                </div>
                {isMulti && (
                  <button
                    className="btn btn-primary btn-sm btn-block"
                    style={{ marginTop: 4 }}
                    onClick={() => navigate(`/student/track/${ord.id}`)}
                  >
                    <Navigation size={14} /> Track #{ord.id}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {!isMulti && (
            <button
              className="btn btn-primary btn-lg btn-block"
              onClick={() => navigate(`/student/track/${orderId}`)}
            >
              <Navigation size={17} />
              <span>Track Live Order</span>
            </button>
          )}
          {isMulti && (
            <button
              className="btn btn-primary btn-lg btn-block"
              onClick={() => navigate('/student/orders')}
            >
              <Navigation size={17} />
              <span>View All Active Orders</span>
            </button>
          )}
          <button
            className="btn btn-secondary btn-block"
            onClick={() => navigate('/student/home')}
          >
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}