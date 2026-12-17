import { Clock, Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import FoodImage from '../common/FoodImage';
import RatingChip from './RatingChip';
import './Food.css';
export default function RestaurantCard({ cafe, compact = false }) {
  const navigate = useNavigate();
  const { user, toggleFavouriteCafe } = useAuth();
  const isFav = user?.favourites?.includes(cafe.id);
  return (
    <article
      className="ck-restaurant-card"
      style={compact ? { width: 250, flexShrink: 0 } : undefined}
      onClick={() => navigate(`/student/restaurant/${cafe.id}`)}
    >
      <div className="ck-restaurant-card__media" style={compact ? { height: 140 } : undefined}>
        <FoodImage
          src={cafe.image}
          alt={cafe.name}
          className="ck-restaurant-card__img"
        />
        <div className="ck-restaurant-card__gradient">
          {cafe.offerText && (
            <span className="ck-restaurant-card__offer">{cafe.offerText}</span>
          )}
          {!cafe.isOnline && (
            <span
              style={{
                background: 'rgba(23,26,41,0.85)',
                color: '#fff',
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 8px',
                borderRadius: 6,
              }}
            >
              CLOSED
            </span>
          )}
        </div>
        <button
          type="button"
          className="ck-fav-btn"
          aria-label={isFav ? 'Remove from favourites' : 'Save to favourites'}
          onClick={(e) => {
            e.stopPropagation();
            toggleFavouriteCafe(cafe.id);
          }}
        >
          <Heart
            size={16}
            fill={isFav ? '#E43B4F' : 'none'}
            color={isFav ? '#E43B4F' : '#FFFFFF'}
          />
        </button>
      </div>
      <div className="ck-restaurant-card__body">
        <h3 className="ck-restaurant-card__name">{cafe.name}</h3>
        <div className="ck-restaurant-card__meta">
          <RatingChip rating={cafe.rating} compact />
          <span>•</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Clock size={13} color="var(--color-text-secondary)" />
            {cafe.deliveryTime} mins
          </span>
          <span>•</span>
          <span style={{ color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            {cafe.distance}
          </span>
        </div>
        <div className="ck-restaurant-card__cuisines">
          {cafe.pureVeg && (
            <span style={{ color: 'var(--color-veg)', fontWeight: 700, marginRight: 6 }}>
              Pure Veg •
            </span>
          )}
          {cafe.cuisines.join(', ')}
        </div>
      </div>
    </article>
  );
}