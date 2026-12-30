import { useId } from 'react';
import type { PaintFlavour } from '../data/paints';

interface PaintedHeroTitleProps {
  flavour: PaintFlavour;
}

const SATELLITE_DROPLETS = [
  { cx: 146, cy: 128, r: 9.5, ci: 0 },
  { cx: 214, cy: 78, r: 5.2, ci: 2 },
  { cx: 318, cy: 72, r: 10.5, ci: 1 },
  { cx: 794, cy: 62, r: 7.2, ci: 3 },
  { cx: 956, cy: 118, r: 9.8, ci: 0 },
  { cx: 1044, cy: 204, r: 6.2, ci: 2 },
  { cx: 108, cy: 368, r: 11, ci: 2 },
  { cx: 186, cy: 492, r: 6.8, ci: 3 },
  { cx: 344, cy: 556, r: 8.8, ci: 0 },
  { cx: 762, cy: 548, r: 11.5, ci: 1 },
  { cx: 974, cy: 518, r: 8.4, ci: 2 },
  { cx: 1046, cy: 414, r: 5.5, ci: 3 },
  { cx: 248, cy: 266, r: 4.5, ci: 1 },
  { cx: 914, cy: 306, r: 5.0, ci: 0 },
  { cx: 472, cy: 576, r: 6.0, ci: 2 },
  { cx: 618, cy: 70, r: 4.2, ci: 1 },
  { cx: 882, cy: 190, r: 4.8, ci: 3 },
  { cx: 158, cy: 246, r: 3.8, ci: 0 },
] as const;

/**
 * Behind-splatter display title combining the attached Estrella brushed calligraphy
 * rhythm with poured marbled acrylic texture, faint pencil-guideline contour accents,
 * organic pooled paint borders, and flying droplets matching the marbled "A" study.
 */
export function PaintedHeroTitle({ flavour }: PaintedHeroTitleProps) {
  const reactId = useId().replace(/:/g, '');
  const [c1, c2, c3] = flavour.paintGrad;
  const palette = [flavour.tubeAccentHex, c1, c2, c3];
  const uid = `pt-${flavour.id}-${reactId}`;
  const line1 = flavour.lines[0];
  const line2 = flavour.lines[1];

  const size1 = line1.length >= 9 ? 164 : line1.length >= 7 ? 194 : 222;
  const size2 = line2.length >= 8 ? 174 : line2.length >= 6 ? 204 : 234;

  return (
    <svg
      viewBox="0 0 1180 640"
      className="painted-title-svg"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id={`${uid}-grad1`} x1="0%" y1="0%" x2="100%" y2="85%">
          <stop offset="0%" stopColor={flavour.tubeAccentHex} />
          <stop offset="30%" stopColor={c1} />
          <stop offset="68%" stopColor={c2} />
          <stop offset="100%" stopColor={c3} />
        </linearGradient>

        <linearGradient id={`${uid}-grad2`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={c3} />
          <stop offset="32%" stopColor={c2} />
          <stop offset="70%" stopColor={c1} />
          <stop offset="100%" stopColor={flavour.tubeAccentHex} />
        </linearGradient>

        {/* Poured marbled swirling acrylic ribbons matching the poured letter "A" artwork */}
        <pattern
          id={`${uid}-marble`}
          width="148"
          height="128"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-14)"
        >
          <rect width="148" height="128" fill={`url(#${uid}-grad1)`} />
          <path
            d="M-20 18 C22 -10 58 46 98 14 C126 -8 148 22 170 8 L170 50 C136 74 96 22 58 58 C24 88 -6 46 -20 56 Z"
            fill={c3}
            opacity="0.86"
          />
          <path
            d="M-20 42 C18 68 54 12 94 42 C124 64 146 34 170 50 L170 82 C136 96 98 54 62 84 C26 114 -4 68 -20 78 Z"
            fill={flavour.tubeAccentHex}
            opacity="0.88"
          />
          <path
            d="M-20 88 C22 60 66 112 108 76 C132 54 150 96 170 82 L170 116 C134 134 94 86 54 118 C18 146 -8 106 -20 116 Z"
            fill={c1}
            opacity="0.92"
          />
          <path
            d="M-15 28 C25 10 62 46 102 20 C128 4 146 28 166 14"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.8"
            strokeLinecap="round"
            opacity="0.44"
          />
          <path
            d="M-15 94 C26 76 68 116 112 86 C134 70 148 100 166 88"
            fill="none"
            stroke={c2}
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.76"
          />
        </pattern>
      </defs>

      <g style={{ filter: `drop-shadow(0 12px 14px ${c3}42)` }}>
        {/* Scattered acrylic droplets around the marbled lettering (zero vertical drips) */}
        {SATELLITE_DROPLETS.map((dot, idx) => {
          const fillCol = palette[dot.ci % palette.length];
          return (
            <g key={idx}>
              <circle
                cx={dot.cx}
                cy={dot.cy}
                r={dot.r}
                fill={fillCol}
                stroke={c3}
                strokeWidth="1.5"
                opacity="0.92"
              />
              <circle
                cx={dot.cx - dot.r * 0.28}
                cy={dot.cy - dot.r * 0.28}
                r={Math.max(1.2, dot.r * 0.24)}
                fill="#ffffff"
                opacity="0.74"
              />
            </g>
          );
        })}

        {/* Line 1: Sweeping Estrella calligraphy filled with poured marbled acrylic */}
        <g transform="translate(535, 248) rotate(-5.2)">
          {/* Faint graphite sketch baseline echoes from the poured "A" artwork */}
          <line
            x1="-320"
            y1="14"
            x2="330"
            y2="4"
            stroke={c3}
            strokeWidth="1.4"
            opacity="0.22"
          />

          {/* Pooled thick paint contour underlayer */}
          <text
            textAnchor="middle"
            className="font-estrella"
            fontSize={size1}
            fill={c3}
            stroke={c3}
            strokeWidth="15"
            strokeLinejoin="round"
            transform="translate(-4, 8)"
            opacity="0.54"
          >
            {line1}
          </text>

          {/* Multi-hue marbled acrylic pour fill */}
          <text
            textAnchor="middle"
            className="font-estrella"
            fontSize={size1}
            fill={`url(#${uid}-marble)`}
            stroke={c3}
            strokeWidth="6"
            strokeLinejoin="round"
          >
            {line1}
          </text>

          {/* Crisp wet acrylic specular ridge highlights */}
          <text
            textAnchor="middle"
            className="font-estrella"
            fontSize={size1}
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.2"
            strokeDasharray="18 28 38 20"
            opacity="0.54"
            transform="translate(2, -3)"
          >
            {line1}
          </text>
        </g>

        {/* Line 2: Counter-tilted Estrella marbled display line */}
        <g transform="translate(640, 464) rotate(3.6)">
          <line
            x1="-290"
            y1="16"
            x2="310"
            y2="10"
            stroke={c3}
            strokeWidth="1.4"
            opacity="0.22"
          />

          <text
            textAnchor="middle"
            className="font-estrella"
            fontSize={size2}
            fill={c3}
            stroke={c3}
            strokeWidth="15"
            strokeLinejoin="round"
            transform="translate(4, 8)"
            opacity="0.54"
          >
            {line2}
          </text>

          <text
            textAnchor="middle"
            className="font-estrella"
            fontSize={size2}
            fill={`url(#${uid}-marble)`}
            stroke={c3}
            strokeWidth="6"
            strokeLinejoin="round"
          >
            {line2}
          </text>

          <text
            textAnchor="middle"
            className="font-estrella"
            fontSize={size2}
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.4"
            strokeDasharray="20 26 36 18"
            opacity="0.52"
            transform="translate(-2, -3)"
          >
            {line2}
          </text>
        </g>
      </g>
    </svg>
  );
}
