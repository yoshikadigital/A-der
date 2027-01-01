import { useCallback, useEffect, useState } from 'react';

export type CustomFinish = 'Matte' | 'Satin' | 'Gloss' | 'Impasto';
export type CustomOpacity = 'Transparent' | 'Semi-opaque' | 'Opaque';

export interface CustomMixRecipeItem {
  flavourId: number;
  name: string;
  pigmentCode: string;
  ratio: number;
}

export interface CustomPaintTubeItem {
  id: string;
  customName: string;
  hex: string;
  rgb: [number, number, number];
  darkHex: string;
  accentHex: string;
  finish: CustomFinish;
  opacity: CustomOpacity;
  code: string;
  pricePence: number;
  recipe: CustomMixRecipeItem[];
  qty: number;
  createdAt: number;
}

const STORAGE_KEY = 'alder_custom_paint_tubes_v1';

export function useCustomPaints() {
  const [items, setItems] = useState<CustomPaintTubeItem[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors in restricted browsing sessions
    }
  }, [items]);

  const addCustomTube = useCallback(
    (entry: Omit<CustomPaintTubeItem, 'id' | 'qty' | 'createdAt' | 'code'>) => {
      const nextIndex = items.length + 1;
      const code = `MIX-${String(nextIndex).padStart(2, '0')}`;
      const newItem: CustomPaintTubeItem = {
        ...entry,
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        code,
        qty: 1,
        createdAt: Date.now(),
      };
      setItems((prev) => [...prev, newItem]);
      return newItem;
    },
    [items.length]
  );

  const removeCustomTube = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const updateCustomQty = useCallback((id: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: Math.max(0, Math.min(18, item.qty + delta)) } : item))
        .filter((item) => item.qty > 0)
    );
  }, []);

  const clearCustomTubes = useCallback(() => {
    setItems([]);
  }, []);

  const totalCount = items.reduce((sum, item) => sum + item.qty, 0);
  const subtotalPence = items.reduce((sum, item) => sum + item.pricePence * item.qty, 0);

  return {
    items,
    totalCount,
    subtotalPence,
    addCustomTube,
    removeCustomTube,
    updateCustomQty,
    clearCustomTubes,
  };
}
