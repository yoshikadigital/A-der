function starPoints(count: number, outerR: number, innerR: number, cx = 70, cy = 70): string {
  const pts: string[] = [];
  const total = count * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / total) * Math.PI * 2 - Math.PI / 2;
    pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

const BEST_SELLER_POINTS = starPoints(18, 68, 56, 70, 70);
const COMPLETE_STAMP_POINTS = starPoints(32, 68, 58, 70, 70);

export function IconSprite() {
  return (
    <svg className="hidden" aria-hidden="true">
      <defs>
        <symbol id="ic-box" viewBox="0 0 24 24">
          <path
            d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4 7.5 12 12l8-4.5M12 12v9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </symbol>

        <symbol id="ic-menu" viewBox="0 0 24 24">
          <path
            d="M4 8.5h16M4 15.5h16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </symbol>

        <symbol id="ic-arrow-right" viewBox="0 0 24 24">
          <path
            d="M5 12h14m-6-6 6 6-6 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </symbol>

        <symbol id="ic-arrow-left" viewBox="0 0 24 24">
          <path
            d="M19 12H5m6 6-6-6 6-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </symbol>

        <symbol id="ic-chevron-up" viewBox="0 0 24 24">
          <path
            d="m6 15 6-6 6 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </symbol>

        <symbol id="ic-chevron-down" viewBox="0 0 24 24">
          <path
            d="m6 9 6 6 6-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </symbol>

        <symbol id="ic-close" viewBox="0 0 24 24">
          <path
            d="m6 6 12 12M18 6 6 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </symbol>

        <symbol id="ic-plus" viewBox="0 0 24 24">
          <path
            d="M12 5v14M5 12h14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </symbol>

        <symbol id="ic-minus" viewBox="0 0 24 24">
          <path
            d="M5 12h14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </symbol>

        <symbol id="ic-burst" viewBox="0 0 24 24">
          <path
            d="M12 2v20M2 12h20M4.9 4.9l14.2 14.2M19.1 4.9 4.9 19.1"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
        </symbol>

        <symbol id="ic-check" viewBox="0 0 24 24">
          <path
            d="m5 12.5 4.5 4.5L19 7.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </symbol>

        <symbol id="ic-undo" viewBox="0 0 24 24">
          <path
            d="M7 7 3.5 10.5 7 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4 10.5h9.5a5.5 5.5 0 0 1 0 11H11"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </symbol>

        <symbol id="ic-user" viewBox="0 0 24 24">
          <circle cx="12" cy="8.5" r="3.8" fill="none" stroke="currentColor" strokeWidth="2" />
          <path
            d="M5 19.5c1.6-3.4 4.2-5 7-5s5.4 1.6 7 5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </symbol>

        <symbol id="ic-history" viewBox="0 0 24 24">
          <path
            d="M3.5 12a8.5 8.5 0 1 0 2.5-6l-2.5 2.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M3.5 4.5v4h4M12 7.5V12l3 2"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </symbol>

        <symbol id="ic-logout" viewBox="0 0 24 24">
          <path
            d="M9 20H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4m7 12 4-4-4-4m4 4H9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </symbol>

        <symbol id="ic-trash" viewBox="0 0 24 24">
          <path
            d="M4 7h16m-10 4v6m4-6v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </symbol>
      </defs>
    </svg>
  );
}

export function Icon({ name, className = 'w-5 h-5' }: { name: string; className?: string }) {
  return (
    <svg className={className} aria-hidden="true">
      <use href={`#ic-${name}`} />
    </svg>
  );
}

export function NavWave({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 9" className={className} aria-hidden="true">
      <path
        d="M2 5c6-4 12-4 18 0s12 4 18 0 12-4 18 0 10 3.5 14 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BestSellerSeal({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 140" className={className} aria-label="Best seller">
      <polygon points={BEST_SELLER_POINTS} fill="#c8204c" />
      <text
        x="70"
        y="65"
        textAnchor="middle"
        className="font-anton"
        fontSize="30"
        fill="#fff8f3"
      >
        BEST
      </text>
      <text
        x="70"
        y="95"
        textAnchor="middle"
        className="font-anton"
        fontSize="29"
        fill="#fff8f3"
      >
        SELLER
      </text>
      <path
        d="M44 106q26-8 52 0"
        fill="none"
        stroke="#fff8f3"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CompleteStamp({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 140" className={className} aria-hidden="true">
      <polygon points={COMPLETE_STAMP_POINTS} fill="#c8204c" />
      <path
        d="m46 72 17 17 34-36"
        fill="none"
        stroke="#fff8f3"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
