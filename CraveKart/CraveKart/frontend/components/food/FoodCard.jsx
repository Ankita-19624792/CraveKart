import { Sparkles, Star } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import FoodImage from '../common/FoodImage';
import QuantityStepper from './QuantityStepper';
import VegMark from './VegMark';
import './Food.css';
export default function FoodCard({
  item,
  cafe,
  quantity = 0,
  onAddClick,
  onIncrement,
  onDecrement,
  onOpenDetails,
}) {
  const hasCustomisation =
    (item.variants && item.variants.length > 0) ||
    (item.addons && item.addons.length > 0);
  return (
    <div className="ck-food-row">
      <div
        className="ck-food-row__info"
        onClick={() => onOpenDetails?.(item)}
        style={{ cursor: onOpenDetails ? 'pointer' : 'default' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <VegMark isVeg={item.isVeg} size={15} />
          {item.isBestseller && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                fontSize: 11,
                fontWeight: 800,
                color: '#E55A00',
              }}
            >
              <Sparkles size={12} /> Bestseller
            </span>
          )}
        </div>
        <h4
          style={{
            margin: '0 0 4px',
            fontSize: 15,
            fontWeight: 800,
            color: 'var(--color-text-primary)',
          }}
        >
          {item.name}
        </h4>
        <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--color-text-primary)' }}>
          {formatCurrency(item.price)}
        </div>
        {item.rating && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              marginTop: 4,
              fontSize: 12,
              fontWeight: 700,
              color: 'var(--color-veg)',
            }}
          >
            <Star size={12} fill="var(--color-veg)" color="var(--color-veg)" />
            <span>{item.rating}</span>
            {item.ratingCount && (
              <span style={{ color: 'var(--color-text-muted)', fontWeight: 500 }}>
                ({item.ratingCount})
              </span>
            )}
          </div>
        )}
        {item.description && (
          <p
            style={{
              margin: '6px 0 0',
              fontSize: 12,
              color: 'var(--color-text-secondary)',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {item.description}
          </p>
        )}
      </div>
      <div className="ck-food-row__media">
        <FoodImage
          src={item.image}
          alt={item.name}
          className="ck-food-row__img"
          style={{ opacity: item.inStock && cafe?.isOnline ? 1 : 0.45 }}
        />
        <div className="ck-food-row__stepper-wrap">
          <QuantityStepper
            quantity={quantity}
            disabled={!item.inStock || !cafe?.isOnline}
            onAdd={() => onAddClick(item)}
            onIncrement={() => onIncrement(item)}
            onDecrement={() => onDecrement(item)}
          />
          {hasCustomisation && item.inStock && cafe?.isOnline && (
            <span style={{ fontSize: 10, color: 'var(--color-text-muted)', marginTop: 3 }}>
              Customisable
            </span>
          )}
        </div>
      </div>
    </div>
  );
}