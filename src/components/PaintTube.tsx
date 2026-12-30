import { useId } from 'react';
import type { PaintFlavour } from '../data/paints';

interface PaintTubeProps {
  flavour: PaintFlavour;
  className?: string;
}

/**
 * Vintage crushed/squeezed silver aluminum artist paint tube modeled directly after
 * the classic Roberson & Co. London copperplate tube reference: ribbed metal screw cap,
 * bright pigment colour collar band, aged cream serif label with hairline double rules,
 * crumpled/dented aluminum lower barrel, and folded flat crimped bottom seal.
 */
export function PaintTube({ flavour, className = 'h-full w-full' }: PaintTubeProps) {
  const reactId = useId().replace(/:/g, '');
  const uid = `vt-${flavour.id}-${reactId}`;
  const dentShift = ((flavour.id * 17) % 14) - 7;
  const dentFlip = flavour.id % 2 === 0 ? 1 : -1;
  const line1 = flavour.lines[0].toUpperCase();
  const line2 = flavour.lines[1].toUpperCase();

  return (
    <svg
      viewBox="0 0 180 430"
      className={className}
      role="img"
      aria-label={`${flavour.name} ${flavour.pigmentCode} vintage 60 ml paint tube`}
    >
      <defs>
        {/* Brushed silver aluminum cylindrical gradient */}
        <linearGradient id={`${uid}-metal`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4f6070" />
          <stop offset="14%" stopColor="#8fa0af" />
          <stop offset="30%" stopColor="#d5dde4" />
          <stop offset="44%" stopColor="#f7fafc" />
          <stop offset="56%" stopColor="#a7b7c6" />
          <stop offset="76%" stopColor="#6c7d8f" />
          <stop offset="90%" stopColor="#c4cfd8" />
          <stop offset="100%" stopColor="#4b5a69" />
        </linearGradient>

        {/* Ribbed metal screw cap gradient */}
        <linearGradient id={`${uid}-cap`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#3e4b57" />
          <stop offset="26%" stopColor="#b8c4cf" />
          <stop offset="48%" stopColor="#f2f6f9" />
          <stop offset="70%" stopColor="#728291" />
          <stop offset="100%" stopColor="#3a4550" />
        </linearGradient>

        {/* Shoulder conical metallic sheen */}
        <linearGradient id={`${uid}-shoulder`} x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor="#788896" />
          <stop offset="38%" stopColor="#eef3f7" />
          <stop offset="68%" stopColor="#8ea0b0" />
          <stop offset="100%" stopColor="#4f5f6e" />
        </linearGradient>

        {/* Pigment shoulder band with wrap-around highlight */}
        <linearGradient id={`${uid}-band`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={flavour.tubeDarkHex} />
          <stop offset="22%" stopColor={flavour.tubeBodyHex} />
          <stop offset="46%" stopColor={flavour.tubeAccentHex} />
          <stop offset="78%" stopColor={flavour.tubeBodyHex} />
          <stop offset="100%" stopColor={flavour.tubeDarkHex} />
        </linearGradient>

        {/* Aged ivory-parchment wrap label */}
        <linearGradient id={`${uid}-paper`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#b8b6ad" />
          <stop offset="14%" stopColor="#e5e1d4" />
          <stop offset="42%" stopColor="#f7f3e8" />
          <stop offset="68%" stopColor="#e8e2d3" />
          <stop offset="88%" stopColor="#ccc8bc" />
          <stop offset="100%" stopColor="#9fa19b" />
        </linearGradient>

        {/* Lower crushed aluminum foil dents */}
        <linearGradient id={`${uid}-dent-light`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.72" />
          <stop offset="45%" stopColor="#dde6ee" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#324354" stopOpacity="0.62" />
        </linearGradient>
        <linearGradient id={`${uid}-dent-dark`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#293847" stopOpacity="0.68" />
          <stop offset="50%" stopColor="#7b8ea0" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#eef4f9" stopOpacity="0.66" />
        </linearGradient>
        <linearGradient id={`${uid}-crease`} x1="0%" y1="0%" x2="100%" y2="20%">
          <stop offset="0%" stopColor="#2b3a49" stopOpacity="0.55" />
          <stop offset="50%" stopColor="#f5f9fc" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#3d4e5e" stopOpacity="0.48" />
        </linearGradient>

        <clipPath id={`${uid}-body-clip`}>
          <path d="M26 106 L154 106 L160 390 L20 390 Z" />
        </clipPath>
      </defs>

      {/* Ribbed vintage metal screw cap */}
      <g>
        <rect x="64" y="14" width="52" height="32" rx="4" fill={`url(#${uid}-cap)`} stroke="#3c4854" strokeWidth="1" />
        {/* Top fluted rim overhang */}
        <rect x="59" y="6" width="62" height="14" rx="4" fill={`url(#${uid}-cap)`} stroke="#3c4854" strokeWidth="1" />
        {/* Crisp vertical knurling teeth */}
        <g stroke="#2c3742" strokeWidth="1.4" opacity="0.7">
          {Array.from({ length: 13 }).map((_, i) => (
            <line key={i} x1={63 + i * 4.5} y1={8} x2={63 + i * 4.5} y2={18} />
          ))}
        </g>
        <line x1="60" y1="8.5" x2="120" y2="8.5" stroke="#ffffff" strokeWidth="1.2" opacity="0.65" />
      </g>

      {/* Neck ring & embossed aluminum shoulder */}
      <rect x="70" y="45" width="40" height="13" rx="2" fill={`url(#${uid}-metal)`} stroke="#4b5a68" strokeWidth="0.9" />
      <path
        d="M70 58 L110 58 L154 106 L26 106 Z"
        fill={`url(#${uid}-shoulder)`}
        stroke="#4b5a68"
        strokeWidth="1"
      />
      {/* Highlight crescent on shoulder */}
      <path d="M74 60 L96 60 L118 104 L60 104 Z" fill="#ffffff" opacity="0.32" />
      {/* Tiny embossed foundry ridge marks */}
      <path d="M46 84 Q90 73 134 84" fill="none" stroke="#425160" strokeWidth="1.6" opacity="0.35" strokeDasharray="3 4" />
      <path d="M40 94 Q90 83 140 94" fill="none" stroke="#ffffff" strokeWidth="1.2" opacity="0.55" />

      {/* Main barrel base */}
      <g clipPath={`url(#${uid}-body-clip)`}>
        <rect x="18" y="106" width="144" height="286" fill={`url(#${uid}-metal)`} />

        {/* 1. Painted pigment collar band (upper shoulder) */}
        <path
          d="M20 106 Q90 98 160 106 L160 162 Q90 154 20 162 Z"
          fill={`url(#${uid}-band)`}
        />
        {/* Subtle horizontal brushstroke glaze & vintage pencil tally mark */}
        <path d="M24 126 Q90 118 156 126" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.22" />
        <path d="M24 148 Q90 140 156 148" fill="none" stroke="#000000" strokeWidth="1.6" opacity="0.16" />
        <path
          d="M44 128 L52 124 L47 139 L56 135 M62 122 L68 144"
          fill="none"
          stroke="#211812"
          strokeWidth="1.15"
          strokeLinecap="round"
          opacity="0.38"
        />

        {/* 2. Aged cream wrap paper label */}
        <path
          d="M18 160 Q90 152 162 160 L162 252 Q90 244 18 252 Z"
          fill={`url(#${uid}-paper)`}
        />
        {/* Classic double hairline ink borders */}
        <path d="M20 165 Q90 157 160 165" fill="none" stroke="#221e1b" strokeWidth="2" />
        <path d="M20 170 Q90 162 160 170" fill="none" stroke="#221e1b" strokeWidth="0.9" opacity="0.7" />
        <path d="M20 218 Q90 210 160 218" fill="none" stroke="#221e1b" strokeWidth="0.8" opacity="0.65" />
        <path d="M20 244 Q90 236 160 244" fill="none" stroke="#221e1b" strokeWidth="1.1" opacity="0.8" />
        <path d="M20 249 Q90 241 160 249" fill="none" stroke="#221e1b" strokeWidth="2.1" />

        {/* Classic serif label typography */}
        <text
          x="90"
          y="188"
          textAnchor="middle"
          className="font-serif-label"
          fontSize={line1.length > 8 ? '11.5' : '13.5'}
          fontWeight="900"
          letterSpacing="0.8"
          fill="#1b1816"
        >
          {line1}
        </text>
        <text
          x="90"
          y="206"
          textAnchor="middle"
          className="font-serif-label"
          fontSize={line2.length > 8 ? '11.5' : '13.5'}
          fontWeight="900"
          letterSpacing="0.8"
          fill="#1b1816"
        >
          {line2}
        </text>
        <text
          x="90"
          y="228"
          textAnchor="middle"
          className="font-serif-label"
          fontSize="7.6"
          fontWeight="700"
          letterSpacing="0.6"
          fill="#26211e"
        >
          ALDER &amp; CO. Ltd.
        </text>
        <text
          x="90"
          y="238"
          textAnchor="middle"
          className="font-serif-label"
          fontSize="6.1"
          fontWeight="600"
          fill="#403833"
        >
          {flavour.pigmentCode} · Long Acre, London
        </text>

        {/* Subtle label edge shadow onto crumpled foil */}
        <path d="M18 252 Q90 244 162 252 L162 260 Q90 252 18 260 Z" fill="#1e2a36" opacity="0.32" />

        {/* 3. Realistic crumpled/squeezed silver aluminum lower barrel */}
        <g transform={dentFlip === -1 ? 'translate(180, 0) scale(-1, 1)' : undefined}>
          {/* Deep pinched valley shadow */}
          <path
            d={`M26 266 Q${76 + dentShift} 290 ${106 + dentShift} 268 T156 306 L152 356 Q96 ${332 + dentShift} 32 362 Z`}
            fill={`url(#${uid}-dent-dark)`}
          />
          {/* High specular crinkled aluminum ridges */}
          <path
            d={`M38 258 L${82 + dentShift} 292 L58 328 L128 310 L146 264 L108 286 Z`}
            fill={`url(#${uid}-dent-light)`}
            opacity="0.92"
          />
          <path
            d={`M32 308 L${72 - dentShift} 348 L122 326 L152 356 L108 378 L42 366 Z`}
            fill={`url(#${uid}-dent-light)`}
            opacity="0.86"
          />
          {/* Sharp metallic fold lines */}
          <path
            d={`M28 284 Q${70 + dentShift} 262 ${118 - dentShift} 302 T154 294`}
            fill="none"
            stroke={`url(#${uid}-crease)`}
            strokeWidth="3.5"
            opacity="0.78"
          />
          <path
            d={`M34 328 Q82 ${356 - dentShift} 124 316 T156 346`}
            fill="none"
            stroke={`url(#${uid}-crease)`}
            strokeWidth="4.2"
            opacity="0.74"
          />
          <path
            d={`M26 356 Q${74 + dentShift} 336 122 368 T156 364`}
            fill="none"
            stroke={`url(#${uid}-crease)`}
            strokeWidth="3"
            opacity="0.68"
          />
          {/* Crisp dark crease shadows */}
          <path
            d={`M54 268 Q78 ${298 + dentShift} 128 282`}
            fill="none"
            stroke="#243342"
            strokeWidth="2.4"
            opacity="0.45"
          />
          <path
            d={`M40 340 Q94 316 142 358`}
            fill="none"
            stroke="#243342"
            strokeWidth="2.8"
            opacity="0.42"
          />
          {/* Tiny authentic dried smudge of tube's own pigment on the silver metal */}
          <ellipse cx={68 + dentShift} cy="296" rx="9" ry="3.5" fill={flavour.tubeBodyHex} opacity="0.28" transform="rotate(-14 68 296)" />
          <ellipse cx={116 - dentShift} cy="348" rx="6" ry="2.2" fill={flavour.tubeBodyHex} opacity="0.24" transform="rotate(19 116 348)" />
        </g>

        {/* Left & right outer foil rim definition */}
        <line x1="25" y1="106" x2="21" y2="390" stroke="#2c3b4a" strokeWidth="1.2" opacity="0.45" />
        <line x1="155" y1="106" x2="159" y2="390" stroke="#2c3b4a" strokeWidth="1.2" opacity="0.45" />
      </g>

      {/* Crimped folded flat aluminum bottom edge */}
      <g>
        <path
          d="M16 388 L164 388 L166 414 L14 414 Z"
          fill={`url(#${uid}-metal)`}
          stroke="#465666"
          strokeWidth="1"
        />
        {/* Rolled bottom fold lip */}
        <rect x="13" y="396" width="154" height="10" rx="2" fill={`url(#${uid}-metal)`} opacity="0.88" />
        <line x1="15" y1="391" x2="165" y2="391" stroke="#303e4d" strokeWidth="1.3" opacity="0.6" />
        <line x1="15" y1="406" x2="165" y2="406" stroke="#2c3947" strokeWidth="1.8" opacity="0.55" />
        <line x1="15" y1="412" x2="165" y2="412" stroke="#f7fafc" strokeWidth="1.2" opacity="0.68" />
        {/* Faint crimp vertical ticks */}
        <g stroke="#394957" strokeWidth="1.2" opacity="0.32">
          {Array.from({ length: 16 }).map((_, i) => (
            <line key={i} x1={22 + i * 9} y1={390} x2={22 + i * 9} y2={412} />
          ))}
        </g>
      </g>
    </svg>
  );
}
