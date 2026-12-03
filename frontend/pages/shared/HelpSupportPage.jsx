import { useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, MessageSquare } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
const FAQS = [
  {
    q: 'When can I cancel my order?',
    a: 'You can cancel an order directly from the live tracking page before the cafe accepts it. Once accepted and being prepared, cancellation is unavailable.',
  },
  {
    q: 'How does the delivery OTP work?',
    a: 'Every order generates a 4-digit OTP visible on your Order Tracking page. Share it with the campus student volunteer at your hostel gate/room to confirm delivery.',
  },
  {
    q: 'How do I earn and redeem Hybe Points?',
    a: 'You earn Hybe Points on every delivered order and bonus points for submitting reviews (25 pts for verified photo reviews). You can toggle Hybe Points directly on the Cart page for instant discounts.',
  },
  {
    q: 'Can I order from multiple cafes in one cart?',
    a: 'Yes! CraveKart supports multi-restaurant cart additions. You can add dishes from multiple campus cafes and check out together—each cafe gets its own tracked order and delivery OTP.',
  },
];
export default function HelpSupportPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [openIdx, setOpenIdx] = useState(0);
  const [ticket, setTicket] = useState('');
  return (
    <div className="page-container mobile-safe-bottom" style={{ maxWidth: 720 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button className="ck-icon-btn" onClick={() => navigate(-1)} aria-label="Go back">
          <ArrowLeft size={18} />
        </button>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Help & Support</h1>
      </div>
      <div className="card" style={{ overflow: 'hidden', marginBottom: 18 }}>
        {FAQS.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div key={item.q} style={{ borderBottom: '1px solid var(--color-border)' }}>
              <button
                type="button"
                onClick={() => setOpenIdx(open ? -1 : idx)}
                style={{
                  width: '100%',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  fontWeight: 700,
                  fontSize: 14,
                }}
              >
                <span>{item.q}</span>
                {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
              {open && (
                <div
                  style={{
                    padding: '0 16px 14px',
                    fontSize: 13,
                    color: 'var(--color-text-secondary)',
                    lineHeight: 1.55,
                  }}
                >
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <MessageSquare size={18} color="var(--color-primary)" />
          <strong style={{ fontSize: 15 }}>Raise a Campus Support Ticket</strong>
        </div>
        <textarea
          className="form-textarea"
          rows={3}
          placeholder="Describe your order issue or campus feedback..."
          value={ticket}
          onChange={(e) => setTicket(e.target.value)}
        />
        <button
          className="btn btn-primary"
          style={{ marginTop: 10 }}
          onClick={() => {
            if (!ticket.trim()) {
              showToast('Please enter a message first', 'error');
              return;
            }
            showToast('Support ticket submitted! Campus desk will reply shortly.', 'success');
            setTicket('');
          }}
        >
          Submit Ticket
        </button>
      </div>
    </div>
  );
}