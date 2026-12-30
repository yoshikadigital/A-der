import { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { PAINT_FLAVOURS, formatGBP } from './data/paints';
import { usePaintBox } from './hooks/usePaintBox';
import { useAuth, type SavedOrder } from './context/AuthContext';
import { AlderWordmark } from './components/AlderWordmark';
import { HeroBurst } from './components/HeroBurst';
import { PaintedHeroTitle } from './components/PaintedHeroTitle';
import { HeroCover } from './components/HeroCover';
import { PaintTube } from './components/PaintTube';
import { BestSellerSeal, Icon, IconSprite, NavWave } from './components/StudioIcons';
import { StudioDrawer, type DrawerSheet } from './components/StudioDrawer';
import { PigmentSafetyCard } from './components/PigmentSafetyCard';

const EASE = 'cubic-bezier(0.19, 0.75, 0.22, 1)';
const STEP_COOLDOWN_MS = 420;

interface ToastState {
  id: number;
  title: string;
  subtitle?: string;
  flavourId?: number;
  showUndo?: boolean;
  showViewBox?: boolean;
}

export default function App() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [switchDir, setSwitchDir] = useState(1);
  const [switchNonce, setSwitchNonce] = useState(0);
  const [pulseNonce, setPulseNonce] = useState(0);
  const [eyebrowRot, setEyebrowRot] = useState(0);
  const [qty, setQty] = useState(1);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Stacked drawer navigation + dismissible pigment safety card
  const [drawerStack, setDrawerStack] = useState<DrawerSheet[]>([]);
  const [drawerDir, setDrawerDir] = useState<'forward' | 'back'>('forward');
  const [safetyCardFlavourId, setSafetyCardFlavourId] = useState<number | null>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);

  // Toast
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastHoverRef = useRef(false);
  const [announcement, setAnnouncement] = useState('');

  // DOM & scroll transition refs
  const heroCoverRef = useRef<HTMLElement | null>(null);
  const paintMenuRef = useRef<HTMLDivElement | null>(null);
  const titleWrapRef = useRef<HTMLDivElement | null>(null);
  const infoTextRef = useRef<HTMLDivElement | null>(null);
  const countBubbleRef = useRef<HTMLSpanElement | null>(null);
  const boxPillRef = useRef<HTMLButtonElement | null>(null);
  const orderToolsRef = useRef<HTMLDivElement | null>(null);
  const tubeRailRef = useRef<HTMLDivElement | null>(null);
  const railItemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const navBarRef = useRef<HTMLSpanElement | null>(null);
  const navItemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const scrollAnimRafRef = useRef<number | null>(null);
  const arrivalSplashedRef = useRef(false);

  // Listener refs
  const activeIndexRef = useRef(activeIndex);
  const drawerOpenRef = useRef(false);
  const safetyOpenRef = useRef(false);
  const reducedMotionRef = useRef(false);

  const box = usePaintBox();
  const { user, orders } = useAuth();
  const flavour = PAINT_FLAVOURS[activeIndex];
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

  // Smooth scroll-linked transition bridging the Hero cover into the Paint Splatters desk
  useEffect(() => {
    let raf = 0;

    const applyProgress = () => {
      raf = 0;
      const heroEl = heroCoverRef.current;
      const menuEl = paintMenuRef.current;
      if (!heroEl || !menuEl) return;

      if (reducedMotionRef.current) {
        heroEl.style.setProperty('--hero-exit', '0');
        menuEl.style.setProperty('--stage-enter', '1');
        return;
      }

      const vh = Math.max(1, window.innerHeight);
      const isCompact = window.innerWidth <= 960 || window.innerHeight > window.innerWidth;
      const heroHeight = Math.max(1, heroEl.getBoundingClientRect().height);
      const menuTop = menuEl.getBoundingClientRect().top;

      if (isCompact) {
        // Full-screen sticky portrait hero cross-dissolving smoothly into the portrait paints desk
        const exitT = Math.min(1, Math.max(0, window.scrollY / Math.max(1, heroHeight * 0.94)));
        const rawEnter = (vh - menuTop) / Math.max(1, vh * 0.82);
        const enterT = Math.min(1, Math.max(0.24, rawEnter));
        const smoothEnter = enterT * enterT * (3 - 2 * enterT);

        heroEl.style.setProperty('--hero-exit', exitT.toFixed(4));
        menuEl.style.setProperty('--stage-enter', smoothEnter.toFixed(4));

        if (rawEnter >= 0.72 && window.scrollY > 48 && !arrivalSplashedRef.current) {
          arrivalSplashedRef.current = true;
          setPulseNonce((n) => n + 1);
        } else if (rawEnter <= 0.16 && window.scrollY <= 24) {
          arrivalSplashedRef.current = false;
        }
        return;
      }

      // 0 at top of hero, 1 once hero finishes receding behind the paint desk
      const exitT = Math.min(1, Math.max(0, window.scrollY / Math.max(1, heroHeight * 0.96)));
      // 0 before menu enters viewport, 1 once menu settles at viewport top
      const rawEnter = (vh - menuTop) / Math.max(1, vh * 0.92);
      const enterT = Math.min(1, Math.max(0, rawEnter));
      // Smoothstep easing for velvety entrance bloom
      const smoothEnter = enterT * enterT * (3 - 2 * enterT);

      heroEl.style.setProperty('--hero-exit', exitT.toFixed(4));
      menuEl.style.setProperty('--stage-enter', smoothEnter.toFixed(4));

      // Trigger one crisp welcome splatter hit as the desk settles into view
      if (enterT >= 0.72 && window.scrollY > 60 && !arrivalSplashedRef.current) {
        arrivalSplashedRef.current = true;
        setPulseNonce((n) => n + 1);
      } else if (enterT <= 0.18 && window.scrollY <= 30) {
        arrivalSplashedRef.current = false;
      }
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(applyProgress);
    };

    applyProgress();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [reducedMotion]);

  // Sync stage paper hue, pigment variables, and body attributes
  useEffect(() => {
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--bg', flavour.stageColour);
    rootStyle.setProperty('--pigment', flavour.tubeBodyHex);
    rootStyle.setProperty('--pigment-accent', flavour.tubeAccentHex);
    document.body.dataset.flavour = String(flavour.id);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', flavour.stageColour);
  }, [flavour]);

  // Smooth horizontal center-keep for active mini cut-out paint tube
  useEffect(() => {
    const btn = railItemRefs.current[activeIndex];
    const rail = tubeRailRef.current;
    if (!btn || !rail) return;
    const targetLeft = btn.offsetLeft - rail.clientWidth * 0.5 + btn.clientWidth * 0.5;
    rail.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }, [activeIndex, reducedMotion]);

  // Move slhtte-style sliding indicator across nav links cleanly
  const moveNavIndicator = useCallback((idx: number) => {
    const btn = navItemRefs.current[idx];
    const bar = navBarRef.current;
    if (!btn || !bar) return;
    bar.style.width = `${btn.offsetWidth}px`;
    bar.style.transform = `translate3d(${btn.offsetLeft}px, 0, 0)`;
    bar.style.opacity = '1';
  }, []);

  const hideNavIndicator = useCallback(() => {
    const bar = navBarRef.current;
    if (!bar) return;
    bar.style.opacity = '0';
  }, []);

  const clearToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const scheduleToastHide = useCallback((ms: number) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      if (!toastHoverRef.current) setToast(null);
    }, ms);
  }, []);

  const showToast = useCallback(
    (data: Omit<ToastState, 'id'>) => {
      setToast({ ...data, id: Date.now() });
      if (!toastHoverRef.current) scheduleToastHide(4600);
    },
    [scheduleToastHide]
  );

  const bumpCounter = useCallback((isUndo = false) => {
    const el = countBubbleRef.current;
    if (!el || reducedMotionRef.current) return;
    el.animate(
      isUndo
        ? [{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }]
        : [
            { transform: 'scale(1)' },
            { transform: 'scale(1.36)' },
            { transform: 'scale(1)' },
          ],
      { duration: isUndo ? 260 : 360, easing: EASE }
    );
  }, []);

  const selectFlavour = useCallback(
    (nextIdx: number, explicitDir?: number) => {
      const wrapped = (nextIdx + PAINT_FLAVOURS.length) % PAINT_FLAVOURS.length;
      const prev = activeIndexRef.current;

      if (wrapped === prev) {
        setPulseNonce((n) => n + 1);
        return;
      }

      const dir =
        explicitDir ??
        (wrapped > prev
          ? wrapped - prev <= PAINT_FLAVOURS.length / 2
            ? 1
            : -1
          : prev - wrapped <= PAINT_FLAVOURS.length / 2
          ? -1
          : 1);

      clearToast();
      setSwitchDir(dir);
      setActiveIndex(wrapped);
      setSwitchNonce((n) => n + 1);
      setEyebrowRot((r) => r + dir * 90);
      setQty(1);
      setAnnouncement(`${PAINT_FLAVOURS[wrapped].name}, ${wrapped + 1} of ${PAINT_FLAVOURS.length}`);

      if (!reducedMotionRef.current) {
        titleWrapRef.current?.animate(
          [
            { opacity: 0.2, transform: 'translate3d(0, 6%, 0) scale(0.96)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 300, easing: EASE }
        );
        infoTextRef.current?.animate(
          [
            { opacity: 0.25, transform: 'translate3d(0, 6px, 0)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 280, easing: EASE }
        );
      }
    },
    [clearToast]
  );

  const animateScrollTo = useCallback((targetY: number, onAlmostDone?: () => void) => {
    if (scrollAnimRafRef.current) {
      window.cancelAnimationFrame(scrollAnimRafRef.current);
      scrollAnimRafRef.current = null;
    }

    if (reducedMotionRef.current) {
      window.scrollTo({ top: targetY, behavior: 'auto' });
      onAlmostDone?.();
      return;
    }

    const startY = window.scrollY;
    const distance = targetY - startY;
    if (Math.abs(distance) < 4) {
      onAlmostDone?.();
      return;
    }

    const duration = 760;
    const startTime = performance.now();
    let firedArrival = false;

    const cancelOnInput = () => {
      if (scrollAnimRafRef.current) {
        window.cancelAnimationFrame(scrollAnimRafRef.current);
        scrollAnimRafRef.current = null;
      }
      cleanupListeners();
    };

    const cleanupListeners = () => {
      window.removeEventListener('wheel', cancelOnInput);
      window.removeEventListener('touchstart', cancelOnInput);
    };

    window.addEventListener('wheel', cancelOnInput, { passive: true, once: true });
    window.addEventListener('touchstart', cancelOnInput, { passive: true, once: true });

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, Math.max(0, elapsed / duration));
      // Smooth cubic-in-out glide
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      window.scrollTo({ top: startY + distance * eased, behavior: 'auto' });

      if (!firedArrival && t >= 0.84) {
        firedArrival = true;
        onAlmostDone?.();
      }

      if (t < 1) {
        scrollAnimRafRef.current = window.requestAnimationFrame(step);
      } else {
        scrollAnimRafRef.current = null;
        cleanupListeners();
      }
    };

    scrollAnimRafRef.current = window.requestAnimationFrame(step);
  }, []);

  const scrollToPaints = useCallback(() => {
    const el = paintMenuRef.current;
    if (!el) return;
    const targetY = el.getBoundingClientRect().top + window.scrollY;
    arrivalSplashedRef.current = true;
    animateScrollTo(targetY, () => {
      setPulseNonce((n) => n + 1);
    });
  }, [animateScrollTo]);

  const scrollToLogo = useCallback(() => {
    animateScrollTo(0);
  }, [animateScrollTo]);

  // Drawer helpers
  const openDrawer = useCallback(
    (sheet: DrawerSheet) => {
      lastFocusRef.current = document.activeElement as HTMLElement | null;
      clearToast();
      setDrawerDir('forward');
      setDrawerStack([sheet]);
    },
    [clearToast]
  );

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
    window.setTimeout(() => {
      lastFocusRef.current?.focus();
    }, 30);
  }, []);

  // Flying vintage paint tube arc animation from Add button to My box pill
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
    host.style.position = 'fixed';
    host.style.left = '0';
    host.style.top = '0';
    host.style.width = '36px';
    host.style.aspectRatio = '180 / 430';
    host.style.pointerEvents = 'none';
    host.style.zIndex = '150';
    host.style.filter = 'drop-shadow(0 12px 18px rgba(58,18,28,0.28))';
    document.body.appendChild(host);

    const root = createRoot(host);
    root.render(<PaintTube flavour={PAINT_FLAVOURS[flavourId]} />);

    const anim = host.animate(
      [
        { transform: `translate3d(${fromX}px, ${fromY}px, 0) rotate(-14deg) scale(0.6)`, opacity: 0 },
        {
          transform: `translate3d(${fromX + 26}px, ${fromY - 40}px, 0) rotate(-6deg) scale(1.15)`,
          opacity: 1,
          offset: 0.22,
        },
        {
          transform: `translate3d(${0.45 * fromX + 0.55 * toX}px, ${toY + 0.16 * (fromY - toY)}px, 0) rotate(18deg) scale(0.8)`,
          opacity: 0.95,
          offset: 0.68,
        },
        { transform: `translate3d(${toX}px, ${toY}px, 0) rotate(-18deg) scale(0.36)`, opacity: 0 },
      ],
      { duration: 600, easing: 'cubic-bezier(0.35, 0.26, 0.28, 1)' }
    );

    const cleanup = () => {
      anim.onfinish = null;
      anim.oncancel = null;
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

    const nextFilled = box.filledCount + qty;
    const nextSize = res.grewTo ?? box.state.size;

    setQty(1);
    bumpCounter(false);
    setAnnouncement(`${res.label}. ${nextFilled} of ${nextSize} packed.`);

    if (res.willBeFull) {
      openDrawer({ id: 'box' });
    } else {
      launchFlyingTube(flavour.id);
      showToast({
        title: res.label,
        subtitle: `${nextFilled} of ${nextSize} packed`,
        flavourId: flavour.id,
        showUndo: true,
        showViewBox: true,
      });
    }
  };

  // Keyboard navigation in paint bar
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && toast && !drawerOpen && safetyCardFlavourId === null) {
        clearToast();
        return;
      }
      if (drawerOpen || safetyCardFlavourId !== null) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        selectFlavour(activeIndexRef.current + 1, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        selectFlavour(activeIndexRef.current - 1, -1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, safetyCardFlavourId, selectFlavour, toast, clearToast]);

  // Horizontal wheel step inside open storefront (plus smooth horizontal scroll on tube strip)
  useEffect(() => {
    let lastStepTime = 0;

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || drawerOpenRef.current || safetyOpenRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-scroll-area="true"]')) return;

      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 16) return;

      const now = performance.now();
      if (now - lastStepTime < STEP_COOLDOWN_MS) return;
      lastStepTime = now;

      const dir = e.deltaX > 0 ? 1 : -1;
      selectFlavour(activeIndexRef.current + dir, dir);
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, [selectFlavour]);

  // Pointer swipe on open stage
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const handlePointerDown = (e: React.PointerEvent) => {
    if (drawerOpen || safetyCardFlavourId !== null) return;
    if ((e.target as HTMLElement | null)?.closest('[data-scroll-area="true"]')) return;
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };
  const handlePointerUp = (e: React.PointerEvent) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || drawerOpen || safetyCardFlavourId !== null) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > Math.max(46, 1.5 * Math.abs(dy))) {
      selectFlavour(activeIndex + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    }
  };

  const scrollRail = (direction: -1 | 1) => {
    const rail = tubeRailRef.current;
    if (!rail) return;
    rail.scrollBy({
      left: direction * 200,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  const growTarget = box.getGrowTarget(qty);
  const altFlavour =
    flavour.alternativeId !== undefined ? PAINT_FLAVOURS[flavour.alternativeId] : PAINT_FLAVOURS[12];
  const fullCannotFit = !flavour.soldOut && !box.canFit(qty);
  const firstName = user?.displayName?.split(' ')[0] || 'Account';

  return (
    <>
      <IconSprite />

      <div className="studio-scroll-flow">
        {/* Illustrated Studio Hero */}
        <HeroCover
          sectionRef={heroCoverRef}
          flavour={flavour}
          activeIndex={activeIndex}
          totalFlavours={PAINT_FLAVOURS.length}
          onPrevFlavour={() => selectFlavour(activeIndex - 1, -1)}
          onNextFlavour={() => selectFlavour(activeIndex + 1, 1)}
          onScrollToPaints={scrollToPaints}
          onOpenMenu={() => openDrawer({ id: 'menu' })}
          onOpenPortraitShades={() => openDrawer({ id: 'portrait-shades' })}
        />

        {/* Open Studio Paint Menu (Seamless Feathered Blend Over Hero) */}
        <div
          id="paint-menu"
          ref={paintMenuRef}
          className="shop-shell"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
        >
          <div className="shop-shell-feather" aria-hidden="true">
            <div className="shop-shell-feather-band" />
          </div>
          <header className="hero-header">
          <button
            type="button"
            className="brand-mark"
            onClick={scrollToLogo}
            aria-label="Back to A!der logo"
          >
            <AlderWordmark className="brand-wordmark-svg" />
          </button>

          <nav
            className="hero-nav"
            aria-label="Primary navigation"
            onPointerLeave={hideNavIndicator}
          >
            <span ref={navBarRef} className="nav-magnet-bar" aria-hidden="true" />
            <button
              ref={(el) => {
                navItemRefs.current[0] = el;
              }}
              type="button"
              className="nav-active"
              onPointerEnter={() => moveNavIndicator(0)}
              onFocus={() => moveNavIndicator(0)}
              onClick={() => openDrawer({ id: 'flavours' })}
            >
              <span>Paints ({PAINT_FLAVOURS.length})</span>
              <NavWave className="nav-wave" />
            </button>
            <button
              ref={(el) => {
                navItemRefs.current[1] = el;
              }}
              type="button"
              onPointerEnter={() => moveNavIndicator(1)}
              onFocus={() => moveNavIndicator(1)}
              onClick={() => openDrawer({ id: 'story' })}
            >
              Our story
            </button>
            <button
              ref={(el) => {
                navItemRefs.current[2] = el;
              }}
              type="button"
              onPointerEnter={() => moveNavIndicator(2)}
              onFocus={() => moveNavIndicator(2)}
              onClick={() => openDrawer({ id: 'delivery', fromNav: true })}
            >
              Delivery
            </button>
            <button
              ref={(el) => {
                navItemRefs.current[3] = el;
              }}
              type="button"
              onPointerEnter={() => moveNavIndicator(3)}
              onFocus={() => moveNavIndicator(3)}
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
              aria-label={
                user
                  ? `Account ${user.displayName || user.email}, ${orders.length} saved orders`
                  : 'Sign in to save order history'
              }
            >
              {user?.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  className="h-6 w-6 rounded-full object-cover"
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
                {box.filledCount}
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

        {/* Unobstructed Open Studio Paint Stage + Floating Boxless Description */}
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
                {String(activeIndex + 1).padStart(2, '0')} /{' '}
                {String(PAINT_FLAVOURS.length).padStart(2, '0')}
              </span>
            </div>

            <div className="hero-composition">
              {/* Layer 1 (BEHIND): Expressive thick-acrylic brush lettering */}
              <div ref={titleWrapRef} className="hero-title-layer">
                <h1 className="sr-only">{flavour.name}</h1>
                <PaintedHeroTitle flavour={flavour} />
              </div>

              {/* Layer 2 (OVER): Photorealistic splatter stage */}
              <HeroBurst
                activeIndex={activeIndex}
                switchDir={switchDir}
                switchNonce={switchNonce}
                pulseNonce={pulseNonce}
                reducedMotion={reducedMotion}
              />

              {/* Best seller seal on Cadmium Rose */}
              <div className="best-seal">
                <BestSellerSeal className="h-full w-full" />
              </div>
            </div>
          </section>

          {/* Hovering Boxless Colour Description — Completely Free Floating, Zero Borders or Cards */}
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
            </div>
          </aside>
        </main>

        {/* Bottom Dock: Minimized Horizontal Cut-Out Tubes (Bottom-Left) + Floating Actions (Bottom-Right) */}
        <footer className="bottom-studio-dock">
          <div className="bottom-tubes-wrap" aria-label="Select paint colour" data-scroll-area="true">
            <button
              type="button"
              className="mini-rail-arrow"
                aria-label="Scroll tubes left"
              onClick={() => scrollRail(-1)}
            >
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
                    aria-label={`${f.name} ${f.pigmentCode}${f.soldOut ? ', sold out' : ''}${
                      inBox ? `, ${inBox} in box` : ''
                    }`}
                    title={`${f.name} (${f.pigmentCode})`}
                    onClick={() => selectFlavour(f.id)}
                  >
                    <div
                      className="cutout-tube-visual"
                      style={{
                        transform: isSelected
                          ? undefined
                          : `rotate(${Math.max(-5, Math.min(5, f.leanDeg))}deg)`,
                      }}
                    >
                      <PaintTube flavour={f} />
                      {inBox > 0 && (
                        <span className="pack-count-badge tabular-nums">{inBox}</span>
                      )}
                    </div>
                    <span className="cutout-tube-code">{f.pigmentCode}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="mini-rail-arrow"
                aria-label="Scroll tubes right"
              onClick={() => scrollRail(1)}
            >
              <Icon name="chevron-down" className="h-3.5 w-3.5 -rotate-90" />
            </button>
          </div>

          <div ref={orderToolsRef} className="bottom-order-block">
            {flavour.soldOut ? (
              <div className="order-tools">
                <span className="sold-out-chip">
                  <Icon name="burst" className="h-4 w-4" />
                  <span>Sold out</span>
                </span>
                <button
                  type="button"
                  className="add-pill"
                  onClick={() => selectFlavour(altFlavour.id, -1)}
                >
                  <span>Try {altFlavour.name}</span>
                  <Icon name="arrow-right" className="h-4 w-4" />
                </button>
              </div>
            ) : fullCannotFit ? (
              <div className="order-tools">
                <button
                  type="button"
                  className="add-pill"
                  onClick={() =>
                    openDrawer({
                      id: 'make-room',
                      addFlavourId: flavour.id,
                      addQty: qty,
                    })
                  }
                >
                  <span>Full box · Swap a tube</span>
                  <Icon name="arrow-right" className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="order-tools">
                <div className="qty-stepper" aria-label="Quantity">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                      disabled={qty <= 1}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                  >
                    <Icon name="minus" className="h-3.5 w-3.5" />
                  </button>
                  <span className="tabular-nums">{qty}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                      disabled={qty >= 18}
                    onClick={() => setQty((q) => Math.min(18, q + 1))}
                  >
                    <Icon name="plus" className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  className="add-pill"
                  onClick={handleAddToBox}
                >
                  <span>Add to box</span>
                  <span className="add-pill-div" aria-hidden="true" />
                  <span className="tabular-nums">{formatGBP(flavour.pricePence * qty)}</span>
                </button>
              </div>
            )}

            {!flavour.soldOut && !fullCannotFit && growTarget && (
              <p className="grow-note">Moves mix to a {growTarget}-tube carton.</p>
            )}
          </div>
        </footer>
        </div>
      </div>

      {/* Add-to-box / Order Saved Toast */}
      {toast && (
        <div
          key={toast.id}
          className="add-toast"
          role="status"
          aria-live="polite"
          onPointerEnter={() => {
            toastHoverRef.current = true;
            if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
          }}
          onPointerLeave={() => {
            toastHoverRef.current = false;
            scheduleToastHide(2100);
          }}
        >
          {toast.flavourId !== undefined && (
            <div className="h-12 w-6 shrink-0">
              <PaintTube flavour={PAINT_FLAVOURS[toast.flavourId]} />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold">{toast.title}</div>
            {toast.subtitle && (
              <div className="text-xs text-[#3a1e1e]/70">{toast.subtitle}</div>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {toast.showUndo && (
              <button
                type="button"
                className="text-xs font-bold underline underline-offset-4"
                onClick={() => {
                  box.undo();
                  bumpCounter(true);
                  clearToast();
                }}
              >
                Undo
              </button>
            )}
            {toast.showViewBox && (
              <button
                type="button"
                className="rounded-full bg-[#3a1e1e] px-3.5 py-1.5 text-xs font-bold text-[#fff8f3]"
                onClick={() => openDrawer({ id: 'box' })}
              >
                View box
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modal Shop Drawer */}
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
          scrollToPaints();
        }}
        onAdd={(id, n) => {
          box.add(id, n);
          bumpCounter(false);
        }}
        onRemove={(id) => {
          box.remove(id);
          bumpCounter(true);
        }}
        onReplace={(slotIdx, id) => {
          box.replace(slotIdx, id);
        }}
        onResize={(sz, trim) => {
          box.resize(sz, trim);
        }}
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
          showToast({
            title: 'Delivery saved',
            subtitle: 'Included in your next saved box order',
          });
        }}
        onOrderSavedToast={(orderNumber) => {
          showToast({
            title: `Order ${orderNumber} saved`,
            subtitle: 'View anytime under Order History',
          });
        }}
        onClearFresh={box.clearFresh}
      />

      {/* Little Dismissible Pigments & Safety Pop-Up Card */}
      <PigmentSafetyCard
        flavour={
          safetyCardFlavourId !== null ? PAINT_FLAVOURS[safetyCardFlavourId] ?? null : null
        }
        onClose={() => setSafetyCardFlavourId(null)}
        onSelectAlternative={(id) => selectFlavour(id, -1)}
      />

      {/* Screen-reader live region */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </>
  );
}
