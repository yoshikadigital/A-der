import { AlderWordmark } from './AlderWordmark';

const HERO_WHALE_LANDSCAPE = '/assets/aistudio/image_b3549a14.png';

interface OversizedFooterProps {
  onScrollToSection: (sectionId: string) => void;
  onOpenDrawer: (sheet: 'flavours' | 'story' | 'delivery' | 'orders') => void;
  onNotify: (title: string, subtitle?: string) => void;
}

/**
 * Full-screen oversized Estrella-style A!der footer layered over the original
 * whale & house hero artwork with navigation, studio details, and social links.
 */
export function OversizedFooter({ onScrollToSection, onOpenDrawer, onNotify }: OversizedFooterProps) {
  const handleSocial = (platform: string, handle: string) => {
    onNotify(platform, handle);
  };

  return (
    <footer
      id="contact-footer"
      className="relative z-10 w-full min-h-[100svh] flex flex-col justify-between bg-[#14110f] text-[#f7f1e3] overflow-hidden"
    >
      {/* Original A!der Whale & House Hero Artwork blended beneath a dark contrast scrim */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        <img
          src={HERO_WHALE_LANDSCAPE}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-[0.26] scale-105"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(20,17,15,0.92) 0%, rgba(20,17,15,0.66) 44%, rgba(20,17,15,0.94) 100%)',
          }}
        />
      </div>

      {/* Top Navigation & Fictional Contact Columns */}
      <div className="relative z-10 max-w-[1320px] w-full mx-auto px-6 md:px-12 lg:px-16 pt-16 sm:pt-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10 pb-10 border-b border-[#f7f1e3]/16">
          <div>
            <h3 className="font-estrella text-xl text-[#f7f1e3] mb-3">Explore</h3>
            <ul className="space-y-2 text-xs sm:text-sm text-[#e0d8c8]">
              <li>
                <button
                  type="button"
                  onClick={() => onScrollToSection('paint-menu')}
                  className="hover:text-white bg-transparent border-0 p-0 cursor-pointer"
                >
                  Paint Shop (16)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onScrollToSection('custom-paint-maker')}
                  className="hover:text-white bg-transparent border-0 p-0 cursor-pointer"
                >
                  Custom Paint Maker
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenDrawer('story')}
                  className="hover:text-white bg-transparent border-0 p-0 cursor-pointer"
                >
                  Our story
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenDrawer('orders')}
                  className="hover:text-white bg-transparent border-0 p-0 cursor-pointer"
                >
                  Orders
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-estrella text-xl text-[#f7f1e3] mb-3">Studio</h3>
            <p className="text-xs sm:text-sm leading-relaxed text-[#e0d8c8]">
              42 Long Acre, Covent Garden
              <br />
              London WC2E 9JT, UK
            </p>
            <p className="mt-2 font-mono-code text-[10.5px] text-[#b4aa9a]">
              Tue – Sun · 10:00 – 18:30
            </p>
          </div>

          <div>
            <h3 className="font-estrella text-xl text-[#f7f1e3] mb-3">Contact</h3>
            <ul className="space-y-2 text-xs sm:text-sm text-[#e0d8c8]">
              <li>
                <button
                  type="button"
                  onClick={() => handleSocial('Studio Email', 'studio@alderpigments.co.uk')}
                  className="hover:text-white bg-transparent border-0 p-0 cursor-pointer text-left"
                >
                  studio@alderpigments.co.uk
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleSocial('Pigment Desk', '+44 (0) 20 7946 0841')}
                  className="hover:text-white bg-transparent border-0 p-0 cursor-pointer font-mono-code text-xs tabular-nums"
                >
                  +44 (0) 20 7946 0841
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenDrawer('delivery')}
                  className="hover:text-white bg-transparent border-0 p-0 cursor-pointer text-xs text-[#b4aa9a]"
                >
                  Delivery windows &amp; studio pickup
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-estrella text-xl text-[#f7f1e3] mb-3">Social</h3>
            <ul className="space-y-2 text-xs sm:text-sm text-[#e0d8c8]">
              {[
                { name: 'Instagram', handle: '@alderpigments' },
                { name: 'Pinterest', handle: 'A!der Studio Palette' },
                { name: 'TikTok', handle: '@alderpaintlab' },
                { name: 'YouTube', handle: 'The House That Waits' },
              ].map((s) => (
                <li key={s.name}>
                  <button
                    type="button"
                    onClick={() => handleSocial(s.name, s.handle)}
                    className="hover:text-white bg-transparent border-0 p-0 cursor-pointer text-left"
                  >
                    {s.name}{' '}
                    <span className="text-[#b4aa9a] text-[11px] ml-1 hidden sm:inline">
                      {s.handle}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Centerpiece Oversized Estrella-Style A!der Logo */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-8 text-center">
        <p className="font-mono-code text-[10.5px] tracking-[0.22em] uppercase text-[#e0d8c8]/85 mb-3">
          The House That Waits · Heavy-Body Artist Paints
        </p>
        <div className="w-full max-w-[960px] text-[#f7f1e3] drop-shadow-[0_14px_38px_rgba(0,0,0,0.45)]">
          <AlderWordmark className="w-full h-auto max-h-[28svh] mx-auto" />
        </div>
      </div>

      {/* Bottom Legal Line */}
      <div className="relative z-10 max-w-[1320px] w-full mx-auto px-6 md:px-12 lg:px-16 pb-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#b4aa9a]">
        <span>© 2026 A!der &amp; Co. Ltd. Fictional studio demonstration.</span>
        <span>Archival 60 ml pigments · Hand-crimped aluminum · London</span>
      </div>
    </footer>
  );
}
