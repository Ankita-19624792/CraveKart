import { useState } from 'react';
import { ArrowLeft, Banknote, CreditCard, ShieldCheck, Smartphone, Wallet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { useLocationContext } from '../../context/LocationContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';

const PAYMENT_OPTIONS = [
  { id: 'upi_phonepe', group: 'UPI', label: 'UPI • PhonePe / GPay / Paytm', icon: Smartphone },
  { id: 'card_saved', group: 'Cards', label: 'HDFC Debit Card •••• 4829', icon: CreditCard },
  { id: 'wallet_ck', group: 'Wallets', label: 'CraveKart Campus Wallet', icon: Wallet },
  { id: 'cod', group: 'Pay on Delivery', label: 'Cash / UPI on Hostel Delivery', icon: Banknote },
];

export default function PaymentPage() {
  const { cart, activeCafe, totalItems, clearCart, getBill } = useCart();
  const { cafes, hybePoints, placeOrder } = useData();
  const { user, token } = useAuth();
  const { selectedAddress } = useLocationContext();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [selectedMethod, setSelectedMethod] = useState('upi_phonepe');
  const [upiId, setUpiId] = useState('aarav@ybl');
  const [placing, setPlacing] = useState(false);

  const bill = getBill(hybePoints);

  if (cart.items.length === 0) {
    return (
      <div className="page-container" style={{ maxWidth: 640 }}>
        <button className="btn btn-primary" onClick={() => navigate('/student/home')}>
          Return to Home
        </button>
      </div>
    );
  }

  const finalizeOrder = async ({ paymentStatus, razorpayOrderId = '', razorpayPaymentId = '' }) => {
    const chosen = PAYMENT_OPTIONS.find((p) => p.id === selectedMethod);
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
      paymentMethod: chosen?.label || 'UPI',
      paymentStatus,
      razorpayOrderId,
      razorpayPaymentId,
      cookingInstructions: cart.cookingInstructions,
      deliveryInstructions: cart.deliveryInstructions,
    });

    clearCart();
    showToast(`Order #${savedOrder.id} placed!`, 'success');
    navigate(`/student/order-confirmed/${savedOrder.id}`, { replace: true });
  };

  const handlePay = async () => {
    setPlacing(true);
    try {
      // Cash / UPI on Delivery skips Razorpay
      if (selectedMethod === 'cod') {
        await finalizeOrder({ paymentStatus: 'cod' });
        return;
      }

      if (!window.Razorpay) {
        throw new Error('Razorpay SDK not loaded. Refresh the page and try again.');
      }

      // Grab token from AuthContext or fallback to localStorage
      const authToken = token || localStorage.getItem('token') || '';

      // 1. Create Razorpay order on backend
      const res = await fetch('http://localhost:5000/api/payments/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ amount: bill.grandTotal }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to initiate payment');
      }

      // 2. Open Razorpay Checkout popup
      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'CraveKart',
        description: `${totalItems} item(s) • ${activeCafe?.name || 'Campus Cafe'}`,
        order_id: data.orderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: '#f97316' },
        handler: async (response) => {
          try {
            // 3. Verify payment signature on backend
            const verifyRes = await fetch('http://localhost:5000/api/payments/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
              },
              body: JSON.stringify(response),
            });

            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.verified) {
              showToast('Payment verification failed.', 'error');
              setPlacing(false);
              return;
            }

            // 4. Save order in MongoDB with payment details
            await finalizeOrder({
              paymentStatus: 'paid',
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
            });
          } catch (err) {
            showToast(err.message || 'Could not finalize order after payment.', 'error');
          } finally {
            setPlacing(false);
          }
        },
        modal: {
          ondismiss: () => {
            showToast('Payment cancelled.', 'info');
            setPlacing(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        showToast(resp.error?.description || 'Payment failed. Please try again.', 'error');
        setPlacing(false);
      });
      rzp.open();
    } catch (error) {
      showToast(error.message || 'Could not place order. Please try again.', 'error');
      setPlacing(false);
    }
  };

  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 660 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button className="ck-icon-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Payment Options</h1>
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
            {totalItems} item(s) • {activeCafe?.name || 'Campus Cafe'} • Total{' '}
            {formatCurrency(bill.grandTotal)}
          </div>
        </div>
      </div>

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
            <label className="form-label">UPI ID (Optional for direct collect)</label>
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
            : '100% Secure Campus Checkout • Powered by Razorpay (Test Mode)'}
        </span>
      </div>

      <button
        className="btn btn-primary btn-lg btn-block"
        disabled={placing}
        onClick={handlePay}
      >
        {placing
          ? 'Processing Payment...'
          : selectedMethod === 'cod'
            ? `Place Order (${formatCurrency(bill.grandTotal)} COD)`
            : `Pay ${formatCurrency(bill.grandTotal)} & Place Order`}
      </button>
    </div>
  );
}