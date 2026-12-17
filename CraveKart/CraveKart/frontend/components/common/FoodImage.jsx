import { useState } from 'react';
import { Utensils } from 'lucide-react';
export default function FoodImage({
  src,
  alt,
  style = {},
  className = '',
  iconSize = 28,
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={className}
        style={{
          background: 'linear-gradient(135deg, #FFF3E8 0%, #FFE0C2 100%)',
          color: 'var(--color-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          ...style,
        }}
        aria-label={alt}
      >
        <Utensils size={iconSize} />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={{ objectFit: 'cover', ...style }}
      onError={() => setFailed(true)}
      loading="lazy"
    />
  );
}
