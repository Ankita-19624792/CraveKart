import { useState } from 'react';
import { AlertTriangle, ArrowLeft, CheckCircle2, PackageCheck, ShieldCheck } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import EmptyState from '../../components/common/EmptyState';
import ImageUpload from '../../components/common/ImageUpload';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatOrderDate } from '../../utils/formatters';
const ISSUE_TYPES = [
  { id: 'none', label: 'All Items Received Correctly' },
  { id: 'missing_item', label: 'Missing Item(s)' },
  { id: 'wrong_item', label: 'Incorrect Item Received' },
  { id: 'damaged', label: 'Spilled / Damaged Packaging' },
];
export default function UnboxingVerificationPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { orders, verifications, submitUnboxingVerification } = useData();
  const { showToast } = useToast();
  const order = orders.find((o) => o.id === orderId);
  const existing = verifications[orderId];
  const [photoUrl, setPhotoUrl] = useState(existing?.photoUrl || '');
  const [issueType, setIssueType] = useState(existing?.issueType || 'none');
  const [notes, setNotes] = useState(existing?.notes || '');
  const [receivedMap, setReceivedMap] = useState(() => {
    if (!order) return {};
    const initial = {};
    order.items.forEach((it) => {
      initial[it.lineId] = it.quantity;
    });
    return initial;
  });
  if (!order) {
    return (
      <div className="page-container">
        <EmptyState
          title="Order not found"
          description="We could not locate this order for unboxing verification."
          actionLabel="View Orders"
          onAction={() => navigate('/student/orders')}
        />
      </div>
    );
  }
  // Compute missing value based on ordered vs received comparison
  const missingAmount = order.items.reduce((sum, it) => {
    const rec = Number(receivedMap[it.lineId] ?? it.quantity);
    const diff = Math.max(0, it.quantity - rec);
    return sum + diff * it.unitPrice;
  }, 0);
  const refundAmount =
    issueType === 'none'
      ? 0
      : missingAmount > 0
        ? missingAmount
        : Math.round((order.bill?.grandTotal || 100) * 0.5);
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!photoUrl) {
      showToast('Please upload an unboxing photo of your food package', 'error');
      return;
    }
    const record = submitUnboxingVerification({
      orderId: order.id,
      photoUrl,
      receivedQuantities: receivedMap,
      issueType,
      notes,
      refundAmount,
    });
    showToast(
      record.status === 'refund_requested'
        ? `Refund of ${formatCurrency(refundAmount)} requested!`
        : 'Unboxing verified! Enjoy your meal.',
      'success'
    );
  };
  if (existing) {
    const isRefund = existing.status === 'refund_requested';
    return (
      <div className="page-container mobile-safe-bottom" style={{ maxWidth: 680 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <button className="ck-icon-btn" onClick={() => navigate(-1)} aria-label="Back">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Verification Status</h1>
            <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
              Order #{order.id} • {order.cafeName}
            </div>
          </div>
        </div>
        <div className="card animate-pop" style={{ padding: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: isRefund ? 'var(--color-warning-bg)' : 'var(--color-veg-bg)',
                color: isRefund ? 'var(--color-warning)' : 'var(--color-veg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isRefund ? <AlertTriangle size={24} /> : <CheckCircle2 size={24} />}
            </div>
            <div>
              <strong style={{ fontSize: 17 }}>
                {isRefund ? 'Refund Under Review' : 'Unboxing Verified Complete'}
              </strong>
              <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                Submitted {formatOrderDate(existing.submittedAt)}
              </div>
            </div>
          </div>
          {existing.photoUrl && (
            <img
              src={existing.photoUrl}
              alt="Unboxing proof"
              style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 10, marginBottom: 14 }}
            />
          )}
          {/* Ordered vs Received Comparison */}
          <strong style={{ fontSize: 14, display: 'block', marginBottom: 8 }}>
            Ordered vs Received Comparison
          </strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
            {order.items.map((it) => {
              const rec = existing.receivedQuantities?.[it.lineId] ?? it.quantity;
              const mismatch = rec < it.quantity;
              return (
                <div
                  key={it.lineId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: mismatch ? 'var(--color-error-bg)' : 'var(--color-bg-subtle)',
                    fontSize: 13,
                  }}
                >
                  <span>{it.name}</span>
                  <strong>
                    Ordered {it.quantity} • Received {rec}
                  </strong>
                </div>
              );
            })}
          </div>
          {isRefund && (
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: 'var(--color-primary-light)',
                color: 'var(--color-primary)',
                fontWeight: 700,
                fontSize: 13,
                marginBottom: 14,
              }}
            >
              Requested Refund Amount: {formatCurrency(existing.refundAmount)} (Demo preview saved locally on this device)
            </div>
          )}
          <button
            className="btn btn-primary btn-block"
            onClick={() => navigate(`/student/track/${order.id}`)}
          >
            Back to Order Details
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 700 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button className="ck-icon-btn" onClick={() => navigate(-1)} aria-label="Back">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 style={{ margin: 0, fontSize: 19, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
            Unboxing &amp; Verification <ShieldCheck size={18} color="var(--color-veg)" />
          </h1>
          <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
            Order #{order.id} from {order.cafeName}
          </div>
        </div>
      </div>
      <form onSubmit={handleSubmit}>
        {/* Step 1: Upload Unboxing Photo */}
        <div className="card" style={{ padding: 16, marginBottom: 14 }}>
          <strong style={{ fontSize: 14, display: 'block', marginBottom: 8 }}>
            1. Upload Unboxing Photo *
          </strong>
          <ImageUpload
            value={photoUrl}
            onChange={setPhotoUrl}
            label="Upload Photo of Delivered Package"
            helperText="Required for missing-item verification and instant campus refunds"
            allowSampleQuickPick
          />
        </div>
        {/* Step 2: Enter Quantity Received (Ordered vs Received comparison) */}
        <div className="card" style={{ padding: 16, marginBottom: 14 }}>
          <strong style={{ fontSize: 14, display: 'block', marginBottom: 4 }}>
            2. Ordered vs Received Comparison
          </strong>
          <p style={{ margin: '0 0 12px', fontSize: 12, color: 'var(--color-text-secondary)' }}>
            Confirm the exact quantity received for each dish in your parcel.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {order.items.map((it) => {
              const rec = receivedMap[it.lineId] ?? it.quantity;
              const mismatch = rec < it.quantity;
              return (
                <div
                  key={it.lineId}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: mismatch ? 'var(--color-error-bg)' : 'var(--color-bg-subtle)',
                    border: `1px solid ${mismatch ? '#F5C2C7' : 'var(--color-border)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{it.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                      Ordered: <strong>{it.quantity}</strong> ({formatCurrency(it.unitPrice)} each)
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, fontWeight: 700 }}>Received:</span>
                    <input
                      type="number"
                      min={0}
                      max={it.quantity}
                      className="form-input"
                      style={{ width: 68, padding: '6px 10px', textAlign: 'center', fontWeight: 800 }}
                      value={rec}
                      onChange={(e) => {
                        const val = Math.max(0, Math.min(it.quantity, Number(e.target.value || 0)));
                        setReceivedMap((prev) => ({ ...prev, [it.lineId]: val }));
                        if (val < it.quantity && issueType === 'none') {
                          setIssueType('missing_item');
                        }
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        {/* Step 3: Report Issue / Request Refund */}
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <strong style={{ fontSize: 14, display: 'block', marginBottom: 10 }}>
            3. Report Missing / Incorrect Items
          </strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {ISSUE_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`ck-chip ${issueType === t.id ? 'ck-chip--active' : ''}`}
                onClick={() => setIssueType(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="form-group" style={{ marginBottom: issueType !== 'none' ? 12 : 0 }}>
            <label className="form-label">Notes (Optional)</label>
            <textarea
              className="form-textarea"
              rows={2}
              placeholder="Describe what was missing or wrong..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          {issueType !== 'none' && (
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: 'var(--color-primary-light)',
                color: 'var(--color-primary)',
                fontWeight: 800,
                fontSize: 13,
              }}
            >
              Estimated Instant Refund: {formatCurrency(refundAmount)}
            </div>
          )}
        </div>
        <button type="submit" className="btn btn-primary btn-lg btn-block">
          <PackageCheck size={18} />
          <span>
            {issueType === 'none'
              ? 'Submit Unboxing Verification'
              : `Submit Verification & Request ${formatCurrency(refundAmount)} Refund`}
          </span>
        </button>
      </form>
    </div>
  );
}