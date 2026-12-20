import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  HelpCircle,
  KeyRound,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Star,
  XCircle,
} from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import ReviewModal from '../../components/student/ReviewModal';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { getSocket } from '../../services/socket';
import { formatCurrency, ORDER_STEPS } from '../../utils/formatters';
export default function OrderTrackingPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { orders, cancelOrder, driverLocations } = useData();
  const { showToast } = useToast();
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMsgs, setChatMsgs] = useState([
    { from: 'volunteer', text: 'Hey! Heading to the cafe to pick up your order.' },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !orderId) return undefined;
    const joinOrderRoom = () => socket.emit('join:order', { orderId });
    if (socket.connected) joinOrderRoom();
    socket.on('connect', joinOrderRoom);
    return () => {
      socket.off('connect', joinOrderRoom);
    };
  }, [orderId]);

  const order = orders.find((o) => o.id === orderId);
  const liveDriverLoc = driverLocations?.[orderId];
  if (!order) {
    return (
      <div className="page-container">
        <EmptyState
          title="Order not found"
          description="We could not find that order ID."
          actionLabel="View All Orders"
          onAction={() => navigate('/student/orders')}
        />
      </div>
    );
  }
  const isPaymentPending = order.status === 'payment_pending';
  const isTerminalError = order.status === 'cancelled' || order.status === 'rejected';
  const currentStepIdx = ORDER_STEPS.findIndex((s) => s.key === order.status);
  const currentStepObj = ORDER_STEPS[currentStepIdx] || ORDER_STEPS[0];
  const handleCancel = async () => {
    if (!['placed', 'payment_pending'].includes(order.status) || cancelling) return;
    setCancelling(true);
    try {
      await cancelOrder(order.id);
      showToast('Order cancelled successfully', 'info');
    } catch (error) {
      showToast(error.message || 'Could not cancel order', 'error');
    } finally {
      setCancelling(false);
    }
  };
  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setChatMsgs((prev) => [...prev, { from: 'me', text: chatInput.trim() }]);
    setChatInput('');
  };
  // Compute volunteer marker progress along SVG path (0..1)
  const progressRatio = isTerminalError
    ? 0
    : Math.max(0.08, (currentStepIdx + 1) / ORDER_STEPS.length);
  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 760 }}>
      {/* Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button className="ck-icon-btn" onClick={() => navigate('/student/orders')} aria-label="Back">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Order #{order.id}</h1>
            <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
              {order.cafeName} • {order.items.length} item(s)
            </div>
          </div>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/help')}>
          <HelpCircle size={14} /> Help
        </button>
      </div>
      {/* Status Banner + Campus Live Map */}
      <div className="card" style={{ overflow: 'hidden', marginBottom: 14 }}>
        <div
          style={{
            padding: '16px 18px',
            background: isTerminalError
              ? 'var(--color-error)'
              : order.status === 'delivered'
                ? 'var(--color-veg)'
                : 'var(--color-bg-dark)',
            color: '#fff',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 11, opacity: 0.85, fontWeight: 700, textTransform: 'uppercase' }}>
              {isTerminalError ? 'Order Stopped' : 'Live Status'}
            </div>
            <div style={{ fontSize: 18, fontWeight: 800, marginTop: 2 }}>
              {order.status === 'cancelled'
                ? 'Order Cancelled'
                : order.status === 'rejected'
                  ? 'Rejected by Cafe'
                  : isPaymentPending
                    ? order.paymentStatus === 'FAILED'
                      ? 'Payment Failed'
                      : 'Awaiting Demo Payment'
                    : currentStepObj.label}
            </div>
            <div style={{ fontSize: 12, opacity: 0.9, marginTop: 2 }}>
              {order.rejectReason ||
                order.cancelReason ||
                (isPaymentPending
                  ? 'Complete or retry demo payment to send this order to the cafe.'
                  : currentStepObj.desc)}
            </div>
          </div>
          {!isTerminalError && order.status !== 'delivered' && (
            <div
              style={{
                background: 'rgba(255,255,255,0.14)',
                padding: '8px 12px',
                borderRadius: 10,
                textAlign: 'center',
                flexShrink: 0,
              }}
            >
              <div style={{ fontSize: 16, fontWeight: 900 }}>
                {order.prepMinutes + 5} min
              </div>
              <div style={{ fontSize: 10, opacity: 0.85 }}>Est. ETA</div>
            </div>
          )}
        </div>
        {/* Simulated Campus Map */}
        <div style={{ background: '#EEF2F6', padding: 14, position: 'relative' }}>
          <svg viewBox="0 0 600 170" style={{ width: '100%', height: 150, display: 'block' }}>
            {/* Campus roads */}
            <rect x="0" y="0" width="600" height="170" rx="12" fill="#E9EEF5" />
            <path d="M 40 40 L 560 40 M 40 130 L 560 130 M 180 15 L 180 155 M 420 15 L 420 155" stroke="#FFFFFF" strokeWidth="10" />
            {/* Route line */}
            <path
              d="M 85 110 C 190 110, 230 55, 320 65 C 410 75, 440 110, 515 65"
              fill="none"
              stroke="#FC8019"
              strokeWidth="4"
              strokeDasharray="8 6"
            />
            {/* Cafe Pin */}
            <circle cx="85" cy="110" r="14" fill="#282C3F" />
            <text x="85" y="114" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold">
              C
            </text>
            <text x="85" y="142" textAnchor="middle" fill="#282C3F" fontSize="11" fontWeight="700">
              {order.cafeName.slice(0, 16)}
            </text>
            {/* Hostel Drop Pin */}
            <circle cx="515" cy="65" r="14" fill="#1BA672" />
            <text x="515" y="69" textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold">
              H
            </text>
            <text x="515" y="96" textAnchor="middle" fill="#282C3F" fontSize="11" fontWeight="700">
              {order.address?.hostel?.slice(0, 16) || 'Hostel'}
            </text>
            {/* Moving Volunteer Marker */}
            {!isTerminalError && (
              <g
                transform={`translate(${85 + (515 - 85) * progressRatio}, ${
                  110 - Math.sin(progressRatio * Math.PI) * 42 - progressRatio * 45
                })`}
              >
                <circle cx="0" cy="0" r="12" fill="#FC8019" stroke="#fff" strokeWidth="3" />
              </g>
            )}
          </svg>
          {liveDriverLoc && !isTerminalError && (
            <div style={{ marginTop: 8, fontSize: 11, fontWeight: 700, color: 'var(--color-veg)', textAlign: 'right' }}>
              Live Rider GPS: {liveDriverLoc.lat.toFixed(4)}, {liveDriverLoc.lng.toFixed(4)}
            </div>
          )}
        </div>
      </div>
      {/* Doorstep OTP Card */}
      {!isTerminalError && order.status !== 'delivered' && (
        <div
          className="card"
          style={{
            padding: 16,
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'var(--color-primary-light)',
            borderColor: 'var(--color-primary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <KeyRound size={20} color="var(--color-primary)" />
            <div>
              <strong style={{ fontSize: 14 }}>Delivery Confirmation OTP</strong>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                Share this code with your volunteer upon delivery
              </div>
            </div>
          </div>
          <span
            style={{
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: '0.16em',
              color: 'var(--color-primary)',
              background: '#fff',
              padding: '6px 12px',
              borderRadius: 8,
            }}
          >
            {order.deliveryOtp}
          </span>
        </div>
      )}
      {/* Post-delivery rating prompt */}
      {order.status === 'delivered' && !order.reviewed && (
        <div
          className="card"
          style={{
            padding: 16,
            marginBottom: 14,
            background: 'var(--color-veg-bg)',
            borderColor: 'var(--color-veg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <strong style={{ fontSize: 15 }}>How was your meal from {order.cafeName}?</strong>
            <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>
              Rate & add a photo to earn +25 Hybe Points!
            </div>
          </div>
          <button className="btn btn-success btn-sm" onClick={() => setReviewOpen(true)}>
            <Star size={14} /> Rate Order
          </button>
        </div>
      )}
      {/* Volunteer Details */}
      {order.volunteer && !isTerminalError && (
        <div className="card" style={{ padding: 16, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)' }}>
                CAMPUS VOLUNTEER ASSIGNED
              </div>
              <div style={{ fontWeight: 800, fontSize: 15, marginTop: 2 }}>
                {order.volunteer.name}
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                ★ {order.volunteer.rating} • {order.volunteer.vehicle}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <a
                href={`tel:${order.volunteer.phone}`}
                className="btn btn-secondary btn-sm"
                onClick={(e) => {
                  e.preventDefault();
                  showToast(`Calling ${order.volunteer.name} (${order.volunteer.phone})`, 'info');
                }}
              >
                <Phone size={14} /> Call
              </a>
              <button className="btn btn-primary btn-sm" onClick={() => setChatOpen(true)}>
                <MessageCircle size={14} /> Chat
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Status Timeline */}
      {!isTerminalError && (
        <div className="card" style={{ padding: 18, marginBottom: 14 }}>
          <strong style={{ fontSize: 15, display: 'block', marginBottom: 14 }}>
            Order Progress
          </strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {ORDER_STEPS.map((step, idx) => {
              const done = idx <= currentStepIdx;
              const isCurrent = idx === currentStepIdx;
              return (
                <div key={step.key} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: done ? 'var(--color-veg)' : 'var(--color-bg-subtle)',
                      border: `2px solid ${done ? 'var(--color-veg)' : 'var(--color-border-strong)'}`,
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {done ? <Check size={13} strokeWidth={3} /> : <Clock size={12} color="#93959F" />}
                  </div>
                  <div>
                    <div
                      style={{
                        fontWeight: isCurrent ? 800 : 700,
                        fontSize: 14,
                        color: done ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
                      }}
                    >
                      {step.label}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                      {step.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* Order Summary + Cancel Action */}
      <div className="card" style={{ padding: 16 }}>
        <strong style={{ fontSize: 14, display: 'block', marginBottom: 10 }}>Items Ordered</strong>
        {order.items.map((it) => (
          <div
            key={it.lineId}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 13,
              marginBottom: 6,
            }}
          >
            <span>
              {it.quantity} × {it.name}
            </span>
            <strong>{formatCurrency(it.unitPrice * it.quantity)}</strong>
          </div>
        ))}
        <div
          style={{
            borderTop: '1px solid var(--color-border)',
            marginTop: 8,
            paddingTop: 8,
            display: 'flex',
            justifyContent: 'space-between',
            fontWeight: 800,
          }}
        >
          <span>
            {isPaymentPending
              ? `${order.paymentStatus === 'FAILED' ? 'Payment Failed' : 'Payment Pending'} (${order.paymentMethod})`
              : `Paid (${order.paymentMethod})`}
          </span>
          <span>{formatCurrency(order.bill?.grandTotal)}</span>
        </div>
        {isPaymentPending && (
          <button
            className="btn btn-primary btn-block"
            style={{ marginTop: 14 }}
            onClick={() => navigate(`/student/payment?orderId=${order.id}`)}
          >
            Retry Demo Payment
          </button>
        )}
        {/* Cancel only before cafe accepts */}
        {['placed', 'payment_pending'].includes(order.status) && (
          <button
            className="btn btn-secondary btn-block"
            style={{ marginTop: 14, color: 'var(--color-error)', borderColor: '#F5C2C7' }}
            onClick={handleCancel}
          >
            <XCircle size={16} />
            <span>Cancel Order (Free before cafe accepts)</span>
          </button>
        )}
        {/* Unboxing verification & refund shortcut for delivered orders */}
        {order.status === 'delivered' && (
          <button
            className="btn btn-secondary btn-block"
            style={{ marginTop: 12 }}
            onClick={() => navigate(`/student/verify/${order.id}`)}
          >
            <ShieldCheck size={16} color="var(--color-veg)" />
            <span>Unboxing Verification / Report Missing Item</span>
          </button>
        )}
      </div>
      {/* Volunteer Chat Modal (Local Demo UI) */}
      <Modal isOpen={chatOpen} onClose={() => setChatOpen(false)} title={`Chat with ${order.volunteer?.name}`}>
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: '#9A3412',
            background: '#FFF7ED',
            border: '1px solid #FDBA74',
            borderRadius: 8,
            padding: '6px 10px',
            marginBottom: 10,
          }}
        >
          Demo preview chat — messages stay locally in this browser.
        </div>
        <div
          style={{
            maxHeight: 240,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            marginBottom: 12,
          }}
        >
          {chatMsgs.map((m, i) => (
            <div
              key={i}
              style={{
                alignSelf: m.from === 'me' ? 'flex-end' : 'flex-start',
                background: m.from === 'me' ? 'var(--color-primary)' : 'var(--color-bg-subtle)',
                color: m.from === 'me' ? '#fff' : 'var(--color-text-primary)',
                padding: '8px 12px',
                borderRadius: 12,
                fontSize: 13,
                maxWidth: '80%',
              }}
            >
              {m.text}
            </div>
          ))}
        </div>
        <form onSubmit={handleSendChat} style={{ display: 'flex', gap: 8 }}>
          <input
            className="form-input"
            placeholder="Message volunteer..."
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <Send size={15} />
          </button>
        </form>
      </Modal>
      <ReviewModal isOpen={reviewOpen} onClose={() => setReviewOpen(false)} order={order} />
    </div>
  );
}