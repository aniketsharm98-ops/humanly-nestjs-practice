import { useState } from 'react';
import { ImageOff } from 'lucide-react';

export default function SafeImage({ src, alt = '', className = '', style, fallback = null }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      fallback || (
        <div
          className={className}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
            background: 'var(--bg-muted)',
            ...style,
          }}
          aria-label={alt || 'Image unavailable'}
        >
          <ImageOff size={24} />
        </div>
      )
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={style}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
