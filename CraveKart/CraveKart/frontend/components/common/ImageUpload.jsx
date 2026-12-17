import { useRef } from 'react';
import { Camera, X } from 'lucide-react';
const SAMPLE_FOOD_PHOTOS = [
  {
    label: 'Biryani Photo',
    url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80',
  },
  {
    label: 'Cold Coffee',
    url: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=400&q=80',
  },
];
export default function ImageUpload({
  value,
  onChange,
  label = 'Upload Photo',
  helperText = '',
  allowSampleQuickPick = false,
}) {
  const inputRef = useRef(null);
  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFile}
      />
      {value ? (
        <div
          style={{
            position: 'relative',
            width: '100%',
            height: 150,
            borderRadius: 'var(--radius-card)',
            overflow: 'hidden',
            border: '1px solid var(--color-border)',
          }}
        >
          <img
            src={value}
            alt="Uploaded preview"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Remove photo"
            style={{
              position: 'absolute',
              top: 8,
              right: 8,
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: 'rgba(23,26,41,0.75)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          style={{
            border: '1.5px dashed var(--color-border-strong)',
            borderRadius: 'var(--radius-card)',
            padding: '18px 14px',
            background: 'var(--color-bg-subtle)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            color: 'var(--color-text-secondary)',
          }}
        >
          <Camera size={24} color="var(--color-primary)" />
          <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--color-text-primary)' }}>
            {label}
          </span>
          {helperText && <span style={{ fontSize: 11 }}>{helperText}</span>}
        </button>
      )}
      {allowSampleQuickPick && !value && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>Quick test photo:</span>
          {SAMPLE_FOOD_PHOTOS.map((s) => (
            <button
              key={s.label}
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ padding: '4px 10px', fontSize: 11 }}
              onClick={() => onChange(s.url)}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}