
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { formatCurrency } from '../../utils/formatters';
import './Food.css';

export default function CartBar() {
  const { cartGroups, restaurantCount, totalItems, getBill } = useCart();
  const { hybePoints } = useData();
  const navigate = useNavigate();
  const location = useLocation();

  if (totalItems === 0) return null;

  if (
    location.pathname.startsWith('/student/cart') ||
    location.pathname.startsWith('/student/checkout') ||
    location.pathname.startsWith('/student/payment')
  ) {
    return null;
  }

  const bill = getBill(hybePoints);

  const subtitle =
    restaurantCount === 1
      ? `From ${cartGroups[0]?.cafeName}`
      : `From ${restaurantCount} restaurants (${cartGroups.map((g) => g.cafeName).join(', ')})`;

  return (
    <div className="ck-cart-bar-wrap">
      <button
        type="button"
        className="ck-cart-bar animate-slide-up"
        onClick={() => navigate('/student/cart')}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <ShoppingBag size={18} style={{ flexShrink: 0 }} />

          <div style={{ textAlign: 'left', minWidth: 0 }}>
            <div>
              {totalItems} {totalItems === 1 ? 'Item' : 'Items'}
              {restaurantCount > 1 ? ` • ${restaurantCount} Cafes` : ''} | {formatCurrency(bill.itemTotal)}
            </div>

            <div
              style={{
                fontSize: 11,
                opacity: 0.92,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: 260,
              }}
            >
              {subtitle}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 14, flexShrink: 0 }}>
          <span>View Cart</span>
          <ArrowRight size={16} />
        </div>
      </button>
    </div>
  );
}

            