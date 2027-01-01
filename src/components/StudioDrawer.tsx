import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BOX_SIZES,
  DELIVERY_WINDOWS,
  PAINT_FLAVOURS,
  SAMPLE_RECIPIENTS,
  STORY_PAINTING_ONE,
  STORY_PAINTING_TWO,
  formatGBP,
  getDeliveryDays,
  isMorningCutoffPassed,
  type BoxSize,
} from '../data/paints';
import type { PaintBoxState } from '../hooks/usePaintBox';
import { useAuth, type SavedOrder } from '../context/AuthContext';
import { AlderWordmark } from './AlderWordmark';
import { PaintTube } from './PaintTube';
import { CompleteStamp, Icon } from './StudioIcons';
import type { CustomPaintTubeItem } from '../hooks/useCustomPaints';

export type DrawerSheet =
  | { id: 'menu' }
  | { id: 'flavours' }
  | { id: 'story' }
  | { id: 'orders' }
  | { id: 'box-ingredients' }
  | { id: 'box' }
  | { id: 'pick'; slotIndex: number }
  | { id: 'make-room'; addFlavourId: number; addQty: number }
  | { id: 'smaller-box'; targetSize: BoxSize }
  | { id: 'sold-out'; flavourId: number }
  | { id: 'delivery'; fromNav?: boolean }
  | { id: 'review' }
  | { id: 'complete'; savedOrderNumber?: string }
  | { id: 'portrait-shades' };

interface StudioDrawerProps {
  open: boolean;
  sheet: DrawerSheet | null;
  canGoBack: boolean;
  direction: 'forward' | 'back';
  activeFlavourId: number;
  boxState: PaintBoxState;
  filledCount: number;
  countsByFlavour: number[];
  subtotalPence: number;
  deliveryPence: number;
  reducedMotion: boolean;
  onClose: () => void;
  onBack: () => void;
  onPush: (sheet: DrawerSheet) => void;
  onSelectFlavourAndClose: (id: number) => void;
  onAdd: (flavourId: number, qty: number) => void;
  onRemove: (flavourId: number) => void;
  onReplace: (slotIndex: number, flavourId: number) => void;
  onResize: (size: BoxSize, trim?: boolean) => void;
  onMix: () => void;
  onEmpty: () => void;
  onLoadOrder: (order: SavedOrder) => void;
  onUndo: () => void;
  onSetRecipient: (id: number) => void;
  onSetDayIndex: (idx: number) => void;
  onSetRoute: (route: 'morning' | 'evening') => void;
  onSaveDeliveryToast: () => void;
  onOrderSavedToast: (orderNumber: string) => void;
  onClearFresh: () => void;
  customTubes?: CustomPaintTubeItem[];
  onUpdateCustomQty?: (id: string, delta: number) => void;
  onRemoveCustomTube?: (id: string) => void;
  onScrollToSection?: (sectionId: string) => void;
}

function getSheetMeta(sheet: DrawerSheet | null): { title: string; step?: string } {
  if (!sheet) return { title: '' };
  switch (sheet.id) {
    case 'menu':
      return { title: 'Menu' };
    case 'flavours':
      return { title: 'All Paints' };
    case 'story':
      return { title: 'Our story' };
    case 'orders':
      return { title: 'Order History' };
    case 'box-ingredients':
      return { title: 'Box pigments' };
    case 'box':
      return { title: 'My box', step: '01 / 03' };
    case 'pick':
      return { title: 'Pick a tube' };
    case 'make-room':
      return { title: 'Make room' };
    case 'smaller-box':
      return { title: 'Smaller box' };
    case 'sold-out':
      return { title: 'Sold out' };
    case 'delivery':
      return { title: 'Delivery', step: '02 / 03' };
    case 'review':
      return { title: 'Review & save', step: '03 / 03' };
    case 'complete':
      return { title: 'Order saved' };
    case 'portrait-shades':
      return { title: 'Select shade' };
  }
}

export function StudioDrawer(props: StudioDrawerProps) {
  const {
    open,
    sheet,
    canGoBack,
    direction,
    activeFlavourId,
    boxState,
    filledCount,
    countsByFlavour,
    subtotalPence,
    deliveryPence,
    reducedMotion,
    onClose,
    onBack,
    onPush,
    onSelectFlavourAndClose,
    onAdd,
    onRemove,
    onReplace,
    onResize,
    onMix,
    onEmpty,
    onLoadOrder,
    onUndo,
    onSetRecipient,
    onSetDayIndex,
    onSetRoute,
    onSaveDeliveryToast,
    onOrderSavedToast,
    onClearFresh,
    customTubes = [],
    onUpdateCustomQty,
    onRemoveCustomTube,
    onScrollToSection,
  } = props;

  const {
    user,
    authReady,
    authBusy,
    authError,
    orders,
    ordersLoading,
    ordersError,
    signInWithGoogle,
    logOut,
    saveOrder,
    deleteOrder,
  } = useAuth();

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const paneRef = useRef<HTMLDivElement | null>(null);

  const [now, setNow] = useState(() => new Date());
  const [savingOrder, setSavingOrder] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Sync native <dialog> modal open/close
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  // Animate sheet pane transition when moving forward or back
  useEffect(() => {
    if (!open || !sheet || reducedMotion) return;
    const pane = paneRef.current;
    if (!pane) return;
    pane.scrollTop = 0;
    const offset = direction === 'forward' ? 16 : -16;
    pane.animate(
      [
        { opacity: 0.35, transform: `translateX(${offset}px)` },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 210, easing: 'cubic-bezier(0.19, 0.75, 0.22, 1)' }
    );
  }, [open, sheet, direction, reducedMotion]);

  // Clear fresh slot animation markers after drop finishes
  useEffect(() => {
    if (boxState.freshSlots.length === 0) return;
    const t = window.setTimeout(onClearFresh, 900);
    return () => window.clearTimeout(t);
  }, [boxState.freshSlots, onClearFresh]);

  // Refresh delivery cut-off clock every 30s and on tab focus
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const id = window.setInterval(refresh, 30000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  const days = useMemo(() => getDeliveryDays(now), [now]);
  const cutoffPassed = useMemo(() => isMorningCutoffPassed(now), [now]);
  const selectedDay = days[boxState.dayIndex] ?? days[0];
  const morningClosed = Boolean(selectedDay?.isTomorrow && cutoffPassed);

  useEffect(() => {
    if (morningClosed && boxState.route === 'morning') {
      onSetRoute('evening');
    }
  }, [morningClosed, boxState.route, onSetRoute]);

  const renderCarton = (interactive = true, compact = false) => {
    const rows = boxState.size === 6 ? 1 : boxState.size === 12 ? 2 : 3;
    const leans = [-4, 2, -2, 3, -3, 1];
    return (
      <div className="carton-box">
        <div className={`carton-grid rows-${rows} ${compact ? 'gap-1.5' : ''}`}>
          {boxState.slots.map((flavourId, idx) => {
            const isFresh = !reducedMotion && boxState.freshSlots.includes(idx);
            const lean = leans[idx % leans.length];
            if (flavourId === null) {
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={!interactive}
                  aria-label={`Empty slot ${idx + 1}, pick a paint tube`}
                  onClick={() => interactive && onPush({ id: 'pick', slotIndex: idx })}
                  className="carton-slot is-empty"
                >
                  <Icon name="plus" className="w-4 h-4 opacity-80" />
                </button>
              );
            }
            const f = PAINT_FLAVOURS[flavourId];
            return (
              <button
                key={idx}
                type="button"
                disabled={!interactive}
                aria-label={`Slot ${idx + 1}: ${f.name}. Click to swap.`}
                onClick={() => interactive && onPush({ id: 'pick', slotIndex: idx })}
                className={`carton-slot ${isFresh ? 'pack-drop' : ''}`}
                style={{
                  animationDelay: isFresh ? `${(idx % 6) * 38}ms` : undefined,
                  transform: `rotate(${lean}deg)`,
                }}
              >
                <PaintTube flavour={f} className="h-full w-full" />
              </button>
            );
          })}
        </div>
        <div className="carton-lip">
          ✱ Long Acre · <span className="font-serif-label normal-case tracking-normal">Alder &amp; Co.</span> · 60 ml tubes ✱
        </div>
      </div>
    );
  };

  const meta = getSheetMeta(sheet);
  const recipient = SAMPLE_RECIPIENTS[boxState.recipientId] ?? SAMPLE_RECIPIENTS[0];
  const deliveryWin = DELIVERY_WINDOWS.find((w) => w.id === boxState.route) ?? DELIVERY_WINDOWS[0];
  const totalPence = subtotalPence + deliveryPence;
  const isFull = filledCount === boxState.size;
  const emptyCount = boxState.size - filledCount;

  const lineItems = PAINT_FLAVOURS.filter((f) => countsByFlavour[f.id] > 0).map((f) => ({
    flavour: f,
    qty: countsByFlavour[f.id],
    totalPence: countsByFlavour[f.id] * f.pricePence,
  }));

  const handleSizeClick = (targetSize: BoxSize) => {
    if (targetSize === boxState.size) return;
    if (filledCount > targetSize) {
      onPush({ id: 'smaller-box', targetSize });
    } else {
      onResize(targetSize, false);
    }
  };

  const handleSaveOrder = async () => {
    setSaveError(null);
    let activeUser = user;
    if (!activeUser) {
      activeUser = await signInWithGoogle();
      if (!activeUser) return;
    }

    setSavingOrder(true);
    try {
      const saved = await saveOrder({
        boxSize: boxState.size,
        items: lineItems.map((li) => ({
          flavourId: li.flavour.id,
          name: li.flavour.name,
          pigmentCode: li.flavour.pigmentCode,
          qty: li.qty,
          unitPricePence: li.flavour.pricePence,
          lineTotalPence: li.totalPence,
        })),
        subtotalPence,
        deliveryPence,
        totalPence,
        recipientName: recipient.name,
        recipientAddress: recipient.address,
        deliveryDateLabel: selectedDay.label,
        deliveryWindowLabel: `${deliveryWin.name} · ${deliveryWin.hours}`,
        giftNote: '',
      });
      if (saved) {
        onOrderSavedToast(saved.orderNumber);
        onPush({ id: 'complete', savedOrderNumber: saved.orderNumber });
      }
    } catch {
      setSaveError('Could not save your order right now. Please try again.');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleCancelEvent = (e: React.SyntheticEvent<HTMLDialogElement>) => {
    e.preventDefault();
    if (canGoBack) onBack();
    else onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="studio-drawer"
      onCancel={handleCancelEvent}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      {/* Header */}
      {sheet && (
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#3a1e1e]/12 px-4 sm:px-6 pb-3.5 pt-[max(14px,env(safe-area-inset-top))]">
        <div className="flex min-w-0 items-center gap-3">
          {canGoBack && (
            <button
              type="button"
              aria-label="Go back"
              onClick={onBack}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#3a1e1e] text-[#3a1e1e] transition-colors hover:bg-[#3a1e1e] hover:text-[#fff8f3]"
            >
              <Icon name="arrow-left" className="h-4 w-4" />
            </button>
          )}
          <div className="min-w-0">
            <h2 className="truncate font-editorial text-[clamp(24px,2.5vw,32px)] font-black leading-none tracking-tight">
              {meta.title}
            </h2>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {meta.step && (
            <span className="font-mono-code tabular-nums text-xs font-bold tracking-[0.1em] text-[#3a1e1e]/65">
              {meta.step}
            </span>
          )}
          <button
            type="button"
            aria-label="Close drawer"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#3a1e1e] text-[#3a1e1e] transition-colors hover:bg-[#3a1e1e] hover:text-[#fff8f3]"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
      </div>
      )}

      {/* Scrolling Pane */}
      <div ref={paneRef} className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5 [-webkit-overflow-scrolling:touch]">
        {sheet?.id === 'menu' && (
          <div className="flex flex-col divide-y divide-[#3a1e1e]/12">
            {[
              { label: 'Paints', sub: `Browse all ${PAINT_FLAVOURS.length} vintage-tubed pigments`, action: () => onPush({ id: 'flavours' }) },
              {
                label: 'Custom Paint Maker',
                sub: 'Mix your own bespoke 60 ml tube',
                action: () => {
                  onClose();
                  onScrollToSection?.('custom-paint-maker');
                },
              },
              { label: 'Our story', sub: 'Two flatmates & one Long Acre mill', action: () => onPush({ id: 'story' }) },
              { label: 'Delivery', sub: 'Morning van & evening courier', action: () => onPush({ id: 'delivery', fromNav: true }) },
              { label: 'My box', sub: `${filledCount} of ${boxState.size} tubes packed`, action: () => onPush({ id: 'box' }) },
              {
                label: 'Order history',
                sub: user ? `Signed in as ${user.displayName || user.email}` : 'Sign in to remember your orders',
                action: () => onPush({ id: 'orders' }),
              },
            ].map((row) => (
              <button
                key={row.label}
                type="button"
                onClick={row.action}
                className="flex items-center justify-between py-5 text-left transition-opacity hover:opacity-75"
              >
                <div>
                  <div className="font-editorial text-2xl font-black leading-none">{row.label}</div>
                  <div className="mt-1 text-sm text-[#3a1e1e]/70">{row.sub}</div>
                </div>
                <Icon name="arrow-right" className="h-5 w-5" />
              </button>
            ))}
          </div>
        )}

        {sheet?.id === 'orders' && (
          <div className="space-y-5">
            {!authReady ? (
              <p className="text-sm text-[#3a1e1e]/70">Checking your saved studio session…</p>
            ) : !user ? (
              <div className="rounded-2xl border border-[#3a1e1e]/12 bg-white p-6 text-center shadow-sm">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#3a1e1e] text-[#fff8f3]">
                  <Icon name="user" className="h-7 w-7" />
                </div>
                <h3 className="mt-4 font-editorial text-2xl font-black">Sign in to save your orders</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#3a1e1e]/75">
                  Log in with Google and we&apos;ll remember you on this device, keep every custom paint box you save, and let you reorder any favourite mix in one click.
                </p>
                {authError && (
                  <p className="mt-3 rounded-lg bg-[#c8204c]/12 px-3 py-2 text-xs font-semibold text-[#911435]">
                    {authError}
                  </p>
                )}
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void signInWithGoogle()}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#3a1e1e] px-5 py-3.5 text-sm font-bold text-[#fff8f3] transition-opacity hover:opacity-92 disabled:opacity-50"
                >
                  <Icon name="user" className="h-4 w-4" />
                  <span>{authBusy ? 'Signing in…' : 'Continue with Google'}</span>
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3.5 rounded-2xl border border-[#3a1e1e]/12 bg-white p-4">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      className="h-12 w-12 rounded-full object-cover border border-[#3a1e1e]/15"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#3a1e1e] text-[#fff8f3] font-bold">
                      {(user.displayName || user.email || 'A').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold text-sm">{user.displayName || 'Studio Customer'}</div>
                    <div className="truncate text-xs text-[#3a1e1e]/65">{user.email}</div>
                    <div className="mt-0.5 text-[11px] font-semibold text-[#0d7066]">
                      Remembered on this device
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void logOut()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#3a1e1e]/25 px-3 py-1.5 text-xs font-bold hover:bg-[#3a1e1e] hover:text-[#fff8f3]"
                  >
                    <Icon name="logout" className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#3a1e1e]/65">
                      Saved orders ({orders.length})
                    </h3>
                  </div>

                  {ordersError && (
                    <p className="mt-2 rounded-lg bg-[#c8204c]/12 px-3 py-2 text-xs font-semibold text-[#911435]">
                      {ordersError}
                    </p>
                  )}

                  {ordersLoading ? (
                    <p className="py-8 text-center text-sm text-[#3a1e1e]/65">Loading your order history…</p>
                  ) : orders.length === 0 ? (
                    <div className="mt-3 rounded-2xl border border-dashed border-[#3a1e1e]/25 px-5 py-10 text-center">
                      <Icon name="history" className="mx-auto h-7 w-7 opacity-45" />
                      <p className="mt-2.5 text-sm font-bold">No saved orders yet</p>
                      <p className="mt-1 text-xs text-[#3a1e1e]/65">
                        Build a 6, 12, or 18-tube box and save it at checkout to see it here.
                      </p>
                      <button
                        type="button"
                        onClick={() => onPush({ id: 'box' })}
                        className="mt-4 rounded-full bg-[#3a1e1e] px-5 py-2 text-xs font-bold text-[#fff8f3]"
                      >
                        Build a paint box
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {orders.map((order) => (
                        <div
                          key={order.id}
                          className="rounded-2xl border border-[#3a1e1e]/12 bg-white p-4 shadow-sm"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-mono-code text-sm font-bold">
                                  {order.orderNumber}
                                </span>
                                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0d7066]">
                                  {order.status}
                                </span>
                              </div>
                              <div className="text-xs text-[#3a1e1e]/65">
                                {new Date(order.createdAtMs).toLocaleDateString('en-GB', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}{' '}
                                · {order.boxSize}-tube box
                              </div>
                            </div>
                            <span className="tabular-nums font-bold text-sm">
                              {formatGBP(order.totalPence)}
                            </span>
                          </div>

                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {order.items.map((item, idx) => (
                              <span
                                key={`${item.flavourId}-${idx}`}
                                className="inline-flex items-center gap-1 rounded-md bg-[#3a1e1e]/6 px-2 py-0.5 text-[11px] font-semibold"
                              >
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{
                                    backgroundColor:
                                      PAINT_FLAVOURS[item.flavourId]?.tubeBodyHex ?? '#3a1e1e',
                                  }}
                                />
                                {item.qty}× {item.name}
                              </span>
                            ))}
                          </div>

                          {order.giftNote && (
                            <p className="mt-2.5 font-caveat text-lg leading-snug text-[#3a1e1e]/85">
                              “{order.giftNote}”
                            </p>
                          )}

                          <div className="mt-3 flex items-center justify-between border-t border-[#3a1e1e]/10 pt-3">
                            <span className="text-[11px] text-[#3a1e1e]/60">
                              {order.recipientName} · {order.deliveryDateLabel}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label={`Delete saved order ${order.orderNumber}`}
                                onClick={() => void deleteOrder(order.id)}
                                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#3a1e1e]/20 text-[#3a1e1e]/65 hover:border-[#c8204c] hover:text-[#c8204c]"
                              >
                                <Icon name="trash" className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onLoadOrder(order);
                                  onPush({ id: 'box' });
                                }}
                                className="rounded-full bg-[#3a1e1e] px-3.5 py-1.5 text-xs font-bold text-[#fff8f3]"
                              >
                                Reorder
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {sheet?.id === 'flavours' && (
          <div>
            <p className="text-[15px] font-medium leading-relaxed text-[#3a1e1e]/80 mb-4">
              {PAINT_FLAVOURS.length} archival heavy-body pigments in crushed aluminum 60 ml tubes.
            </p>
            <div className="grid grid-cols-2 gap-3.5">
              {PAINT_FLAVOURS.map((f) => {
                const isCurrent = f.id === activeFlavourId;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      onSelectFlavourAndClose(f.id);
                      onClose();
                    }}
                    className={`relative flex flex-col items-center rounded-2xl border-2 p-3 text-center transition-all ${
                      isCurrent
                        ? 'border-[#3a1e1e] bg-[#3a1e1e]/6 shadow-sm'
                        : 'border-[#3a1e1e]/15 bg-white hover:border-[#3a1e1e]/40'
                    }`}
                  >
                    <div className="h-28 w-12 my-1">
                      <PaintTube flavour={f} className="h-full w-full" />
                    </div>
                    <div className="mt-2 w-full">
                      <div className="truncate font-bold text-xs">{f.name}</div>
                      <div className="font-mono-code text-[10px] font-bold text-[#3a1e1e]/55">
                        {f.pigmentCode}
                      </div>
                      <div className="mt-1 font-mono-code text-xs font-bold">
                        {formatGBP(f.pricePence)}
                      </div>
                    </div>
                    {f.soldOut && (
                      <span className="absolute top-2 right-2 rounded bg-[#c8204c] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white">
                        Sold out
                      </span>
                    )}
                    {isCurrent && (
                      <span className="absolute top-2 left-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#3a1e1e] text-[#fff8f3]">
                        <Icon name="check" className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {sheet?.id === 'portrait-shades' && (
          <div className="space-y-4">
            <p className="text-sm font-medium text-[#3a1e1e]/80">
              Select a pigment shade for the portrait hero:
            </p>
            <div className="grid grid-cols-2 gap-3.5">
              {PAINT_FLAVOURS.map((f) => {
                const isCurrent = f.id === activeFlavourId;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      onSelectFlavourAndClose(f.id);
                      onClose();
                    }}
                    className={`relative flex flex-col items-center rounded-2xl border-2 p-3 text-center transition-all ${
                      isCurrent
                        ? 'border-[#3a1e1e] bg-[#3a1e1e]/6 shadow-sm'
                        : 'border-[#3a1e1e]/15 bg-white hover:border-[#3a1e1e]/40'
                    }`}
                  >
                    <div className="h-28 w-12 my-1">
                      <PaintTube flavour={f} className="h-full w-full" />
                    </div>
                    <div className="mt-2 w-full">
                      <div className="truncate font-bold text-xs">{f.name}</div>
                      <div className="font-mono-code text-[10px] font-bold text-[#3a1e1e]/55">
                        {f.pigmentCode}
                      </div>
                      <div className="mt-1 font-mono-code text-xs font-bold">
                        {formatGBP(f.pricePence)}
                      </div>
                    </div>
                    {isCurrent && (
                      <span className="absolute top-2 left-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#3a1e1e] text-[#fff8f3]">
                        <Icon name="check" className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {sheet?.id === 'story' && (
          <div className="space-y-5">
            <div className="story-rays relative overflow-hidden rounded-2xl px-6 pb-4 pt-8 text-center text-[#fff8f3]">
              <AlderWordmark className="mx-auto h-12 w-auto text-[#fff8f3]" />
              <div className="mt-4 flex items-end justify-center gap-2">
                {[0, 6, 12].map((id, i) => (
                  <div
                    key={id}
                    className="h-28 w-12"
                    style={{ transform: `rotate(${(i - 1) * 14}deg) translateY(${i === 1 ? -6 : 4}px)` }}
                  >
                    <PaintTube flavour={PAINT_FLAVOURS[id]} />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-editorial text-2xl font-black">Two flatmates. One pigment mill.</h3>
              <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-[#3a1e1e]/85">
                <p>
                  Ada and Remy started mulling heavy mineral pigments by hand on a chipped slab off Long Acre, chasing colour that stayed glossy and alive off the palette knife.
                </p>
                <p>
                  Inspired by nineteenth-century copperplate ink tubes, every batch is crimped into collapsible silver aluminum so each squeeze shapes its own ridge and dent in the studio.
                </p>
                <p>
                  Sixteen studio staples spanning luminous roses, kiln-fired earths, ochre golds, cool viridians, and stormy indigo inks.
                </p>
              </div>
              <p className="mt-4 font-caveat text-3xl text-[#3a1e1e]">Ada &amp; Remy</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="overflow-hidden rounded-xl border border-[#3a1e1e]/12 bg-white p-2">
                <img
                  src={STORY_PAINTING_ONE}
                  alt="Viridian Teal watercolor portrait study painted in the Alder studio"
                  className="aspect-[4/5] w-full rounded-lg object-cover object-top bg-[#f5f3ee]"
                  referrerPolicy="no-referrer"
                />
                <p className="mt-1.5 text-[11px] font-medium text-[#3a1e1e]/65">
                  Portrait wash in Viridian Teal.
                </p>
              </div>
              <div className="overflow-hidden rounded-xl border border-[#3a1e1e]/12 bg-white p-2">
                <img
                  src={STORY_PAINTING_TWO}
                  alt="Burnt Sienna and Forest Emerald dragonfly ink portrait painting"
                  className="aspect-[4/5] w-full rounded-lg object-cover object-center bg-[#f5f3ee]"
                  referrerPolicy="no-referrer"
                />
                <p className="mt-1.5 text-[11px] font-medium text-[#3a1e1e]/65">
                  Burnt Sienna &amp; emerald ink study.
                </p>
              </div>
            </div>
          </div>
        )}

        {sheet?.id === 'box-ingredients' && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#3a1e1e]/5 p-4 text-sm">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#3a1e1e]/65">
                Safety summary
              </div>
              <p className="mt-1.5 leading-relaxed">
                All packed tubes are water-cleanup heavy-body acrylics conforming to ASTM D-4236 studio safety standards. Avoid inhaling dry dust when sanding cured impasto.
              </p>
            </div>
            <div className="divide-y divide-[#3a1e1e]/12">
              {lineItems.length === 0 ? (
                <p className="py-6 text-sm text-[#3a1e1e]/70">No tubes packed in your box yet.</p>
              ) : (
                lineItems.map(({ flavour, qty }) => (
                  <div key={flavour.id} className="py-3.5">
                    <div className="flex items-baseline justify-between text-sm font-bold">
                      <span>{flavour.name}</span>
                      <span className="tabular-nums text-xs text-[#3a1e1e]/70">
                        {qty} × {flavour.sizeLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#3a1e1e]/75">
                      {flavour.ingredients}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {sheet?.id === 'box' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">How big a box?</h3>
              <button
                type="button"
                disabled={boxState.history.length === 0}
                onClick={onUndo}
                className="inline-flex items-center gap-1.5 text-xs font-bold underline underline-offset-4 disabled:opacity-35"
              >
                <Icon name="undo" className="h-3.5 w-3.5" />
                <span>Undo</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {BOX_SIZES.map((sz) => {
                const active = boxState.size === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSizeClick(sz)}
                    className={`rounded-xl border-2 px-3 py-2.5 text-center transition-colors ${
                      active
                        ? 'border-[#3a1e1e] bg-[#3a1e1e] text-[#fff8f3]'
                        : 'border-[#3a1e1e]/25 bg-transparent text-[#3a1e1e] hover:border-[#3a1e1e]'
                    }`}
                  >
                    <div className="font-editorial text-xl font-black leading-none">{sz} tubes</div>
                    <div className="mt-1 text-[11px] font-semibold opacity-80">Studio tray</div>
                  </button>
                );
              })}
            </div>

            {renderCarton(true, false)}

            <div className="flex items-center justify-between text-sm font-bold">
              <span className="tabular-nums">
                {filledCount} of {boxState.size} packed
              </span>
              {isFull && (
                <button
                  type="button"
                  onClick={onMix}
                  className="text-xs font-extrabold underline underline-offset-4"
                >
                  Remix
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onPush({ id: 'box-ingredients' })}
              className="flex w-full items-center justify-between rounded-xl border border-[#3a1e1e]/15 px-4 py-3 text-sm font-semibold hover:bg-[#3a1e1e]/5"
            >
              <span>Pigments &amp; studio safety</span>
              <Icon name="arrow-right" className="h-4 w-4" />
            </button>

            <div className="divide-y divide-[#3a1e1e]/12">
              {PAINT_FLAVOURS.map((f) => {
                const count = countsByFlavour[f.id];
                return (
                  <div key={f.id} className="flex items-center gap-3 py-2.5">
                    <div className="h-12 w-6 shrink-0">
                      <PaintTube flavour={f} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold">{f.name}</div>
                      <div className="font-mono-code tabular-nums text-[11px] text-[#3a1e1e]/65">
                        {formatGBP(f.pricePence)} · {f.pigmentCode}
                        {f.soldOut ? ' · Sold out' : ''}
                      </div>
                    </div>
                    {f.soldOut ? (
                      <button
                        type="button"
                        onClick={() => onPush({ id: 'sold-out', flavourId: f.id })}
                        className="rounded-full border border-[#3a1e1e]/30 px-3 py-1 text-xs font-bold"
                      >
                        Alternative
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 rounded-full border-2 border-[#3a1e1e] px-2 py-1">
                        <button
                          type="button"
                          aria-label={`Remove one ${f.name}`}
                          disabled={count === 0}
                          onClick={() => onRemove(f.id)}
                          className="p-0.5 disabled:opacity-30"
                        >
                          <Icon name="minus" className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-5 text-center tabular-nums text-sm font-bold">
                          {count}
                        </span>
                        <button
                          type="button"
                          aria-label={`Add one ${f.name}`}
                          disabled={filledCount >= 18}
                          onClick={() =>
                            filledCount === boxState.size && boxState.size === 18
                              ? onPush({ id: 'make-room', addFlavourId: f.id, addQty: 1 })
                              : onAdd(f.id, 1)
                          }
                          className="p-0.5 disabled:opacity-30"
                        >
                          <Icon name="plus" className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {customTubes.length > 0 && (
              <div className="rounded-2xl border border-[#3a1e1e]/15 bg-[#f7f1e3] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono-code text-[10.5px] font-bold uppercase tracking-wider text-[#3a1e1e]/68">
                    Custom Studio Mixes ({customTubes.reduce((s, c) => s + c.qty, 0)})
                  </span>
                  <span className="text-[10.5px] text-[#3a1e1e]/55">Saved in browser</span>
                </div>
                <div className="divide-y divide-[#3a1e1e]/10">
                  {customTubes.map((ct) => (
                    <div key={ct.id} className="flex items-center gap-3 py-2">
                      <span
                        className="w-8 h-8 rounded-lg shrink-0 border border-black/20"
                        style={{ backgroundColor: ct.hex }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold">{ct.customName}</div>
                        <div className="font-mono-code text-[10.5px] text-[#3a1e1e]/65 tabular-nums">
                          {ct.hex.toUpperCase()} · {ct.finish} · {formatGBP(ct.pricePence)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateCustomQty?.(ct.id, -1)}
                          aria-label={`Remove one ${ct.customName}`}
                          className="w-6 h-6 rounded-full border border-[#3a1e1e]/25 flex items-center justify-center text-xs font-bold"
                        >
                          −
                        </button>
                        <span className="font-mono-code text-xs tabular-nums w-4 text-center">{ct.qty}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateCustomQty?.(ct.id, 1)}
                          aria-label={`Add one ${ct.customName}`}
                          className="w-6 h-6 rounded-full border border-[#3a1e1e]/25 flex items-center justify-center text-xs font-bold"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveCustomTube?.(ct.id)}
                          aria-label={`Delete ${ct.customName}`}
                          className="ml-1 text-[10px] underline text-[#c8204c]"
                        >
                          Drop
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-1 text-xs font-bold">
              <button
                type="button"
                onClick={onClose}
                className="underline underline-offset-4"
              >
                Keep browsing
              </button>
              <button
                type="button"
                disabled={filledCount === 0}
                onClick={onEmpty}
                className="underline underline-offset-4 disabled:opacity-35"
              >
                Empty box
              </button>
            </div>
          </div>
        )}

        {sheet?.id === 'pick' && (
          <div>
            <p className="text-sm text-[#3a1e1e]/75">
              Choose a paint tube for slot {sheet.slotIndex + 1}.
            </p>
            <div className="mt-4 divide-y divide-[#3a1e1e]/12">
              {PAINT_FLAVOURS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  disabled={f.soldOut}
                  onClick={() => {
                    onReplace(sheet.slotIndex, f.id);
                    onBack();
                  }}
                  className="flex w-full items-center gap-3.5 py-3 text-left disabled:opacity-40"
                >
                  <div className="h-14 w-7 shrink-0">
                    <PaintTube flavour={f} />
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-sm">{f.name}</div>
                    <div className="text-xs text-[#3a1e1e]/70">
                      {f.pigmentCode} · {f.finish} · {formatGBP(f.pricePence)}
                      {f.soldOut ? ' · Sold out' : ''}
                    </div>
                  </div>
                  {!f.soldOut && <Icon name="plus" className="h-4 w-4" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {sheet?.id === 'make-room' && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-[#3a1e1e]/80">
              Your {boxState.size}-tube box is full. Swap out a tube below to pack{' '}
              <strong>{PAINT_FLAVOURS[sheet.addFlavourId]?.name}</strong>, or expand your box.
            </p>
            {boxState.size < 18 && (
              <button
                type="button"
                onClick={() => {
                  const next = (boxState.size === 6 ? 12 : 18) as BoxSize;
                  onResize(next, false);
                  onAdd(sheet.addFlavourId, sheet.addQty);
                  onBack();
                }}
                className="w-full rounded-full bg-[#3a1e1e] py-3 text-sm font-bold text-[#fff8f3]"
              >
                Grow to {boxState.size === 6 ? 12 : 18} &amp; add
              </button>
            )}
            <div className="divide-y divide-[#3a1e1e]/12">
              {PAINT_FLAVOURS.filter((f) => countsByFlavour[f.id] > 0).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    const idx = boxState.slots.indexOf(f.id);
                    if (idx !== -1) onReplace(idx, sheet.addFlavourId);
                    onBack();
                  }}
                  className="flex w-full items-center justify-between py-3 text-left text-sm"
                >
                  <span className="font-bold">Swap out 1 {f.name}</span>
                  <span className="text-xs font-bold underline">Replace</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {sheet?.id === 'smaller-box' && (() => {
          const packed = boxState.slots.filter((s): s is number => s !== null);
          const kept = packed.slice(0, sheet.targetSize);
          const removed = packed.slice(sheet.targetSize);
          return (
            <div className="space-y-4">
              <p className="text-sm text-[#3a1e1e]/80">
                Switching to {sheet.targetSize} tubes keeps your first {kept.length} paints and removes {removed.length}.
              </p>
              <div className="rounded-xl bg-[#3a1e1e]/5 p-4 text-sm">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#3a1e1e]/65">
                  Comes out
                </div>
                <ul className="mt-2 space-y-1 text-sm">
                  {removed.map((id, i) => (
                    <li key={i}>{PAINT_FLAVOURS[id].name}</li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => {
                  onResize(sheet.targetSize, true);
                  onBack();
                }}
                className="w-full rounded-full bg-[#3a1e1e] py-3 text-sm font-bold text-[#fff8f3]"
              >
                Switch to {sheet.targetSize} tubes
              </button>
            </div>
          );
        })()}

        {sheet?.id === 'sold-out' && (() => {
          const f = PAINT_FLAVOURS[sheet.flavourId];
          const alt = PAINT_FLAVOURS[f.alternativeId ?? 12];
          return (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-[#3a1e1e]/85">
                <strong>{f.name}</strong> is temporarily out of stock while our studio mills a fresh batch. We recommend <strong>{alt.name}</strong> — deep pooling wash and similar archival richness.
              </p>
              <div className="flex items-center gap-4 rounded-xl bg-[#cfd9ec]/65 p-4">
                <div className="h-20 w-10">
                  <PaintTube flavour={alt} />
                </div>
                <div className="flex-1">
                  <div className="font-bold">{alt.name}</div>
                  <div className="text-xs text-[#3a1e1e]/75">{alt.coat} · {formatGBP(alt.pricePence)}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onAdd(alt.id, 1);
                  onBack();
                }}
                className="w-full rounded-full bg-[#3a1e1e] py-3 text-sm font-bold text-[#fff8f3]"
              >
                Add {alt.name} instead
              </button>
            </div>
          );
        })()}

        {sheet?.id === 'delivery' && (
          <div className="space-y-5">
            <p className="font-medium text-[#3a1e1e]/85">Fresh from our Long Acre studio to the doorstep.</p>

            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#3a1e1e]/65">
                Choose day
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {days.map((d) => {
                  const active = boxState.dayIndex === d.index;
                  return (
                    <button
                      key={d.index}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSetDayIndex(d.index)}
                      className={`rounded-xl border-2 px-2 py-2.5 text-xs font-bold transition-colors ${
                        active
                          ? 'border-[#3a1e1e] bg-[#3a1e1e] text-[#fff8f3]'
                          : 'border-[#3a1e1e]/25 hover:border-[#3a1e1e]'
                      }`}
                    >
                      {d.isTomorrow ? 'Tomorrow' : d.shortLabel.split(',')[0]}
                      <span className="mt-0.5 block font-normal opacity-80">
                        {d.date.getDate()} {d.date.toLocaleDateString('en-GB', { month: 'short' })}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {morningClosed && (
              <div className="rounded-xl bg-[#d55575]/18 px-3.5 py-2.5 text-xs font-semibold text-[#3a1e1e]">
                It is past 14:00 — tomorrow&apos;s morning van has closed, so we selected the evening courier.
              </div>
            )}

            <div className="space-y-2.5" role="radiogroup" aria-label="Delivery window">
              {DELIVERY_WINDOWS.map((win) => {
                const isClosed = win.id === 'morning' && morningClosed;
                const active = boxState.route === win.id;
                return (
                  <button
                    key={win.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={isClosed}
                    onClick={() => onSetRoute(win.id)}
                    className={`flex w-full items-center justify-between rounded-xl border-2 px-4 py-3 text-left transition-colors disabled:opacity-45 ${
                      active
                        ? 'border-[#3a1e1e] bg-[#3a1e1e]/6'
                        : 'border-[#3a1e1e]/20 hover:border-[#3a1e1e]'
                    }`}
                  >
                    <div>
                      <div className={`text-sm font-bold ${isClosed ? 'line-through' : ''}`}>
                        {win.name} {isClosed ? '· Closed' : ''}
                      </div>
                      <div className="text-xs text-[#3a1e1e]/70">{win.hours}</div>
                    </div>
                    <span className="tabular-nums text-sm font-bold">{formatGBP(win.pricePence)}</span>
                  </button>
                );
              })}
            </div>

            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#3a1e1e]/65">
                Recipient
              </div>
              <div className="mt-2 space-y-2">
                {SAMPLE_RECIPIENTS.map((r) => {
                  const active = boxState.recipientId === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSetRecipient(r.id)}
                      className={`w-full rounded-xl border-2 px-4 py-3 text-left transition-colors ${
                        active
                          ? 'border-[#3a1e1e] bg-[#3a1e1e]/6'
                          : 'border-[#3a1e1e]/20 hover:border-[#3a1e1e]'
                      }`}
                    >
                      <div className="text-sm font-bold">{r.name}</div>
                      <div className="text-xs text-[#3a1e1e]/70">{r.address}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {sheet?.id === 'review' && (
          <div className="space-y-5">
            {renderCarton(false, true)}

            <div className="divide-y divide-[#3a1e1e]/12 text-sm">
              {lineItems.map(({ flavour, qty, totalPence: lt }) => (
                <div key={flavour.id} className="flex justify-between py-2.5">
                  <span>
                    {qty} × {flavour.name}
                  </span>
                  <span className="tabular-nums font-bold">{formatGBP(lt)}</span>
                </div>
              ))}
              <div className="flex justify-between py-2.5 text-[#3a1e1e]/75">
                <span>Delivery ({deliveryWin.name})</span>
                <span className="tabular-nums">{formatGBP(deliveryPence)}</span>
              </div>
            </div>

            <div className="rounded-xl bg-[#3a1e1e]/5 p-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#3a1e1e]/65">
                  Delivery details
                </span>
                <button
                  type="button"
                  onClick={() => onPush({ id: 'delivery' })}
                  className="text-xs font-bold underline"
                >
                  Edit
                </button>
              </div>
              <div className="mt-1.5 font-bold">{recipient.name}</div>
              <div className="text-xs text-[#3a1e1e]/75">{recipient.address}</div>
              <div className="mt-1 text-xs font-semibold">
                {selectedDay.label} · {deliveryWin.hours}
              </div>
            </div>

            {!user && (
              <div className="rounded-xl border border-[#3a1e1e]/20 bg-white p-4 text-sm">
                <div className="font-bold">Save this order to your history</div>
                <p className="mt-1 text-xs text-[#3a1e1e]/70">
                  Sign in with Google so we remember you next time and keep your custom box orders saved.
                </p>
              </div>
            )}

            {saveError && (
              <p className="rounded-lg bg-[#c8204c]/12 px-3 py-2 text-xs font-semibold text-[#911435]">
                {saveError}
              </p>
            )}
          </div>
        )}

        {sheet?.id === 'complete' && (
          <div className="space-y-5 text-center">
            <div className="mx-auto h-24 w-24">
              <CompleteStamp className={reducedMotion ? 'h-full w-full' : 'h-full w-full stamp-pop'} />
            </div>
            <div>
              <h3 className="font-editorial text-3xl font-black">Order saved!</h3>
              <p className="mt-1 font-mono-code text-xs text-[#3a1e1e]/75">
                {sheet.savedOrderNumber ? `Ref ${sheet.savedOrderNumber} · ` : ''}
                Ready for {recipient.name} · {selectedDay.shortLabel}
              </p>
            </div>

            {renderCarton(false, true)}

            <div className="rounded-2xl bg-white p-5 text-left shadow-sm">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#3a1e1e]/60">
                Packing list for {boxState.size}
              </div>
              <div className="mt-3 divide-y divide-[#3a1e1e]/10 text-sm">
                {lineItems.map(({ flavour, qty, totalPence: lt }) => (
                  <div key={flavour.id} className="flex justify-between py-2">
                    <span>
                      {qty} × {flavour.name}
                    </span>
                    <span className="tabular-nums font-bold">{formatGBP(lt)}</span>
                  </div>
                ))}
                <div className="flex justify-between py-2 text-[#3a1e1e]/75">
                  <span>{deliveryWin.name}</span>
                  <span className="tabular-nums">{formatGBP(deliveryPence)}</span>
                </div>
                <div className="flex justify-between pt-3 font-extrabold">
                  <span>Total</span>
                  <span className="tabular-nums">{formatGBP(totalPence)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      {sheet && (
        <div className="shrink-0 border-t border-[#3a1e1e]/12 px-4 sm:px-6 pt-4 pb-[max(16px,env(safe-area-inset-bottom))]">
          {sheet.id === 'story' && (
            <button
              type="button"
              onClick={() => onPush({ id: 'flavours' })}
              className="w-full rounded-full bg-[#3a1e1e] py-3.5 text-sm font-bold text-[#fff8f3]"
            >
              Meet all {PAINT_FLAVOURS.length} paints
            </button>
          )}

          {sheet.id === 'box' && (
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between text-sm font-bold">
                <span>Subtotal</span>
                <span className="tabular-nums text-base">{formatGBP(subtotalPence)}</span>
              </div>
              {isFull ? (
                <button
                  type="button"
                  onClick={() => onPush({ id: 'delivery' })}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#3a1e1e] py-3.5 text-sm font-bold text-[#fff8f3]"
                >
                  <span>Delivery</span>
                  <Icon name="arrow-right" className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onMix}
                  className="w-full rounded-full bg-[#3a1e1e] py-3.5 text-sm font-bold text-[#fff8f3]"
                >
                  {filledCount === 0 ? 'Fill with a mix' : `Mix in ${emptyCount} tubes`}
                </button>
              )}
            </div>
          )}

          {sheet.id === 'delivery' && (
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between text-sm font-bold">
                <span>Delivery</span>
                <span className="tabular-nums">{formatGBP(deliveryPence)}</span>
              </div>
              {sheet.fromNav ? (
                <button
                  type="button"
                  onClick={onSaveDeliveryToast}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#3a1e1e] py-3.5 text-sm font-bold text-[#fff8f3]"
                >
                  <span>Save delivery</span>
                  <Icon name="check" className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onPush({ id: 'review' })}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#3a1e1e] py-3.5 text-sm font-bold text-[#fff8f3]"
                >
                  <span>Review &amp; save order</span>
                  <Icon name="arrow-right" className="h-4 w-4" />
                </button>
              )}
            </div>
          )}

          {sheet.id === 'review' && (
            <div className="space-y-2.5">
              <div className="flex items-baseline justify-between text-sm font-bold">
                <span>Total</span>
                <span className="tabular-nums text-base">{formatGBP(totalPence)}</span>
              </div>
              <button
                type="button"
                disabled={savingOrder || authBusy || lineItems.length === 0}
                onClick={() => void handleSaveOrder()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#3a1e1e] py-3.5 text-sm font-bold text-[#fff8f3] disabled:opacity-50"
              >
                <Icon name="check" className="h-4 w-4" />
                <span>
                  {savingOrder
                    ? 'Saving order…'
                    : user
                    ? 'Save order to history'
                    : 'Sign in with Google & save order'}
                </span>
              </button>
            </div>
          )}

          {sheet.id === 'complete' && (
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => onPush({ id: 'orders' })}
                className="flex-1 rounded-full border-2 border-[#3a1e1e] py-3 text-sm font-bold"
              >
                View history
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-full bg-[#3a1e1e] py-3 text-sm font-bold text-[#fff8f3]"
              >
                Done
              </button>
            </div>
          )}

          <p className="mt-2.5 text-center text-[11px] font-medium text-[#3a1e1e]/55">
            {user ? `Signed in as ${user.displayName || user.email} · No card charged` : 'Local demo shop · No card charged'}
          </p>
        </div>
      )}
    </dialog>
  );
}
