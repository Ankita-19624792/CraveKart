import { useState } from 'react';
import { Award, CheckCircle2, Star } from 'lucide-react';
import ImageUpload from '../common/ImageUpload';
import Modal from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
export default function ReviewModal({ isOpen, onClose, order }) {
  const { user } = useAuth();
  const { submitReview } = useData();
  const { showToast } = useToast();
  const [foodRating, setFoodRating] = useState(5);
  const [deliveryRating, setDeliveryRating] = useState(5);
  const [text, setText] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  if (!order) return null;
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) {
      showToast('Please write a short review about your meal', 'error');
      return;
    }
    try {
      const { bonus } = await submitReview({
        orderId: order.id,
        cafeId: order.cafeId,
        author: user?.name || order.studentName,
        hostel: order.address?.hostel || user?.hostel || 'Campus Hostel',
        foodRating,
        deliveryRating,
        text: text.trim(),
        photoUrl,
      });
      showToast(
        `Review submitted! Earned +${bonus} Hybe Points (${photoUrl ? 'Verified' : 'Unverified'})`,
        'success'
      );
      setText('');
      setPhotoUrl('');
      onClose?.();
    } catch (error) {
      showToast(error.message || 'Could not submit review', 'error');
    }
  };
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Rate ${order.cafeName}`} maxWidth={460}>
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 14 }}>
          <div className="form-label" style={{ marginBottom: 6 }}>
            1. Rate the Food
          </div>
          <StarRow value={foodRating} onChange={setFoodRating} />
        </div>
        <div style={{ marginBottom: 14 }}>
          <div className="form-label" style={{ marginBottom: 6 }}>
            2. Rate Campus Volunteer Delivery
          </div>
          <StarRow value={deliveryRating} onChange={setDeliveryRating} />
        </div>
        <div className="form-group">
          <label className="form-label">Your Review *</label>
          <textarea
            className="form-textarea"
            rows={3}
            placeholder="How was the taste, temperature, and packaging?"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="form-label">Food Photo (Optional)</label>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: photoUrl ? 'var(--color-veg)' : 'var(--color-text-secondary)',
              }}
            >
              {photoUrl ? '✓ Verified Review (+25 pts)' : 'Text-only = Unverified (+10 pts)'}
            </span>
          </div>
          <ImageUpload
            value={photoUrl}
            onChange={setPhotoUrl}
            label="Add Meal Photo for Verified Badge"
            helperText="Earn 25 Hybe Points instead of 10 with a photo"
            allowSampleQuickPick
          />
        </div>
        <div
          style={{
            padding: 10,
            borderRadius: 8,
            background: 'var(--color-primary-light)',
            color: 'var(--color-primary)',
            fontSize: 12,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 14,
          }}
        >
          <Award size={16} />
          <span>
            {photoUrl
              ? 'Photo attached: This review will be marked Verified!'
              : 'Tip: Upload a photo to verify your review and earn +15 extra Hybe Points.'}
          </span>
        </div>
        <button type="submit" className="btn btn-primary btn-block">
          <CheckCircle2 size={16} />
          <span>Submit Review</span>
        </button>
      </form>
    </Modal>
  );
}
function StarRow({ value, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          aria-label={`${star} stars`}
          style={{ padding: 2 }}
        >
          <Star
            size={28}
            color={star <= value ? '#FC8019' : '#D4D5D9'}
            fill={star <= value ? '#FC8019' : 'none'}
          />
        </button>
      ))}
    </div>
  );
}