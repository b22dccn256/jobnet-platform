'use client';

import { useState, type ReactNode } from 'react';
import { resolveAssetUrl } from '@/lib/format';

interface SmartAvatarProps {
  src?: string | null;
  name?: string | null;
  className?: string;
  style?: React.CSSProperties;
  fallbackIcon?: ReactNode;
}

const BRAND_GRADIENTS: Array<[string, string]> = [
  ['#2563eb', '#4f46e5'],
  ['#059669', '#0d9488'],
  ['#0284c7', '#2563eb'],
  ['#7c3aed', '#6366f1'],
  ['#d97706', '#ea580c'],
  ['#e11d48', '#db2777'],
  ['#0f766e', '#0891b2'],
  ['#334155', '#1e293b'],
];

function pickGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const [from, to] = BRAND_GRADIENTS[hash % BRAND_GRADIENTS.length];
  return `linear-gradient(135deg, ${from}, ${to})`;
}

function getInitials(label: string): string {
  const words = label.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'J';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

/**
 * Deep avatar/logo display module: resolves storage keys or external URLs,
 * resets error state whenever `src` changes, and falls back to a deterministic
 * brand-gradient monogram or icon on load failure.
 */
export default function SmartAvatar({
  src,
  name,
  className = '',
  style,
  fallbackIcon,
}: SmartAvatarProps) {
  const resolved = resolveAssetUrl(src);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(resolved && failedSrc !== resolved);

  const label = (name || '').trim();
  const initials = getInitials(label);
  const fallbackStyle: React.CSSProperties | undefined = !showImage
    ? {
        background: pickGradient(label || 'JobNet'),
        color: '#ffffff',
        borderColor: 'transparent',
        boxShadow: '0 4px 12px -4px rgba(15, 23, 42, 0.25)',
        ...style,
      }
    : style;

  return (
    <div className={className} style={fallbackStyle}>
      {showImage ? (
        <img
          src={resolved}
          alt={label || 'Avatar'}
          loading="lazy"
          onError={() => setFailedSrc(resolved)}
        />
      ) : (
        fallbackIcon || (
          <span style={{ color: '#ffffff', fontWeight: 700, letterSpacing: '-0.02em' }}>
            {initials}
          </span>
        )
      )}
    </div>
  );
}
