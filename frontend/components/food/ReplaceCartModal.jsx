import { useCart } from '../../context/CartContext';
import Modal from '../common/Modal';
export default function ReplaceCartModal() {
  const { cart, pendingReplace, confirmReplaceCart, cancelReplaceCart } = useCart();
  return (
    <Modal
      isOpen={Boolean(pendingReplace)}
      onClose={cancelReplaceCart}
      title="Replace cart items?"
      maxWidth={380}
    >
      <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--color-text-secondary)' }}>
        Your cart contains dishes from <strong>{cart.cafeName}</strong>. Do you want to discard
        the selection and add dishes from <strong>{pendingReplace?.cafe?.name}</strong>?
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <button className="btn btn-secondary" onClick={cancelReplaceCart}>
          No, Keep
        </button>
        <button className="btn btn-primary" onClick={confirmReplaceCart}>
          Yes, Replace
        </button>
      </div>
    </Modal>
  );
}