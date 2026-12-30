import type { RefObject } from 'react';
import type { PaintFlavour } from '../data/paints';

interface HeroCoverProps {
  sectionRef?: RefObject<HTMLElement | null>;
  flavour: PaintFlavour;
  activeIndex: number;
  totalFlavours: number;
  onPrevFlavour: () => void;
  onNextFlavour: () => void;
  onScrollToPaints: () => void;
  onOpenMenu: () => void;
  onOpenPortraitShades: () => void;
}

const HERO_LANDSCAPE_URL = '/assets/aistudio/image_b3549a14.png';
const HERO_PORTRAIT_URL = '/assets/aistudio/image_cc3f6b80.png';

export function HeroCover({
  sectionRef,
  flavour,
  activeIndex,
  totalFlavours,
  onPrevFlavour,
  onNextFlavour,
  onScrollToPaints,
  onOpenMenu,
  onOpenPortraitShades,
}: HeroCoverProps) {
  const isOriginalTeal = flavour.id === 9;

  return (
    <section
      ref={sectionRef}
      className="hero-cover"
      aria-label={`A!der studio hero — ${flavour.name}`}
    >
      <div className="hero-cover-frame">
        <img
          src={HERO_LANDSCAPE_URL}
          alt={`A!der — The House That Waits illustrated studio scene tinted in ${flavour.name}`}
          className="hero-cover-img hero-cover-landscape"
          referrerPolicy="no-referrer"
          decoding="async"
          fetchPriority="high"
        />
        <img
          src={HERO_PORTRAIT_URL}
          alt={`A!der — The House That Waits illustrated studio scene tinted in ${flavour.name}`}
          className="hero-cover-img hero-cover-portrait"
          referrerPolicy="no-referrer"
          decoding="async"
          fetchPriority="high"
        />

        {/* Layer 1: Harmonizes parchment & atmosphere with the active paint's stage paper hue */}
        <div
          className="hero-tint-paper"
          aria-hidden="true"
          style={{
            background: `linear-gradient(118deg, ${flavour.stageColour} 0%, ${flavour.tubeAccentHex}44 48%, ${flavour.stageColour} 100%)`,
            opacity: isOriginalTeal ? 0.16 : 0.46,
          }}
        />

        {/* Layer 2: Shifts the seafoam central panel, whales, and water into the active pigment */}
        <div
          className="hero-tint-pigment"
          aria-hidden="true"
          style={{
            background: `linear-gradient(180deg, ${flavour.tubeBodyHex} 0%, ${flavour.tubeAccentHex} 54%, ${flavour.tubeDarkHex} 100%)`,
            opacity: isOriginalTeal ? 0.18 : 0.64,
          }}
        />

        {/* Layer 3: Lantern and water horizon radiance matching the selected shade */}
        <div
          className="hero-tint-lantern"
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at 52.6% 83.2%, ${flavour.tubeAccentHex}d8 0%, ${flavour.tubeBodyHex}52 17%, transparent 40%), radial-gradient(ellipse 68% 22% at 50% 94%, ${flavour.tubeAccentHex}4f 0%, transparent 72%)`,
            opacity: isOriginalTeal ? 0.3 : 0.68,
          }}
        />

        {/* Layer 4: Continuous bottom parchment & central pigment band fade into the paint desk */}
        <div className="hero-exit-veil" aria-hidden="true">
          <div className="hero-exit-band" />
        </div>

        {/* Interactive hotspots aligned with desktop artwork controls */}
        <button
          type="button"
          className="hero-hotspot-menu"
          onClick={onOpenMenu}
          aria-label="Open menu"
        />
        <button
          type="button"
          className="hero-hotspot-scroll"
          onClick={onScrollToPaints}
          aria-label="Scroll to paints"
        />
        <button
          type="button"
          className="hero-hotspot-begin"
          onClick={onScrollToPaints}
          aria-label="View the lantern, click to begin scrolling to paints"
        />

        {/* Portrait-only editorial header & display title (hidden on desktop) */}
        <div className="hero-portrait-top">
          <button
            type="button"
            className="hero-portrait-menu"
            onClick={onOpenMenu}
            aria-label="Open menu"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line x1="4" y1="7" x2="20" y2="7" />
              <line x1="4" y1="12" x2="20" y2="12" />
              <line x1="4" y1="17" x2="20" y2="17" />
            </svg>
          </button>
          <span className="hero-portrait-caption">The House That Waits</span>
        </div>

        <div className="hero-portrait-title" aria-hidden="true">
          A!der
        </div>

        {/* Minimal archival pigment switcher synced with the studio below */}
        <div className="hero-portrait-footer">
          <button
            type="button"
            className="hero-portrait-scroll-btn"
            onClick={onScrollToPaints}
            aria-label="Scroll to paints"
          >
            <span>Scroll to paints</span>
            <span aria-hidden="true">&darr;</span>
          </button>

          <div className="hero-pigment-bar" role="region" aria-label="Active hero paint shade">
            <button
              type="button"
              className="hero-pigment-step"
              onClick={onPrevFlavour}
              aria-label="Previous paint colour"
            >
              &lsaquo;
            </button>

            <button
              type="button"
              className="hero-pigment-readout"
              onClick={onOpenPortraitShades}
              aria-label={`${flavour.name} ${flavour.pigmentCode}. Click to pick paint shade in portrait.`}
            >
              <span
                className="hero-pigment-swatch"
                style={{
                  background: `linear-gradient(135deg, ${flavour.tubeAccentHex}, ${flavour.tubeBodyHex}, ${flavour.tubeDarkHex})`,
                }}
                aria-hidden="true"
              />
              <span className="hero-pigment-name">{flavour.name}</span>
              <span className="hero-pigment-code tabular-nums">
                {flavour.pigmentCode} · {String(activeIndex + 1).padStart(2, '0')}/
                {String(totalFlavours).padStart(2, '0')}
              </span>
            </button>

            <button
              type="button"
              className="hero-pigment-step"
              onClick={onNextFlavour}
              aria-label="Next paint colour"
            >
              &rsaquo;
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
