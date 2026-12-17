import VegMark from '../food/VegMark';
import { FLAVOUR_OPTIONS, MOOD_OPTIONS } from '../../services/mockData';
import { formatCurrency } from '../../utils/formatters';
const BUDGET_PRESETS = [100, 150, 200, 300];
export default function MoodSelector({
  mood,
  onMoodChange,
  flavour,
  onFlavourChange,
  diet,
  onDietChange,
  budget,
  onBudgetChange,
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Mood cards */}
      <div>
        <div className="form-label" style={{ marginBottom: 8 }}>
          1. HOW ARE YOU FEELING RIGHT NOW?
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))',
            gap: 10,
          }}
        >
          {MOOD_OPTIONS.map((m) => {
            const active = mood === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onMoodChange(active ? null : m.id)}
                style={{
                  padding: '12px 12px',
                  borderRadius: 12,
                  border: `1.5px solid ${active ? m.accent : 'var(--color-border)'}`,
                  background: active ? 'var(--color-primary-light)' : '#fff',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  transition: 'all 0.15s ease',
                }}
              >
                <span style={{ fontSize: 24 }}>{m.emoji}</span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 13, color: 'var(--color-text-primary)' }}>
                    {m.label}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--color-text-secondary)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {m.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      {/* Flavour chips */}
      <div>
        <div className="form-label" style={{ marginBottom: 8 }}>
          2. CRAVING FLAVOUR
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`ck-chip ${!flavour ? 'ck-chip--active' : ''}`}
            onClick={() => onFlavourChange(null)}
          >
            Any Flavour
          </button>
          {FLAVOUR_OPTIONS.map((flav) => (
            <button
              key={flav}
              type="button"
              className={`ck-chip ${flavour === flav ? 'ck-chip--active' : ''}`}
              onClick={() => onFlavourChange(flavour === flav ? null : flav)}
            >
              {flav}
            </button>
          ))}
        </div>
      </div>
      {/* Diet selector */}
      <div>
        <div className="form-label" style={{ marginBottom: 8 }}>
          3. DIETARY PREFERENCE
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { id: 'both', label: 'Both (Veg & Non-Veg)' },
            { id: 'veg', label: 'Pure Veg', veg: true },
            { id: 'nonveg', label: 'Non-Veg', veg: false },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`ck-chip ${diet === opt.id ? 'ck-chip--active' : ''}`}
              onClick={() => onDietChange(opt.id)}
            >
              {opt.veg !== undefined && <VegMark isVeg={opt.veg} size={13} />}
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </div>
      {/* Budget selector */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 8,
          }}
        >
          <span className="form-label" style={{ margin: 0 }}>
            4. MAX BUDGET
          </span>
          <strong style={{ fontSize: 13, color: 'var(--color-primary)' }}>
            Up to {formatCurrency(budget)}
          </strong>
        </div>
        <input
          type="range"
          min={50}
          max={350}
          step={10}
          value={budget}
          onChange={(e) => onBudgetChange(Number(e.target.value))}
          style={{ width: '100%', accentColor: 'var(--color-primary)', marginBottom: 8 }}
        />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {BUDGET_PRESETS.map((amt) => (
            <button
              key={amt}
              type="button"
              className={`ck-chip ${budget === amt ? 'ck-chip--active' : ''}`}
              onClick={() => onBudgetChange(amt)}
            >
              Under {formatCurrency(amt)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}