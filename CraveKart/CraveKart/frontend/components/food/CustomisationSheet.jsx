import { useEffect, useState } from 'react';
import { calculateItemUnitPrice, formatCurrency } from '../../utils/formatters';
import BottomSheet from '../common/BottomSheet';
import VegMark from './VegMark';
export default function CustomisationSheet({ isOpen, onClose, item, onConfirm }) {
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedAddons, setSelectedAddons] = useState([]);
  useEffect(() => {
    if (!item) return;
    setSelectedVariant(item.variants?.[0] || null);
    setSelectedAddons([]);
  }, [item]);
  if (!item) return null;
  const toggleAddon = (addon) => {
    setSelectedAddons((prev) =>
      prev.some((a) => a.id === addon.id)
        ? prev.filter((a) => a.id !== addon.id)
        : [...prev, addon]
    );
  };
  const totalPrice = calculateItemUnitPrice(item, selectedVariant, selectedAddons);
  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Customise your order"
      footer={
        <button
          type="button"
          className="btn btn-primary btn-lg btn-block"
          onClick={() => onConfirm(item, selectedVariant, selectedAddons)}
        >
          Add Item • {formatCurrency(totalPrice)}
        </button>
      }
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <VegMark isVeg={item.isVeg} />
        <strong style={{ fontSize: 16 }}>{item.name}</strong>
      </div>
      {item.variants && item.variants.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>
            Size / Portion <span style={{ color: 'var(--color-primary)' }}>• Required</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {item.variants.map((v) => {
              const checked = selectedVariant?.id === v.id;
              return (
                <label
                  key={v.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: `1.5px solid ${checked ? 'var(--color-primary)' : 'var(--color-border)'}`,
                    background: checked ? 'var(--color-primary-light)' : '#fff',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="radio"
                      name="variant"
                      checked={checked}
                      onChange={() => setSelectedVariant(v)}
                      style={{ accentColor: 'var(--color-primary)' }}
                    />
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{v.name}</span>
                  </div>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>{formatCurrency(v.price)}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}
      {item.addons && item.addons.length > 0 && (
        <div>
          <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 8 }}>
            Add-ons <span style={{ color: 'var(--color-text-muted)', fontWeight: 500 }}>• Optional</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {item.addons.map((addon) => {
              const checked = selectedAddons.some((a) => a.id === addon.id);
              return (
                <label
                  key={addon.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: 10,
                    border: `1.5px solid ${checked ? 'var(--color-primary)' : 'var(--color-border)'}`,
                    background: checked ? 'var(--color-primary-light)' : '#fff',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAddon(addon)}
                      style={{ accentColor: 'var(--color-primary)' }}
                    />
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{addon.name}</span>
                  </div>
                  <span style={{ fontWeight: 700, fontSize: 13 }}>
                    +{formatCurrency(addon.price)}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </BottomSheet>
  );
}