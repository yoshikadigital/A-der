import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { PAINT_FLAVOURS, formatGBP } from './data/paints';
import { usePaintBox } from './hooks/usePaintBox';
import { useCustomPaints } from './hooks/useCustomPaints';
import { useAuth, type SavedOrder } from './context/AuthContext';
import { HeroCover } from './components/HeroCover';
import { HeroBurst } from './components/HeroBurst';
import { PaintedHeroTitle } from './components/PaintedHeroTitle';
import { PaintTube } from './components/PaintTube';
import { AlderWordmark } from './components/AlderWordmark';
import { BestSellerSeal, Icon, IconSprite } from './components/StudioIcons';
import { StudioDrawer, type DrawerSheet } from './components/StudioDrawer';
import { PigmentSafetyCard } from './components/PigmentSafetyCard';
import { CustomPaintMaker } from './components/CustomPaintMaker';
import { OversizedFooter } from './components/OversizedFooter';

const EASE = 'cubic-bezier(0.19, 0.75, 0.22, 1)';
const STEP_COOLDOWN_MS = 420;

interface ToastState {
  id: number;
  title: string;
  subtitle?: string;
}

export default function App() {
  const [activeIndex, setActiveIndex] = useState(0); // Default to first shade in the paints menu (Cadmium Rose)
  const [switchDir, setSwitchDir] = useState(1);
  const [switchNonce, setSwitchNonce] = useState(0);
  const [pulseNonce, setPulseNonce] = useState(0);
  const [eyebrowRot, setEyebrowRot] = useState(0);
  const [qty, setQty] = useState(1);
  const [reducedMotion, setReducedMotion] = useState(false);

  const [drawerStack, setDrawerStack] = useState<DrawerSheet[]>([]);
  const [drawerDir, setDrawerDir] = useState<'forward' | 'back'>('forward');
  const [safetyCardFlavourId, setSafetyCardFlavourId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);

  const heroRef = useRef<HTMLElement | null>(null);
  const shopRef = useRef<HTMLDivElement | null>(null);
  const titleWrapRef = useRef<HTMLDivElement | null>(null);
  const infoTextRef = useRef<HTMLDivElement | null>(null);
  const countBubbleRef = useRef<HTMLSpanElement | null>(null);
  const boxPillRef = useRef<HTMLButtonElement | null>(null);
  const orderToolsRef = useRef<HTMLDivElement | null>(null);
  const tubeRailRef = useRef<HTMLDivElement | null>(null);
  const railItemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const navBarRef = useRef<HTMLSpanElement | null>(null);
  const navWrapRef = useRef<HTMLElement | null>(null);

  const activeIndexRef = useRef(activeIndex);
  const drawerOpenRef = useRef(false);
  const safetyOpenRef = useRef(false);
  const reducedMotionRef = useRef(false);

  const box = usePaintBox();
  const customPaints = useCustomPaints();
  const { user } = useAuth();
  const flavour = PAINT_FLAVOURS[activeIndex] ?? PAINT_FLAVOURS[0];
  const drawerOpen = drawerStack.length > 0;
  const currentSheet = drawerStack[drawerStack.length - 1] ?? null;

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);
  useEffect(() => {
    drawerOpenRef.current = drawerOpen;
  }, [drawerOpen]);
  useEffect(() => {
    safetyOpenRef.current = safetyCardFlavourId !== null;
  }, [safetyCardFlavourId]);
  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--bg', flavour.stageColour);
    rootStyle.setProperty('--pigment', flavour.tubeBodyHex);
    rootStyle.setProperty('--pigment-accent', flavour.tubeAccentHex);
    document.body.dataset.flavour = String(flavour.id);
  }, [flavour]);

  // Continuous Hero -> Paint Shop scroll cross-dissolve progress CSS variables
  useEffect(() => {
    let rafId = 0;
    const syncScroll = () => {
      rafId = 0;
      const heroEl = heroRef.current;
      const shopEl = shopRef.current;
      if (!heroEl || !shopEl) return;
      if (reducedMotionRef.current) {
        heroEl.style.setProperty('--hero-exit', '0');
        shopEl.style.setProperty('--stage-enter', '1');
        return;
      }
      const vh = Math.max(1, window.innerHeight);
      const y = window.scrollY;
      const rawExit = Math.max(0, Math.min(1, y / vh));
      const exitP = rawExit * rawExit * (3 - 2 * rawExit);
      const rawEnter = Math.max(0, Math.min(1, (y - vh * 0.08) / (vh * 0.86)));
      const enterP = rawEnter * rawEnter * (3 - 2 * rawEnter);
      heroEl.style.setProperty('--hero-exit', exitP.toFixed(4));
      shopEl.style.setProperty('--stage-enter', enterP.toFixed(4));
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(syncScroll);
    };

    syncScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    const btn = railItemRefs.current[activeIndex];
    const rail = tubeRailRef.current;
    if (!btn || !rail) return;
    const targetLeft = btn.offsetLeft - rail.clientWidth * 0.5 + btn.clientWidth * 0.5;
    rail.scrollTo({ left: Math.max(0, targetLeft), behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [activeIndex, reducedMotion]);

  const notify = useCallback((title: string, subtitle?: string) => {
    setToast({ id: Date.now(), title, subtitle });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const bumpCounter = useCallback((isUndo = false) => {
    const el = countBubbleRef.current;
    if (!el || reducedMotionRef.current) return;
    el.animate(
      isUndo
        ? [{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }]
        : [{ transform: 'scale(1)' }, { transform: 'scale(1.32)' }, { transform: 'scale(1)' }],
      { duration: 300, easing: EASE }
    );
  }, []);

  const selectFlavour = useCallback((nextIdx: number, explicitDir?: number) => {
    const wrapped = (nextIdx + PAINT_FLAVOURS.length) % PAINT_FLAVOURS.length;
    const prev = activeIndexRef.current;
    if (wrapped === prev) {
      setPulseNonce((n) => n + 1);
      return;
    }
    const dir = explicitDir ?? (wrapped > prev ? 1 : -1);
    setSwitchDir(dir);
    setActiveIndex(wrapped);
    setSwitchNonce((n) => n + 1);
    setEyebrowRot((r) => r + dir * 90);
    setQty(1);
    if (!reducedMotionRef.current) {
      titleWrapRef.current?.animate(
        [{ opacity: 0.25, transform: 'translate3d(0, 5%, 0) scale(0.96)' }, { opacity: 1, transform: 'none' }],
        { duration: 280, easing: EASE }
      );
      infoTextRef.current?.animate(
        [{ opacity: 0.3, transform: 'translate3d(0, 6px, 0)' }, { opacity: 1, transform: 'none' }],
        { duration: 260, easing: EASE }
      );
    }
  }, []);

  const openDrawer = useCallback((sheet: DrawerSheet) => {
    lastFocusRef.current = document.activeElement as HTMLElement | null;
    setDrawerDir('forward');
    setDrawerStack([sheet]);
  }, []);

  const pushSheet = useCallback((sheet: DrawerSheet) => {
    setDrawerDir('forward');
    setDrawerStack((prev) => [...prev, sheet]);
  }, []);

  const popSheet = useCallback(() => {
    setDrawerDir('back');
    setDrawerStack((prev) => prev.slice(0, -1));
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerStack([]);
    window.setTimeout(() => lastFocusRef.current?.focus(), 30);
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: reducedMotionRef.current ? 'auto' : 'smooth', block: 'start' });
    }
  }, []);

  const launchFlyingTube = useCallback((flavourId: number) => {
    if (reducedMotionRef.current) return;
    const toolsEl = orderToolsRef.current;
    const boxEl = boxPillRef.current;
    if (!toolsEl || !boxEl) return;

    const tools = toolsEl.getBoundingClientRect();
    const boxRect = boxEl.getBoundingClientRect();
    const fromX = tools.left + 0.68 * tools.width - 18;
    const fromY = tools.top - 24;
    const toX = boxRect.right - 44;
    const toY = boxRect.top - 10;

    const host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:0;top:0;width:36px;aspect-ratio:180/430;pointer-events:none;z-index:150;';
    document.body.appendChild(host);
    const root = createRoot(host);
    root.render(<PaintTube flavour={PAINT_FLAVOURS[flavourId]} />);

    const anim = host.animate(
      [
        { transform: `translate3d(${fromX}px, ${fromY}px, 0) rotate(-14deg) scale(0.6)`, opacity: 0 },
        { transform: `translate3d(${fromX + 26}px, ${fromY - 40}px, 0) rotate(-6deg) scale(1.15)`, opacity: 1, offset: 0.25 },
        { transform: `translate3d(${toX}px, ${toY}px, 0) rotate(-18deg) scale(0.36)`, opacity: 0 },
      ],
      { duration: 580, easing: 'cubic-bezier(0.35, 0.26, 0.28, 1)' }
    );
    const cleanup = () => {
      window.setTimeout(() => {
        root.unmount();
        host.remove();
      }, 0);
    };
    anim.onfinish = cleanup;
    anim.oncancel = cleanup;
  }, []);

  const handleAddToBox = () => {
    if (flavour.soldOut) {
      selectFlavour(flavour.alternativeId ?? 12, -1);
      return;
    }
    if (!box.canFit(qty)) {
      openDrawer({ id: 'make-room', addFlavourId: flavour.id, addQty: qty });
      return;
    }
    const res = box.add(flavour.id, qty);
    if (!res.ok) {
      openDrawer({ id: 'box' });
      return;
    }
    setQty(1);
    bumpCounter(false);
    if (res.willBeFull) {
      openDrawer({ id: 'box' });
    } else {
      launchFlyingTube(flavour.id);
      notify(res.label, `${box.filledCount + qty} of ${res.grewTo ?? box.state.size} packed in My box`);
    }
  };

  // Keyboard shortcuts strictly active when browsing the Paint Shop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (drawerOpenRef.current || safetyOpenRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const shopRect = shopRef.current?.getBoundingClientRect();
      const inShop = shopRect ? shopRect.top < window.innerHeight * 0.65 && shopRect.bottom > window.innerHeight * 0.35 : false;
      if (!inShop) return;
      if (e.key === 'ArrowRight') selectFlavour(activeIndexRef.current + 1, 1);
      if (e.key === 'ArrowLeft') selectFlavour(activeIndexRef.current - 1, -1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectFlavour]);

  useEffect(() => {
    let last = 0;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || drawerOpenRef.current || safetyOpenRef.current) return;
      if ((e.target as HTMLElement | null)?.closest('[data-scroll-area="true"]')) return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 18) return;
      const now = performance.now();
      if (now - last < STEP_COOLDOWN_MS) return;
      last = now;
      selectFlavour(activeIndexRef.current + (e.deltaX > 0 ? 1 : -1), e.deltaX > 0 ? 1 : -1);
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [selectFlavour]);

  const moveNavMagnet = (target: HTMLElement | null) => {
    const bar = navBarRef.current;
    const nav = navWrapRef.current;
    if (!bar || !nav) return;
    if (!target) {
      bar.style.opacity = '0';
      return;
    }
    const navRect = nav.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    bar.style.width = `${tRect.width}px`;
    bar.style.transform = `translate3d(${tRect.left - navRect.left}px, 0, 0)`;
    bar.style.opacity = '1';
  };

  const scrollRail = (direction: -1 | 1) => {
    tubeRailRef.current?.scrollBy({ left: direction * 200, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const altFlavour = flavour.alternativeId !== undefined ? PAINT_FLAVOURS[flavour.alternativeId] : PAINT_FLAVOURS[12];
  const fullCannotFit = !flavour.soldOut && !box.canFit(qty);
  const firstName = user?.displayName?.split(' ')[0] || 'Account';
  const totalBoxBadgeCount = box.filledCount + customPaints.totalCount;

  return (
    <div className="studio-scroll-flow">
      <IconSprite />

      {/* 1. RESTORED ORIGINAL A!DER HERO ("The House That Waits") */}
      <HeroCover
        sectionRef={heroRef}
        flavour={flavour}
        activeIndex={activeIndex}
        totalFlavours={PAINT_FLAVOURS.length}
        onPrevFlavour={() => selectFlavour(activeIndex - 1, -1)}
        onNextFlavour={() => selectFlavour(activeIndex + 1, 1)}
        onScrollToPaints={() => scrollToSection('paint-menu')}
        onOpenMenu={() => openDrawer({ id: 'menu' })}
        onOpenPortraitShades={() => openDrawer({ id: 'portrait-shades' })}
      />

      {/* 2. RESTORED ORIGINAL PAINT SHOP & EXACT TOP MENU */}
      <div id="paint-menu" ref={shopRef} className="shop-shell">
        <div className="shop-shell-feather" aria-hidden="true">
          <div className="shop-shell-feather-band" />
        </div>

        {/* Exact Original 3-Zone Top Navigation Bar */}
        <header className="hero-header">
          <button
            type="button"
            className="brand-mark"
            aria-label="A!der — Back to top"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <AlderWordmark variant="lacquer" className="brand-wordmark-svg" />
          </button>

          <nav
            ref={navWrapRef}
            className="hero-nav"
            aria-label="Primary navigation"
            onMouseLeave={() => moveNavMagnet(null)}
          >
            <span ref={navBarRef} className="nav-magnet-bar" aria-hidden="true" />
            <button
              type="button"
              onMouseEnter={(e) => moveNavMagnet(e.currentTarget)}
              onClick={() => openDrawer({ id: 'flavours' })}
            >
              Paints ({PAINT_FLAVOURS.length})
            </button>
            <button
              type="button"
              onMouseEnter={(e) => moveNavMagnet(e.currentTarget)}
              onClick={() => openDrawer({ id: 'story' })}
            >
              Our story
            </button>
            <button
              type="button"
              onMouseEnter={(e) => moveNavMagnet(e.currentTarget)}
              onClick={() => openDrawer({ id: 'delivery', fromNav: true })}
            >
              Delivery
            </button>
            <button
              type="button"
              onMouseEnter={(e) => moveNavMagnet(e.currentTarget)}
              onClick={() => openDrawer({ id: 'orders' })}
            >
              Orders
            </button>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="account-pill"
              onClick={() => openDrawer({ id: 'orders' })}
              aria-label={user ? `Account (${firstName})` : 'Sign in'}
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  className="h-5 w-5 rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Icon name="user" className="h-4 w-4" />
              )}
              <span className="account-label">{user ? firstName : 'Sign in'}</span>
            </button>

            <button
              ref={boxPillRef}
              type="button"
              className="box-pill"
              onClick={() => openDrawer({ id: 'box' })}
            >
              <Icon name="box" className="h-4 w-4" />
              <span>My box</span>
              <span ref={countBubbleRef} className="box-count-bubble tabular-nums">
                {totalBoxBadgeCount}
              </span>
            </button>

            <button
              type="button"
              className="menu-btn"
              aria-label="Open menu"
              onClick={() => openDrawer({ id: 'menu' })}
            >
              <Icon name="menu" className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Main Open Pigment Splatter Stage */}
        <main className="hero-workspace">
          <section className="hero-canvas" aria-label={flavour.name}>
            <div className="hero-eyebrow" aria-hidden="true">
              <span className="eyebrow-burst inline-flex" style={{ rotate: `${eyebrowRot}deg` }}>
                <Icon name="burst" className="h-full w-full" />
              </span>
              <span>{flavour.pigmentCode}</span>
              <span className="eyebrow-rule" />
              <span>{flavour.finish}</span>
              <span className="eyebrow-rule" />
              <span className="tabular-nums">
                {String(activeIndex + 1).padStart(2, '0')} / {String(PAINT_FLAVOURS.length).padStart(2, '0')}
              </span>
            </div>

            <div className="hero-composition">
              <div ref={titleWrapRef} className="hero-title-layer">
                <h1 className="sr-only">{flavour.name}</h1>
                <PaintedHeroTitle flavour={flavour} />
              </div>

              <HeroBurst
                activeIndex={activeIndex}
                switchDir={switchDir}
                switchNonce={switchNonce}
                pulseNonce={pulseNonce}
                reducedMotion={reducedMotion}
              />

              <div className="best-seal">
                <BestSellerSeal className="h-full w-full" />
              </div>
            </div>
          </section>

          <aside ref={infoTextRef} className="floating-colour-info" aria-label="Selected pigment details">
            <div className="floating-title-row">
              <span
                className="floating-swatch-dot"
                style={{ backgroundColor: flavour.tubeBodyHex }}
                aria-hidden="true"
              />
              <h2 className="floating-colour-name">{flavour.name}</h2>
            </div>
            <div className="floating-colour-meta">
              {flavour.pigmentCode} · {flavour.opacity} · {flavour.lightfastness}
            </div>
            <p className="floating-colour-desc">{flavour.description}</p>
            <div className="floating-sub-links">
              <button
                type="button"
                className="buy-ing-link"
                onClick={() => setSafetyCardFlavourId(flavour.id)}
              >
                Pigments &amp; safety
              </button>
              <button
                type="button"
                className="buy-ing-link"
                onClick={() => scrollToSection('custom-paint-maker')}
              >
                Mix a custom paint &darr;
              </button>
            </div>
          </aside>
        </main>

        {/* Bottom Cut-Out Tube Rail & Add-to-Box Dock */}
        <div className="bottom-studio-dock">
          <div className="bottom-tubes-wrap" aria-label="Select paint colour" data-scroll-area="true">
            <button type="button" className="mini-rail-arrow" aria-label="Scroll tubes left" onClick={() => scrollRail(-1)}>
              <Icon name="chevron-up" className="h-3.5 w-3.5 -rotate-90" />
            </button>
            <div ref={tubeRailRef} className="bottom-tubes-scroll" data-scroll-area="true">
              {PAINT_FLAVOURS.map((f) => {
                const isSelected = f.id === activeIndex;
                const inBox = box.countsByFlavour[f.id];
                return (
                  <button
                    key={f.id}
                    ref={(el) => {
                      railItemRefs.current[f.id] = el;
                    }}
                    type="button"
                    className={`cutout-tube-btn ${isSelected ? 'is-active' : ''}`}
                    aria-pressed={isSelected}
                    title={`${f.name} (${f.pigmentCode})`}
                    onClick={() => selectFlavour(f.id)}
                  >
                    <div
                      className="cutout-tube-visual"
                      style={{
                        transform: isSelected ? undefined : `rotate(${Math.max(-5, Math.min(5, f.leanDeg))}deg)`,
                      }}
                    >
                      <PaintTube flavour={f} />
                      {inBox > 0 && <span className="pack-count-badge tabular-nums">{inBox}</span>}
                    </div>
                    <span className="cutout-tube-code">{f.pigmentCode}</span>
                  </button>
                );
              })}
            </div>
            <button type="button" className="mini-rail-arrow" aria-label="Scroll tubes right" onClick={() => scrollRail(1)}>
              <Icon name="chevron-down" className="h-3.5 w-3.5 -rotate-90" />
            </button>
          </div>

          <div ref={orderToolsRef} className="bottom-order-block">
            {flavour.soldOut ? (
              <div className="order-tools">
                <span className="sold-out-chip">Sold out</span>
                <button type="button" className="add-pill" onClick={() => selectFlavour(altFlavour.id, -1)}>
                  <span>Try {altFlavour.name}</span>
                  <Icon name="arrow-right" className="h-4 w-4" />
                </button>
              </div>
            ) : fullCannotFit ? (
              <div className="order-tools">
                <button
                  type="button"
                  className="add-pill"
                  onClick={() => openDrawer({ id: 'make-room', addFlavourId: flavour.id, addQty: qty })}
                >
                  <span>Full box · Swap a tube</span>
                  <Icon name="arrow-right" className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="order-tools">
                <div className="qty-stepper" aria-label="Quantity">
                  <button type="button" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty((q) => Math.max(1, q - 1))}>
                    <Icon name="minus" className="h-3.5 w-3.5" />
                  </button>
                  <span className="tabular-nums">{qty}</span>
                  <button type="button" aria-label="Increase quantity" disabled={qty >= 18} onClick={() => setQty((q) => Math.min(18, q + 1))}>
                    <Icon name="plus" className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button type="button" className="add-pill" onClick={handleAddToBox}>
                  <span>Add to box</span>
                  <span className="add-pill-div" aria-hidden="true" />
                  <span className="tabular-nums">{formatGBP(flavour.pricePence * qty)}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. CUSTOM PAINT MAKER */}
      <CustomPaintMaker
        onAddCustomTube={(entry) => {
          const item = customPaints.addCustomTube(entry);
          bumpCounter(false);
          return item;
        }}
        onNotify={notify}
      />

      {/* 4. OVERSIZED ESTRELLA-STYLE A!DER FOOTER */}
      <OversizedFooter
        onScrollToSection={scrollToSection}
        onOpenDrawer={(sheetId) => {
          if (sheetId === 'delivery') openDrawer({ id: 'delivery', fromNav: true });
          else openDrawer({ id: sheetId });
        }}
        onNotify={notify}
      />

      {/* Preserved Original Studio Drawer (with Firebase Auth, Saved Orders & Custom Tubes) */}
      <StudioDrawer
        open={drawerOpen}
        sheet={currentSheet}
        canGoBack={drawerStack.length > 1}
        direction={drawerDir}
        activeFlavourId={activeIndex}
        boxState={box.state}
        filledCount={box.filledCount}
        countsByFlavour={box.countsByFlavour}
        subtotalPence={box.subtotalPence}
        deliveryPence={box.deliveryPence}
        reducedMotion={reducedMotion}
        onClose={closeDrawer}
        onBack={popSheet}
        onPush={pushSheet}
        onSelectFlavourAndClose={(id) => {
          closeDrawer();
          selectFlavour(id);
          scrollToSection('paint-menu');
        }}
        onAdd={(id, n) => {
          box.add(id, n);
          bumpCounter(false);
        }}
        onRemove={(id) => {
          box.remove(id);
          bumpCounter(true);
        }}
        onReplace={(slotIdx, id) => box.replace(slotIdx, id)}
        onResize={(sz, trim) => box.resize(sz, trim)}
        onMix={() => {
          box.mix();
          bumpCounter(false);
        }}
        onEmpty={() => {
          box.empty();
          bumpCounter(true);
        }}
        onLoadOrder={(order: SavedOrder) => {
          box.loadOrder(order.items, order.boxSize);
          bumpCounter(false);
        }}
        onUndo={() => {
          box.undo();
          bumpCounter(true);
        }}
        onSetRecipient={box.setRecipient}
        onSetDayIndex={box.setDayIndex}
        onSetRoute={box.setRoute}
        onSaveDeliveryToast={() => {
          closeDrawer();
          notify('Delivery saved', 'Included in your next saved box order');
        }}
        onOrderSavedToast={(orderNumber) => notify(`Order ${orderNumber} saved`, 'View anytime under Orders')}
        onClearFresh={box.clearFresh}
        customTubes={customPaints.items}
        onUpdateCustomQty={customPaints.updateCustomQty}
        onRemoveCustomTube={customPaints.removeCustomTube}
        onScrollToSection={scrollToSection}
      />

      <PigmentSafetyCard
        flavour={safetyCardFlavourId !== null ? PAINT_FLAVOURS[safetyCardFlavourId] ?? null : null}
        onClose={() => setSafetyCardFlavourId(null)}
        onSelectAlternative={(id) => selectFlavour(id, -1)}
      />

      {/* Minimal Toast Notification */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="add-toast"
        >
          <div className="min-w-0">
            <div className="text-xs font-extrabold whitespace-nowrap">{toast.title}</div>
            {toast.subtitle && (
              <div className="text-[11px] opacity-72 truncate">{toast.subtitle}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
