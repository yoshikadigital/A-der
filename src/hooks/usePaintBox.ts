import { useCallback, useMemo, useState } from 'react';
import {
  BOX_SIZES,
  DELIVERY_WINDOWS,
  PAINT_FLAVOURS,
  type BoxSize,
} from '../data/paints';

export interface UndoEntry {
  slots: Array<number | null>;
  size: BoxSize;
  label: string;
}

export interface PaintBoxState {
  slots: Array<number | null>;
  size: BoxSize;
  history: UndoEntry[];
  lastActionLabel: string;
  recipientId: number;
  dayIndex: number;
  route: 'morning' | 'evening';
  /** Slot indices that just filled, used for pack-in drop animation */
  freshSlots: number[];
}

const MAX_UNDO = 32;

function getSmallestFit(count: number): BoxSize {
  if (count <= 6) return 6;
  if (count <= 12) return 12;
  return 18;
}

export function usePaintBox() {
  const [state, setState] = useState<PaintBoxState>({
    slots: Array(6).fill(null),
    size: 6,
    history: [],
    lastActionLabel: '',
    recipientId: 0,
    dayIndex: 0,
    route: 'morning',
    freshSlots: [],
  });

  const filledCount = useMemo(
    () => state.slots.filter((s) => s !== null).length,
    [state.slots]
  );

  const countsByFlavour = useMemo(() => {
    const counts = Array(PAINT_FLAVOURS.length).fill(0) as number[];
    for (const s of state.slots) {
      if (s !== null && counts[s] !== undefined) counts[s]++;
    }
    return counts;
  }, [state.slots]);

  const subtotalPence = useMemo(() => {
    let total = 0;
    for (const s of state.slots) {
      if (s !== null && PAINT_FLAVOURS[s]) total += PAINT_FLAVOURS[s].pricePence;
    }
    return total;
  }, [state.slots]);

  const deliveryPence = useMemo(() => {
    const win = DELIVERY_WINDOWS.find((w) => w.id === state.route) ?? DELIVERY_WINDOWS[0];
    return win.pricePence;
  }, [state.route]);

  const pushHistory = (prev: PaintBoxState, label: string): UndoEntry[] => {
    return [
      ...prev.history.slice(-(MAX_UNDO - 1)),
      { slots: [...prev.slots], size: prev.size, label },
    ];
  };

  const add = useCallback(
    (
      flavourId: number,
      qty: number
    ): { ok: boolean; grewTo?: BoxSize; full?: boolean; label: string; willBeFull: boolean } => {
      const flavour = PAINT_FLAVOURS[flavourId];
      if (!flavour || flavour.soldOut) {
        return { ok: false, label: 'Sold out', willBeFull: false };
      }

      const currentFilled = state.slots.filter((s) => s !== null).length;
      if (currentFilled + qty > 18) {
        return { ok: false, full: true, label: 'Full box', willBeFull: true };
      }

      const needed = currentFilled + qty;
      const targetSize = Math.max(state.size, getSmallestFit(needed)) as BoxSize;
      const grew = targetSize !== state.size;
      const label = grew
        ? `Packed in a ${targetSize}-tube box`
        : `Added ${qty} ${flavour.name}`;

      setState((prev) => {
        const nextSlots = [...prev.slots];
        while (nextSlots.length < targetSize) nextSlots.push(null);
        const fresh: number[] = [];
        let remaining = qty;
        for (let i = 0; i < nextSlots.length && remaining > 0; i++) {
          if (nextSlots[i] === null) {
            nextSlots[i] = flavourId;
            fresh.push(i);
            remaining--;
          }
        }
        return {
          ...prev,
          slots: nextSlots,
          size: targetSize,
          history: pushHistory(prev, label),
          lastActionLabel: label,
          freshSlots: fresh,
        };
      });

      return {
        ok: true,
        grewTo: grew ? targetSize : undefined,
        label,
        willBeFull: needed === targetSize,
      };
    },
    [state.slots, state.size]
  );

  const replace = useCallback((slotIndex: number, flavourId: number) => {
    const flavour = PAINT_FLAVOURS[flavourId];
    if (!flavour || flavour.soldOut) return;
    const label = `Swapped in ${flavour.name}`;
    setState((prev) => {
      if (slotIndex < 0 || slotIndex >= prev.slots.length) return prev;
      const nextSlots = [...prev.slots];
      nextSlots[slotIndex] = flavourId;
      return {
        ...prev,
        slots: nextSlots,
        history: pushHistory(prev, label),
        lastActionLabel: label,
        freshSlots: [slotIndex],
      };
    });
  }, []);

  const remove = useCallback((flavourId: number) => {
    const flavour = PAINT_FLAVOURS[flavourId];
    const label = `Removed ${flavour?.name ?? 'tube'}`;
    setState((prev) => {
      const idx = prev.slots.lastIndexOf(flavourId);
      if (idx === -1) return prev;
      const nextSlots = [...prev.slots];
      nextSlots[idx] = null;
      return {
        ...prev,
        slots: nextSlots,
        history: pushHistory(prev, label),
        lastActionLabel: label,
        freshSlots: [],
      };
    });
  }, []);

  const resize = useCallback((nextSize: BoxSize, trim = false) => {
    const label = `Switched to ${nextSize} tubes`;
    setState((prev) => {
      if (prev.size === nextSize) return prev;
      const currentPacked = prev.slots.filter((s) => s !== null);
      if (currentPacked.length > nextSize && !trim) {
        return prev;
      }
      const nextSlots = Array(nextSize).fill(null) as Array<number | null>;
      const kept = currentPacked.slice(0, nextSize);
      kept.forEach((v, i) => {
        nextSlots[i] = v;
      });
      return {
        ...prev,
        slots: nextSlots,
        size: nextSize,
        history: pushHistory(prev, label),
        lastActionLabel: label,
        freshSlots: [],
      };
    });
  }, []);

  const mix = useCallback(() => {
    const availableIds = PAINT_FLAVOURS.filter((f) => !f.soldOut).map((f) => f.id);
    setState((prev) => {
      const isFull = prev.slots.every((s) => s !== null);
      const nextSlots = [...prev.slots];
      const fresh: number[] = [];
      let label = 'Filled with a mix';

      if (isFull) {
        label = 'Remixed the box';
        const shuffled = [...availableIds].sort(() => Math.random() - 0.5);
        for (let i = 0; i < nextSlots.length; i++) {
          nextSlots[i] = shuffled[i % shuffled.length];
          fresh.push(i);
        }
        if (nextSlots.length > 0 && nextSlots[0] === prev.slots[0]) {
          const alt = availableIds.find((id) => id !== nextSlots[0]);
          if (alt !== undefined) nextSlots[0] = alt;
        }
      } else {
        const shuffled = [...availableIds].sort(() => Math.random() - 0.5);
        let pickIdx = 0;
        for (let i = 0; i < nextSlots.length; i++) {
          if (nextSlots[i] === null) {
            nextSlots[i] = shuffled[pickIdx % shuffled.length];
            pickIdx++;
            fresh.push(i);
          }
        }
      }

      return {
        ...prev,
        slots: nextSlots,
        history: pushHistory(prev, label),
        lastActionLabel: label,
        freshSlots: fresh,
      };
    });
  }, []);

  const empty = useCallback(() => {
    const label = 'Emptied the box';
    setState((prev) => ({
      ...prev,
      slots: Array(prev.size).fill(null),
      history: pushHistory(prev, label),
      lastActionLabel: label,
      freshSlots: [],
    }));
  }, []);

  const loadOrder = useCallback(
    (items: Array<{ flavourId: number; qty: number }>, boxSize: BoxSize) => {
      const expanded: number[] = [];
      for (const item of items) {
        const f = PAINT_FLAVOURS[item.flavourId];
        if (!f || f.soldOut) continue;
        for (let i = 0; i < item.qty && expanded.length < 18; i++) {
          expanded.push(item.flavourId);
        }
      }
      const fitSize = Math.max(boxSize, getSmallestFit(expanded.length)) as BoxSize;
      const nextSlots = Array(fitSize).fill(null) as Array<number | null>;
      const fresh: number[] = [];
      expanded.forEach((id, i) => {
        nextSlots[i] = id;
        fresh.push(i);
      });
      setState((prev) => ({
        ...prev,
        slots: nextSlots,
        size: fitSize,
        history: pushHistory(prev, 'Reordered previous box'),
        lastActionLabel: 'Reordered previous box',
        freshSlots: fresh,
      }));
    },
    []
  );

  const undo = useCallback((): string | null => {
    let reverted: string | null = null;
    setState((prev) => {
      if (prev.history.length === 0) return prev;
      const last = prev.history[prev.history.length - 1];
      reverted = last.label;
      return {
        ...prev,
        slots: last.slots,
        size: last.size,
        history: prev.history.slice(0, -1),
        lastActionLabel: `Undid: ${last.label}`,
        freshSlots: [],
      };
    });
    return reverted;
  }, []);

  const setRecipient = useCallback((recipientId: number) => {
    setState((prev) => ({ ...prev, recipientId }));
  }, []);

  const setDayIndex = useCallback((dayIndex: number) => {
    setState((prev) => ({ ...prev, dayIndex }));
  }, []);

  const setRoute = useCallback((route: 'morning' | 'evening') => {
    setState((prev) => ({ ...prev, route }));
  }, []);

  const clearFresh = useCallback(() => {
    setState((prev) => (prev.freshSlots.length ? { ...prev, freshSlots: [] } : prev));
  }, []);

  const getGrowTarget = useCallback(
    (qty: number): BoxSize | null => {
      const needed = filledCount + qty;
      if (needed > 18) return null;
      const fit = getSmallestFit(needed);
      return fit > state.size ? fit : null;
    },
    [filledCount, state.size]
  );

  const canFit = useCallback(
    (qty: number): boolean => filledCount + qty <= 18,
    [filledCount]
  );

  return {
    state,
    filledCount,
    countsByFlavour,
    subtotalPence,
    deliveryPence,
    sizes: BOX_SIZES,
    add,
    replace,
    remove,
    resize,
    mix,
    empty,
    loadOrder,
    undo,
    setRecipient,
    setDayIndex,
    setRoute,
    clearFresh,
    getGrowTarget,
    canFit,
  };
}
