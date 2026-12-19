import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { useLocationContext } from '../../context/LocationContext';
import { useToast } from '../../context/ToastContext';
import { paymentApi } from '../../services/api';
import { formatCurrency } from '../../utils/formatters';

const PAYMENT_OPTIONS = [
  { id: 'upi_phonepe', group: 'UPI (Demo Gateway)', label: 'UPI • PhonePe / GPay / Paytm', icon: Smartphone },
  { id: 'card_saved', group: 'Cards (Demo Gateway)', label: 'HDFC Debit Card •••• 4829', icon: CreditCard },
  { id: 'wallet_ck', group: 'Wallets (Demo Gateway)', label: 'CraveKart Campus Wallet', icon: Wallet },
  { id: 'cod', group: 'Pay on Delivery', label: 'Cash / UPI on Hostel Delivery', icon: Banknote },
];

const SIMULATED_DELAY_MS = 2500;

export default function PaymentPage() {
  const { cart, activeCafe, totalItems, clearCart, getBill } = useCart();
  const { cafes, orders, hybePoints, placeOrder, simulateMockPayment } = useData();
  const { user, token } = useAuth();
  const { selectedAddress } = useLocationContext();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const retryOrderIdParam = searchParams.get('orderId') || '';

  const [selectedMethod, setSelectedMethod] = useState('upi_phonepe');
  const [upiId, setUpiId] = useState('aarav@ybl');
  const [placing, setPlacing] = useState(false);

  // step: 'select' | 'demo_gateway' | 'processing' | 'failed'
  const [step, setStep] = useState('select');
  const [activeOrder, setActiveOrder] = useState(null);
  const [demoSession, setDemoSession] = useState(null);
  const [pendingOutcome, setPendingOutcome] = useState(null);
  const [failureMessage, setFailureMessage] = useState('');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const bill = getBill(hybePoints);

  const openSessionForOrder = async (orderId) => {
    if (!token || !orderId) return;
    setPlacing(true);
    try {
      const session = await paymentApi.createSession(token, { orderId });
      if (!mountedRef.current) return;
      setDemoSession(session);
      setStep(session.paymentStatus === 'FAILED' && step === 'failed' ? 'failed' : 'demo_gateway');
    } catch (err) {
      if (!mountedRef.current) return;
      showToast(err.message || 'Could not load demo payment session.', 'error');
    } finally {
      if (mountedRef.current) setPlacing(false);
    }
  };

  // Support retrying payment for an existing PENDING/FAILED order from Order History/Tracking without duplicating
  useEffect(() => {
    if (!retryOrderIdParam || !token) return;
    if (activeOrder?.id === retryOrderIdParam && demoSession?.orderId === retryOrderIdParam) return;
    const matched = orders.find((o) => o.id === retryOrderIdParam);
    if (matched) {
      setActiveOrder(matched);
      if (matched.paymentStatus === 'SUCCESS' || matched.paymentStatus === 'cod') {
        navigate(`/student/order-confirmed/${matched.id}`, { replace: true });
        return;
      }
    }
    let cancelled = false;
    setPlacing(true);
    paymentApi
      .createSession(token, { orderId: retryOrderIdParam })
      .then((session) => {
        if (cancelled) return;
        setDemoSession(session);
        setStep('demo_gateway');
      })
      .catch((err) => {
        if (cancelled) return;
        showToast(err.message || 'Could not open payment session.', 'error');
      })
      .finally(() => {
        if (!cancelled) setPlacing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [retryOrderIdParam, token]);

  if (cart.items.length === 0 && !retryOrderIdParam && !activeOrder) {
    return (
      <div className="page-container" style={{ maxWidth: 640 }}>
        <button className="btn btn-primary" onClick={() => navigate('/student/home')}>
          Return to Home
        </button>
      </div>
    );
  }

  const chosenOption = PAYMENT_OPTIONS.find((p) => p.id === selectedMethod);
  const displayOrderId = demoSession?.orderId || activeOrder?.id || '';
  const displayAmount = demoSession?.amount ?? activeOrder?.bill?.grandTotal ?? bill.grandTotal;
  const displayCafeName = demoSession?.cafeName || activeOrder?.cafeName || activeCafe?.name || 'Campus Cafe';

  const handleProceedPayment = async () => {
    if (placing) return;
    setPlacing(true);
    try {
      // 1. Cash / UPI on Delivery stays completely unchanged
      if (selectedMethod === 'cod') {
        const cafe = cafes.find((c) => c.id === activeCafe?.id) || {
          id: activeCafe?.id,
          name: activeCafe?.name || 'Campus Cafe',
          location: activeCafe?.location || 'Campus Canteen',
          deliveryTime: 18,
        };
        const savedOrder = await placeOrder({
          cafe,
          user,
          address: selectedAddress,
          items: cart.items,
          bill,
          couponCode: cart.appliedCoupon?.code || null,
          paymentMethod: chosenOption?.label || 'Cash / UPI on Hostel Delivery',
          paymentMode: 'cod',
          cookingInstructions: cart.cookingInstructions,
          deliveryInstructions: cart.deliveryInstructions,
        });
        clearCart();
        showToast(`Order #${savedOrder.id} placed!`, 'success');
        navigate(`/student/order-confirmed/${savedOrder.id}`, { replace: true });
        return;
      }

      if (!token) {
        throw new Error('Please sign in to complete payment.');
      }

      // 2. Reuse existing pending order if retrying; create once otherwise (prevents duplicates)
      let targetOrder = activeOrder;
      if (!targetOrder) {
        const cafe = cafes.find((c) => c.id === activeCafe?.id) || {
          id: activeCafe?.id,
          name: activeCafe?.name || 'Campus Cafe',
          location: activeCafe?.location || 'Campus Canteen',
          deliveryTime: 18,
        };
        targetOrder = await placeOrder({
          cafe,
          user,
          address: selectedAddress,
          items: cart.items,
          bill,
          couponCode: cart.appliedCoupon?.code || null,
          paymentMethod: chosenOption?.label || 'UPI',
          paymentMode: 'online',
          cookingInstructions: cart.cookingInstructions,
          deliveryInstructions: cart.deliveryInstructions,
        });
        setActiveOrder(targetOrder);
        clearCart();
        setSearchParams({ orderId: targetOrder.id }, { replace: true });
      }

      // 3. Fetch backend-validated payable amount & demo session
      const session = await paymentApi.createSession(token, { orderId: targetOrder.id });
      if (!mountedRef.current) return;
      setDemoSession(session);
      setFailureMessage('');
      setStep('demo_gateway');
    } catch (error) {
      showToast(error.message || 'Could not initiate payment. Please try again.', 'error');
    } finally {
      if (mountedRef.current) setPlacing(false);
    }
  };

  const handleSimulateOutcome = async (outcome) => {
    if (!displayOrderId || placing) return;
    setPendingOutcome(outcome);
    setStep('processing');
    setPlacing(true);
    setFailureMessage('');

    try {
      // Required 2-3 second simulated processing animation
      await new Promise((resolve) => setTimeout(resolve, SIMULATED_DELAY_MS));
      if (!mountedRef.current) return;

      const res = await simulateMockPayment({
        orderId: displayOrderId,
        outcome,
        paymentMethod: chosenOption?.label || activeOrder?.paymentMethod || 'UPI',
      });
      if (!mountedRef.current) return;

      if (res?.order) {
        setActiveOrder(res.order);
      }

      if (res?.success) {
        showToast(res.message || `Order #${displayOrderId} confirmed!`, 'success');
        navigate(`/student/order-confirmed/${displayOrderId}`, { replace: true });
      } else {
        setFailureMessage(
          res?.message || 'Simulated payment failed. No real money was charged.'
        );
        setStep('failed');
        showToast('Demo payment failed. You can retry anytime.', 'error');
      }
    } catch (error) {
      if (!mountedRef.current) return;
      setFailureMessage(error.message || 'Could not process demo payment.');
      setStep('failed');
      showToast(error.message || 'Could not process demo payment.', 'error');
    } finally {
      if (mountedRef.current) {
        setPlacing(false);
        setPendingOutcome(null);
      }
    }
  };

  const handleRetryPayment = async () => {
    if (!displayOrderId) return;
    setFailureMessage('');
    await openSessionForOrder(displayOrderId);
    if (mountedRef.current) {
      setStep('demo_gateway');
    }
  };

  const DemoBanner = () => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 14px',
        borderRadius: 12,
        background: '#FFF7ED',
        border: '1.5px solid #FDBA74',
        color: '#9A3412',
        fontSize: 12,
        fontWeight: 700,
        marginBottom: 14,
      }}
    >
      <AlertTriangle size={18} color="#EA580C" style={{ flexShrink: 0 }} />
      <span>Demo Payment Mode – No real money is charged</span>
    </div>
  );

  if (step === 'processing') {
    return (
      <div className="page-container mobile-safe-bottom" style={{ maxWidth: 540, paddingTop: 28 }}>
        <DemoBanner />
        <div className="card animate-pop" style={{ padding: 32, textAlign: 'center' }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              background: 'var(--color-primary-light)',
              color: 'var(--color-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 18px',
            }}
          >
            <Loader2 size={36} style={{ animation: 'spin 0.9s linear infinite' }} />
          </div>
          <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
          <h2 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 800 }}>
            Processing Demo Payment...
          </h2>
          <p style={{ margin: '0 0 14px', fontSize: 13, color: 'var(--color-text-secondary)' }}>
            Verifying order <strong>#{displayOrderId}</strong> ({formatCurrency(displayAmount)}) with the mock gateway...
          </p>
          <div
            style={{
              display: 'inline-block',
              padding: '6px 12px',
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 700,
              background: 'var(--color-bg-subtle)',
              color: 'var(--color-text-secondary)',
            }}
          >
            Selected simulation: {pendingOutcome === 'SUCCESS' ? 'Successful Payment' : 'Failed Payment'}
          </div>
        </div>
      </div>
    );
  }

  if (step === 'failed') {
    return (
      <div className="page-container mobile-safe-bottom" style={{ maxWidth: 560, paddingTop: 24 }}>
        <DemoBanner />
        <div className="card animate-pop" style={{ padding: 28, textAlign: 'center' }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: '50%',
              background: 'var(--color-error-bg)',
              color: 'var(--color-error)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}
          >
            <XCircle size={40} />
          </div>
          <h1 style={{ margin: '0 0 6px', fontSize: 21, fontWeight: 800 }}>Payment Failed</h1>
          <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--color-text-secondary)' }}>
            {failureMessage || 'Simulated payment failed. No real money was charged.'}
          </p>

          <div
            style={{
              background: 'var(--color-bg-subtle)',
              borderRadius: 12,
              padding: 14,
              marginBottom: 18,
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              border: '1px solid var(--color-border)',
              fontSize: 13,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>Order ID</span>
              <strong>#{displayOrderId}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>Cafe</span>
              <strong>{displayCafeName}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>Payable Amount</span>
              <strong>{formatCurrency(displayAmount)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--color-text-secondary)' }}>Payment Status</span>
              <strong style={{ color: 'var(--color-error)' }}>FAILED (Retained for Retry)</strong>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              className="btn btn-primary btn-lg btn-block"
              disabled={placing}
              onClick={handleRetryPayment}
            >
              <RefreshCw size={16} />
              <span>Retry Payment (Same Order #{displayOrderId})</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-block"
              onClick={() => navigate('/student/orders')}
            >
              View Order History
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'demo_gateway') {
    return (
      <div className="page-container mobile-safe-bottom" style={{ maxWidth: 580, paddingTop: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <button
            className="ck-icon-btn"
            onClick={() => navigate('/student/orders')}
            aria-label="Back to orders"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Mock Payment Gateway</h1>
            <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
              Order #{displayOrderId} • {displayCafeName}
            </div>
          </div>
        </div>

        <DemoBanner />

        <div className="card" style={{ padding: 20, marginBottom: 14 }}>
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', fontWeight: 700, textTransform: 'uppercase' }}>
            Backend-Verified Order Amount
          </div>
          <div style={{ fontSize: 32, fontWeight: 900, margin: '6px 0 4px', color: 'var(--color-text-primary)' }}>
            {formatCurrency(displayAmount)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
            Method: <strong>{activeOrder?.paymentMethod || chosenOption?.label || 'UPI'}</strong> • Environment:{' '}
            <strong>{demoSession?.environment || 'development'}</strong>
          </div>

          <div
            style={{
              marginTop: 18,
              padding: 14,
              borderRadius: 12,
              background: 'var(--color-bg-subtle)',
              border: '1px solid var(--color-border)',
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 6 }}>
              Choose Demo Payment Outcome
            </div>
            <p style={{ margin: '0 0 14px', fontSize: 12, color: 'var(--color-text-secondary)' }}>
              Select an outcome manually to test payment handling. No external gateway or real money is used.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                className="btn btn-success btn-lg btn-block"
                disabled={placing}
                onClick={() => handleSimulateOutcome('SUCCESS')}
              >
                <CheckCircle2 size={18} />
                <span>Simulate Successful Payment</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-lg btn-block"
                style={{ color: 'var(--color-error)', borderColor: '#F5C2C7' }}
                disabled={placing}
                onClick={() => handleSimulateOutcome('FAILED')}
              >
                <XCircle size={18} />
                <span>Simulate Failed Payment</span>
              </button>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            fontSize: 12,
            color: 'var(--color-text-secondary)',
          }}
        >
          <ShieldCheck size={16} color="var(--color-veg)" />
          <span>Demo Payment Mode – No real money is charged</span>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 660 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button className="ck-icon-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Payment Options</h1>
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
            {totalItems} item(s) • {displayCafeName} • Total {formatCurrency(displayAmount)}
          </div>
        </div>
      </div>

      {selectedMethod !== 'cod' && <DemoBanner />}

      {/* Saved / Preferred Methods */}
      <div className="card" style={{ padding: 16, marginBottom: 16 }}>
        <strong style={{ fontSize: 14, display: 'block', marginBottom: 12 }}>
          Select Payment Method
        </strong>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {PAYMENT_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = selectedMethod === opt.id;
            return (
              <label
                key={opt.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 14px',
                  borderRadius: 12,
                  border: `1.5px solid ${active ? 'var(--color-primary)' : 'var(--color-border)'}`,
                  background: active ? 'var(--color-primary-light)' : '#fff',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Icon
                    size={20}
                    color={active ? 'var(--color-primary)' : 'var(--color-text-secondary)'}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{opt.label}</div>
                    <div style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>
                      {opt.group}
                    </div>
                  </div>
                </div>
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={active}
                  onChange={() => setSelectedMethod(opt.id)}
                  style={{ accentColor: 'var(--color-primary)' }}
                />
              </label>
            );
          })}
        </div>

        {selectedMethod === 'upi_phonepe' && (
          <div className="form-group" style={{ marginTop: 14, marginBottom: 0 }}>
            <label className="form-label">UPI ID (Demo only)</label>
            <input
              className="form-input"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
            />
          </div>
        )}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          fontSize: 12,
          color: 'var(--color-text-secondary)',
          marginBottom: 16,
        }}
      >
        <ShieldCheck size={16} color="var(--color-veg)" />
        <span>
          {selectedMethod === 'cod'
            ? '100% Secure Campus Checkout • Pay on Delivery'
            : 'Demo Payment Mode – No real money is charged'}
        </span>
      </div>

      <button
        className="btn btn-primary btn-lg btn-block"
        disabled={placing}
        onClick={handleProceedPayment}
      >
        {placing
          ? 'Creating Order...'
          : selectedMethod === 'cod'
            ? `Place Order (${formatCurrency(displayAmount)} COD)`
            : `Continue to Demo Payment (${formatCurrency(displayAmount)})`}
      </button>
    </div>
  );
}
