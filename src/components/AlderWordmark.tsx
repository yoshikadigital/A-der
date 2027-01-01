import { useId } from 'react';

interface AlderWordmarkProps {
  variant?: 'solid' | 'lacquer';
  className?: string;
}

/**
 * High-contrast condensed modern Didone serif wordmark for "A!der",
 * modeled 1:1 after the original first-hero A!der logotype in The House That Waits:
 * razor-thin left diagonal on A, tall slab-weighted upright stems, crisp hairline serifs,
 * inverted-blade exclamation mark with round ball dot, and high-waisted d, e, r.
 */
export function AlderWordmark({
  variant = 'solid',
  className = 'brand-wordmark-svg',
}: AlderWordmarkProps) {
  const reactId = useId().replace(/:/g, '');
  const gradId = `alder-lacquer-${reactId}`;

  return (
    <svg
      viewBox="0 0 330 156"
      className={className}
      role="img"
      aria-label="A!der"
      fill="none"
    >
      {variant === 'lacquer' && (
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="var(--pigment-accent, #ff5270)" />
            <stop offset="52%" stopColor="var(--pigment, #c8204c)" />
            <stop offset="100%" stopColor="#1b1815" />
          </linearGradient>
        </defs>
      )}
      <text
        x="165"
        y="128"
        textAnchor="middle"
        fill={variant === 'lacquer' ? `url(#${gradId})` : 'currentColor'}
        style={{
          fontFamily: '"Bodoni Moda", "Fraunces", Georgia, "Times New Roman", serif',
          fontWeight: 900,
          fontSize: '138px',
          letterSpacing: '-0.025em',
        }}
        transform="translate(165 0) scale(0.66 1.06) translate(-165 0)"
      >
        A!der
      </text>
    </svg>
  );
}
