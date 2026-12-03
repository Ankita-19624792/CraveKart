import { useEffect } from 'react';
import { X } from 'lucide-react';
import './Common.css';
export default function BottomSheet({ isOpen, onClose, title, children, footer }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);
  if (!isOpen) return null;
  return (
    <div className="ck-backdrop" onClick={onClose}>
      <div
        className="ck-sheet animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="ck-sheet__header">
          <h3 className="ck-sheet__title">{title}</h3>
          <button
            onClick={onClose}
            className="ck-icon-btn"
            style={{ width: 32, height: 32 }}
            aria-label="Close sheet"
          >
            <X size={18} />
          </button>
        </div>
        <div className="ck-sheet__body no-scrollbar">{children}</div>
        {footer && <div className="ck-sheet__footer">{footer}</div>}
      </div>
    </div>
  );
}