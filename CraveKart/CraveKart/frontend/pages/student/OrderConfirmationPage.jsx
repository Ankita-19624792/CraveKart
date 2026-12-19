import { CheckCircle2, Clock, Navigation } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useData } from '../../context/DataContext';
import { formatCurrency } from '../../utils/formatters';
export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const { orders } = useData();
  const navigate = useNavigate();
  const order = orders.find((o) => o.id === orderId);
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
        <h1 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 800 }}>Order Confirmed!</h1>
        <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--color-text-secondary)' }}>
          Your order <strong>#{orderId}</strong> has been sent to{' '}
          <strong>{order?.cafeName || 'the cafe'}</strong>.
        </p>
        {order && (
          <div
            style={{
              background: 'var(--color-bg-subtle)',
              borderRadius: 12,
              padding: 14,
              marginBottom: 20,
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              border: '1px solid var(--color-border)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 14 }}>{order.cafeName}</strong>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                #{order.id}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>Amount</span>
              <strong>{formatCurrency(order.bill?.grandTotal)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>Payment Status</span>
              <strong style={{ color: 'var(--color-veg)' }}>
                {order.paymentStatus === 'cod'
                  ? 'Cash on Delivery'
                  : `${order.paymentStatus || 'SUCCESS'}${order.isMockPayment ? ' (Demo Mode)' : ''}`}
              </strong>
            </div>
            {order.paymentTransactionId && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Demo Transaction ID</span>
                <span style={{ fontWeight: 700 }}>{order.paymentTransactionId}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>Est. Arrival</span>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Clock size={14} color="var(--color-primary)" /> {order.prepMinutes + 5} mins
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>Doorstep OTP</span>
              <strong style={{ color: 'var(--color-primary)', letterSpacing: '0.1em' }}>
                {order.deliveryOtp}
              </strong>
            </div>
            {order.isMockPayment && (
              <div style={{ fontSize: 11, color: '#9A3412', fontWeight: 700, paddingTop: 4 }}>
                Demo Payment Mode – No real money is charged
              </div>
            )}
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            className="btn btn-primary btn-lg btn-block"
            onClick={() => navigate(`/student/track/${orderId}`)}
          >
            <Navigation size={17} />
            <span>Track Live Order</span>
          </button>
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