import { useMemo, useState } from 'react';
import { Check, Copy, Equal, Minus, Plus, Shuffle, Trash2 } from 'lucide-react';
import { PAINT_FLAVOURS, formatGBP, type PaintFlavour } from '../data/paints';
import { PaintTube } from './PaintTube';
import { ImpastoMiniSwatch, ImpastoSwatchCanvas } from './ImpastoSwatchCanvas';
import type { CustomFinish, CustomOpacity, CustomPaintTubeItem } from '../hooks/useCustomPaints';

interface CustomPaintMakerProps {
  onAddCustomTube: (entry: Omit<CustomPaintTubeItem, 'id' | 'qty' | 'createdAt' | 'code'>) => CustomPaintTubeItem;
  onNotify: (title: string, subtitle?: string) => void;
}

interface MixSlot {
  flavourId: number;
  ratio: number;
}

type PigmentFamily = 'all' | 'reds' | 'earths' | 'greens' | 'blues';

const FAMILY_FILTERS: Array<{ id: PigmentFamily; label: string; ids?: number[] }> = [
  { id: 'all', label: 'All (16)' },
  { id: 'reds', label: 'Reds & Corals', ids: [0, 1, 2, 4] },
  { id: 'earths', label: 'Earths & Yellows', ids: [3, 5, 6, 7, 8] },
  { id: 'greens', label: 'Greens', ids: [9, 10, 11] },
  { id: 'blues', label: 'Blues & Deeps', ids: [12, 13, 14, 15] },
];

const FINISH_OPTIONS: CustomFinish[] = ['Matte', 'Satin', 'Gloss', 'Impasto'];
const OPACITY_OPTIONS: CustomOpacity[] = ['Transparent', 'Semi-opaque', 'Opaque'];

const FINISH_HINTS: Record<CustomFinish, string> = {
  Matte: 'Flat velvety surface with fine mineral grain and zero glare.',
  Satin: 'Soft silky sheen gliding gently across the raised brush ridges.',
  Gloss: 'Wet mirror-like specular glints catching every ridge and crest.',
  Impasto: 'Heavy sculpted 3D paint peaks, deep grooves, and curled knife lip.',
};

const OPACITY_HINTS: Record<CustomOpacity, string> = {
  Transparent: 'Translucent glaze — palette scratches and lines show right through.',
  'Semi-opaque': 'Rich center coverage with warm palette peeking through thin tails.',
  Opaque: 'Dense heavy slab hiding all scratches underneath completely.',
};

const PRESET_NAMES = [
  'Harbor Dusk',
  'Velvet Fig',
  'Lantern Mist',
  'Gilded Clay',
  'Atelier Moss',
  'Midnight Rose',
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

function adjustLightness(rgb: [number, number, number], factor: number): string {
  if (factor >= 1) {
    return rgbToHex(
      rgb[0] + (255 - rgb[0]) * (factor - 1),
      rgb[1] + (255 - rgb[1]) * (factor - 1),
      rgb[2] + (255 - rgb[2]) * (factor - 1)
    );
  }
  return rgbToHex(rgb[0] * factor, rgb[1] * factor, rgb[2] * factor);
}

function normalizePercentages(weights: number[]): number[] {
  const raw = weights.map((w) => w * 100);
  const floors = raw.map((v) => Math.floor(v));
  let remainder = 100 - floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((v, i) => ({ i, frac: v - floors[i] }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < order.length && remainder > 0; k++, remainder--) {
    floors[order[k].i] += 1;
  }
  return floors;
}

/**
 * Painterly subtractive-weighted colour blend so blue + yellow leans organically greenish
 * rather than flat muddy grey.
 */
function blendPigments(slots: MixSlot[]): {
  hex: string;
  rgb: [number, number, number];
  darkHex: string;
  accentHex: string;
  weights: number[];
  percentages: number[];
} {
  const total = slots.reduce((s, slot) => s + Math.max(1, slot.ratio), 0) || 1;
  const weights = slots.map((s) => Math.max(1, s.ratio) / total);

  let linR = 0;
  let linG = 0;
  let linB = 0;
  let subR = 1;
  let subG = 1;
  let subB = 1;

  slots.forEach((slot, idx) => {
    const f = PAINT_FLAVOURS[slot.flavourId] ?? PAINT_FLAVOURS[0];
    const [r, g, b] = hexToRgb(f.tubeBodyHex);
    const w = weights[idx];
    const nr = Math.max(0.01, r / 255);
    const ng = Math.max(0.01, g / 255);
    const nb = Math.max(0.01, b / 255);
    linR += nr * w;
    linG += ng * w;
    linB += nb * w;
    subR *= Math.pow(nr, w);
    subG *= Math.pow(ng, w);
    subB *= Math.pow(nb, w);
  });

  const r = Math.round((linR * 0.55 + subR * 0.45) * 255);
  const g = Math.round((linG * 0.55 + subG * 0.45) * 255);
  const b = Math.round((linB * 0.55 + subB * 0.45) * 255);
  const rgb: [number, number, number] = [r, g, b];

  const percentages = normalizePercentages(weights);

  return {
    hex: rgbToHex(r, g, b),
    rgb,
    darkHex: adjustLightness(rgb, 0.52),
    accentHex: adjustLightness(rgb, 1.44),
    weights,
    percentages,
  };
}

export function CustomPaintMaker({ onAddCustomTube, onNotify }: CustomPaintMakerProps) {
  const [slots, setSlots] = useState<MixSlot[]>([
    { flavourId: 12, ratio: 58 }, // Indigo Ink
    { flavourId: 0, ratio: 42 },  // Cadmium Rose
  ]);
  const [activeSlotIdx, setActiveSlotIdx] = useState(0);
  const [familyFilter, setFamilyFilter] = useState<PigmentFamily>('all');
  const [finish, setFinish] = useState<CustomFinish>('Satin');
  const [opacity, setOpacity] = useState<CustomOpacity>('Semi-opaque');
  const [shadeName, setShadeName] = useState('Midnight Rose');
  const [copied, setCopied] = useState(false);

  const safeActiveIdx = Math.min(activeSlotIdx, slots.length - 1);
  const mixed = useMemo(() => blendPigments(slots), [slots]);
  const swatchLayers = useMemo(
    () =>
      slots.map((s, idx) => ({
        hex: (PAINT_FLAVOURS[s.flavourId] ?? PAINT_FLAVOURS[0]).tubeBodyHex,
        weight: mixed.weights[idx] ?? 0.5,
      })),
    [slots, mixed.weights]
  );

  const visiblePigments = useMemo(() => {
    const activeFamily = FAMILY_FILTERS.find((f) => f.id === familyFilter);
    if (!activeFamily?.ids) return PAINT_FLAVOURS;
    const set = new Set(activeFamily.ids);
    return PAINT_FLAVOURS.filter((f) => set.has(f.id));
  }, [familyFilter]);

  const previewFlavour: PaintFlavour = useMemo(() => {
    const words = (shadeName.trim() || 'Custom Shade').split(/\s+/);
    const line1 = words[0] ?? 'Custom';
    const line2 = words.slice(1).join(' ') || 'Mix';
    return {
      id: 999,
      name: shadeName.trim() || 'Custom Shade',
      lines: [line1, line2],
      pricePence: 445,
      coat: `${finish} custom blend`,
      finish,
      stageColour: '#ebe2ce',
      tubeBodyHex: mixed.hex,
      tubeAccentHex: mixed.accentHex,
      tubeDarkHex: mixed.darkHex,
      paintGrad: [mixed.accentHex, mixed.hex, mixed.darkHex],
      pigmentCode: 'MIX-LAB',
      lightfastness: 'ASTM I',
      opacity,
      burstCentreU: 660,
      burstUrl: '',
      splatterFilter: 'none',
      splatterRotateDeg: 0,
      burstAlt: `${shadeName} custom mixed paint`,
      description: 'Bespoke studio pigment formula.',
      ingredients: slots.map((s) => PAINT_FLAVOURS[s.flavourId]?.name).join(' + '),
      contains: 'hand-blended acrylic polymers',
      mayContain: 'made to order',
      sizeLabel: '60 ml',
      leanDeg: 0,
    };
  }, [shadeName, finish, opacity, mixed, slots]);

  const updateSlot = (idx: number, patch: Partial<MixSlot>) => {
    setSlots((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const assignPigmentToActiveSlot = (flavourId: number) => {
    updateSlot(safeActiveIdx, { flavourId });
  };

  const addThirdPigment = () => {
    if (slots.length >= 3) return;
    const used = new Set(slots.map((s) => s.flavourId));
    const available = PAINT_FLAVOURS.find((f) => !used.has(f.id) && !f.soldOut) ?? PAINT_FLAVOURS[6];
    setSlots((prev) => [...prev, { flavourId: available.id, ratio: 30 }]);
    setActiveSlotIdx(2);
  };

  const removeSlot = (idx: number) => {
    if (slots.length <= 2) return;
    setSlots((prev) => prev.filter((_, i) => i !== idx));
    setActiveSlotIdx((curr) => (curr >= idx && curr > 0 ? curr - 1 : curr));
  };

  const balanceEqualParts = () => {
    setSlots((prev) => prev.map((s) => ({ ...s, ratio: 50 })));
  };

  const randomizeMix = () => {
    const pool = PAINT_FLAVOURS.filter((f) => !f.soldOut);
    const pick = () => pool[Math.floor(Math.random() * pool.length)].id;
    const a = pick();
    let b = pick();
    while (b === a) b = pick();
    const useThree = Math.random() > 0.45;
    const next: MixSlot[] = [
      { flavourId: a, ratio: 35 + Math.floor(Math.random() * 50) },
      { flavourId: b, ratio: 25 + Math.floor(Math.random() * 50) },
    ];
    if (useThree) {
      let c = pick();
      while (c === a || c === b) c = pick();
      next.push({ flavourId: c, ratio: 15 + Math.floor(Math.random() * 40) });
    }
    setSlots(next);
    setActiveSlotIdx(0);
    setShadeName(PRESET_NAMES[Math.floor(Math.random() * PRESET_NAMES.length)]);
    setFinish(FINISH_OPTIONS[Math.floor(Math.random() * FINISH_OPTIONS.length)]);
  };

  const handleCopyHex = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(mixed.hex.toUpperCase()).catch(() => {});
    }
    setCopied(true);
    onNotify(`Copied ${mixed.hex.toUpperCase()}`, shadeName || 'Custom shade');
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleAddToBox = () => {
    const cleanName = shadeName.trim() || 'Custom Studio Mix';
    const created = onAddCustomTube({
      customName: cleanName,
      hex: mixed.hex,
      rgb: mixed.rgb,
      darkHex: mixed.darkHex,
      accentHex: mixed.accentHex,
      finish,
      opacity,
      pricePence: 445,
      recipe: slots.map((s, idx) => {
        const f = PAINT_FLAVOURS[s.flavourId] ?? PAINT_FLAVOURS[0];
        return {
          flavourId: f.id,
          name: f.name,
          pigmentCode: f.pigmentCode,
          ratio: mixed.percentages[idx] ?? 50,
        };
      }),
    });
    onNotify(`Added ${created.customName}`, `${created.code} · ${finish} · Packed in My box`);
  };

  const activeTargetFlavour = PAINT_FLAVOURS[slots[safeActiveIdx]?.flavourId ?? 0] ?? PAINT_FLAVOURS[0];

  return (
    <section
      id="custom-paint-maker"
      aria-label="Custom Paint Maker"
      className="relative z-10 w-full bg-[#f4ede0] text-[#231f1a] border-t border-[#231f1a]/12 py-16 sm:py-24 px-5 sm:px-10 lg:px-16"
    >
      <div className="max-w-[1260px] mx-auto">
        {/* Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="font-mono-code text-[11px] font-bold uppercase tracking-[0.16em] text-[#231f1a]/62">
              Studio Lab
            </p>
            <h2 className="font-estrella text-4xl sm:text-6xl leading-[0.95] mt-2 text-[#231f1a]">
              Custom Paint Maker
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#231f1a]/75 max-w-xl leading-relaxed">
              Select a pigment slot, pick colours straight from the A!der studio tray, dial your blend ratio, choose surface finish and opacity, and pack your custom 60 ml tube.
            </p>
          </div>

          <button
            type="button"
            onClick={randomizeMix}
            className="self-start md:self-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#231f1a]/28 text-xs font-bold hover:border-[#231f1a] transition-colors"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Random studio mix</span>
          </button>
        </div>

        {/* Two-Column Workbench */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-11 items-start">
          {/* LEFT (Sticky on desktop): Live Impasto Smear + Crushed Tube Preview */}
          <div className="lg:col-span-5 lg:sticky lg:top-6 flex flex-col gap-5">
            <div className="rounded-3xl bg-[#ebe2ce] border border-[#231f1a]/12 p-5 sm:p-6 overflow-hidden">
              {/* Live Scratched Palette Impasto Smear + Crushed Tube Preview */}
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="w-full sm:flex-1">
                  <ImpastoSwatchCanvas
                    rgb={mixed.rgb}
                    layers={swatchLayers}
                    finish={finish}
                    opacity={opacity}
                    className="w-full aspect-[44/30] rounded-2xl"
                  />
                </div>
                <div className="w-24 sm:w-[90px] shrink-0 drop-shadow-[0_16px_20px_rgba(35,31,26,0.32)]">
                  <PaintTube flavour={previewFlavour} className="w-full h-auto" />
                </div>
              </div>

              {/* Live Formula Readout */}
              <div className="mt-5 flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <div className="font-estrella text-2xl sm:text-3xl leading-tight text-[#231f1a] truncate">
                    {shadeName.trim() || 'Custom Shade'}
                  </div>
                  <div className="mt-1 font-mono-code text-[11px] uppercase tracking-[0.06em] text-[#231f1a]/68">
                    {finish} · {opacity} · 60 ml
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyHex}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#231f1a]/25 bg-[#f7f1e3] text-[11px] font-mono-code font-bold hover:border-[#231f1a]"
                >
                  <span>{mixed.hex.toUpperCase()}</span>
                  {copied ? (
                    <Check className="w-3 h-3 text-[#2d8a4e]" />
                  ) : (
                    <Copy className="w-3 h-3 opacity-65" />
                  )}
                </button>
              </div>

              <div className="mt-3 pt-3 border-t border-[#231f1a]/12 flex flex-wrap gap-x-4 gap-y-1 font-mono-code text-[10.5px] text-[#231f1a]/70 tabular-nums">
                <span>
                  RGB({mixed.rgb[0]}, {mixed.rgb[1]}, {mixed.rgb[2]})
                </span>
                <span>
                  {slots
                    .map((s, i) => `${PAINT_FLAVOURS[s.flavourId]?.pigmentCode} ${mixed.percentages[i]}%`)
                    .join(' + ')}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddToBox}
              className="w-full h-14 rounded-full bg-[#231f1a] text-[#f7f1e3] font-bold text-sm flex items-center justify-center gap-3 hover:bg-[#c8204c] transition-colors shadow-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Add custom tube to box</span>
              <span className="opacity-35">|</span>
              <span className="font-mono-code tabular-nums">{formatGBP(445)}</span>
            </button>
          </div>

          {/* RIGHT: Interactive Slot Cards, Visual Studio Pigment Picker Tray, Finish & Opacity */}
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Shade Name */}
            <div>
              <label
                htmlFor="custom-shade-name"
                className="block font-mono-code text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#231f1a]/65 mb-2"
              >
                Name your tube
              </label>
              <input
                id="custom-shade-name"
                type="text"
                maxLength={28}
                value={shadeName}
                onChange={(e) => setShadeName(e.target.value)}
                placeholder="e.g. Harbor Dusk"
                className="w-full h-12 px-4 rounded-xl border border-[#231f1a]/22 bg-[#fbf6ec] text-[#231f1a] font-estrella text-xl focus:outline-none focus:border-[#c8204c]"
              />
            </div>

            {/* 2. Interactive Mix Slots (Click any slot to assign pigment below) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-code text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#231f1a]/65">
                  1 · Blend slots ({slots.length} / 3) — click a slot to swap colour
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={balanceEqualParts}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#231f1a]/75 hover:text-[#231f1a]"
                  >
                    <Equal className="w-3.5 h-3.5" />
                    <span>Equal parts</span>
                  </button>
                  {slots.length < 3 && (
                    <button
                      type="button"
                      onClick={addThirdPigment}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#c8204c] hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add 3rd pigment</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {slots.map((slot, idx) => {
                  const chosen = PAINT_FLAVOURS[slot.flavourId] ?? PAINT_FLAVOURS[0];
                  const isActiveSlot = idx === safeActiveIdx;
                  return (
                    <div
                      key={idx}
                      onClick={() => setActiveSlotIdx(idx)}
                      className={`rounded-2xl p-3.5 transition-all cursor-pointer ${
                        isActiveSlot
                          ? 'bg-[#fffaf0] border-2 border-[#231f1a] shadow-sm'
                          : 'bg-[#fbf6ec] border border-[#231f1a]/14 hover:border-[#231f1a]/38'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <ImpastoMiniSwatch hex={chosen.tubeBodyHex} className="w-11 h-8" />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-code text-[10px] font-bold uppercase tracking-[0.1em] px-2 py-0.5 rounded-full bg-[#231f1a]/8 text-[#231f1a]/75">
                              Slot {idx + 1}
                            </span>
                            {isActiveSlot && (
                              <span className="font-mono-code text-[10px] font-bold uppercase tracking-[0.08em] px-2 py-0.5 rounded-full bg-[#c8204c] text-[#f7f1e3]">
                                Picking
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex items-baseline gap-2 truncate">
                            <span className="text-sm font-bold text-[#231f1a] truncate">
                              {chosen.name}
                            </span>
                            <span className="font-mono-code text-[11px] text-[#231f1a]/58 shrink-0">
                              {chosen.pigmentCode}
                            </span>
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-1.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => updateSlot(idx, { ratio: Math.max(10, slot.ratio - 5) })}
                            aria-label={`Decrease ${chosen.name} ratio`}
                            className="w-7 h-7 rounded-full border border-[#231f1a]/20 bg-[#f7f1e3] inline-flex items-center justify-center hover:border-[#231f1a]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-mono-code text-xs font-bold tabular-nums w-10 text-center">
                            {mixed.percentages[idx]}%
                          </span>
                          <button
                            type="button"
                            onClick={() => updateSlot(idx, { ratio: Math.min(100, slot.ratio + 5) })}
                            aria-label={`Increase ${chosen.name} ratio`}
                            className="w-7 h-7 rounded-full border border-[#231f1a]/20 bg-[#f7f1e3] inline-flex items-center justify-center hover:border-[#231f1a]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          {slots.length > 2 && (
                            <button
                              type="button"
                              onClick={() => removeSlot(idx)}
                              aria-label={`Remove slot ${idx + 1}`}
                              className="p-1.5 rounded-lg text-[#231f1a]/50 hover:text-[#c8204c] ml-0.5"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mt-2.5" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          value={slot.ratio}
                          onChange={(e) => {
                            setActiveSlotIdx(idx);
                            updateSlot(idx, { ratio: Number(e.target.value) });
                          }}
                          aria-label={`Ratio for ${chosen.name}`}
                          className="w-full accent-[#c8204c]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Proportional Pigment Ratio Bar */}
              <div className="w-full h-3 rounded-full overflow-hidden flex border border-[#231f1a]/15 bg-[#e6dcc8]">
                {slots.map((slot, idx) => {
                  const chosen = PAINT_FLAVOURS[slot.flavourId] ?? PAINT_FLAVOURS[0];
                  return (
                    <div
                      key={`bar-${idx}`}
                      title={`${chosen.name}: ${mixed.percentages[idx]}%`}
                      style={{
                        width: `${mixed.percentages[idx]}%`,
                        backgroundColor: chosen.tubeBodyHex,
                      }}
                      className="h-full transition-all duration-150"
                    />
                  );
                })}
              </div>
            </div>

            {/* 3. Visual Studio Pigment Tray */}
            <div className="rounded-2xl border border-[#231f1a]/14 bg-[#fbf6ec] p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-3 h-3 rounded-full border border-black/25 shrink-0"
                    style={{ backgroundColor: activeTargetFlavour.tubeBodyHex }}
                  />
                  <span className="font-mono-code text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#231f1a]/75">
                    2 · Pick pigment for Slot {safeActiveIdx + 1} ({activeTargetFlavour.name})
                  </span>
                </div>
              </div>

              {/* Family Filter Pills */}
              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter pigments by colour family">
                {FAMILY_FILTERS.map((fam) => {
                  const active = fam.id === familyFilter;
                  return (
                    <button
                      key={fam.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFamilyFilter(fam.id)}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                        active
                          ? 'bg-[#231f1a] text-[#f7f1e3] border-[#231f1a]'
                          : 'bg-[#f7f1e3] text-[#231f1a]/75 border-[#231f1a]/18 hover:border-[#231f1a]'
                      }`}
                    >
                      {fam.label}
                    </button>
                  );
                })}
              </div>

              {/* Visual Swatch Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {visiblePigments.map((f) => {
                  const isAssignedHere = slots[safeActiveIdx]?.flavourId === f.id;
                  const otherSlotIndex = slots.findIndex(
                    (s, i) => i !== safeActiveIdx && s.flavourId === f.id
                  );
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => assignPigmentToActiveSlot(f.id)}
                      aria-pressed={isAssignedHere}
                      className={`group relative text-left rounded-xl p-2.5 transition-all flex flex-col gap-1.5 ${
                        isAssignedHere
                          ? 'bg-[#fffaf0] border-2 border-[#231f1a] shadow-sm'
                          : 'bg-[#f7f1e3]/75 border border-[#231f1a]/14 hover:bg-[#fffaf0] hover:border-[#231f1a]/45'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <ImpastoMiniSwatch hex={f.tubeBodyHex} className="w-10 h-7" />
                        {isAssignedHere ? (
                          <span className="font-mono-code text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-[#231f1a] text-[#f7f1e3]">
                            S{safeActiveIdx + 1}
                          </span>
                        ) : otherSlotIndex >= 0 ? (
                          <span className="font-mono-code text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-[#231f1a]/12 text-[#231f1a]/70">
                            S{otherSlotIndex + 1}
                          </span>
                        ) : null}
                      </div>

                      <div className="min-w-0">
                        <div className="text-[11.5px] font-bold leading-tight text-[#231f1a] truncate">
                          {f.name}
                        </div>
                        <div className="font-mono-code text-[9.5px] text-[#231f1a]/58">
                          {f.pigmentCode}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Surface Finish & Opacity Selectors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <div className="font-mono-code text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#231f1a]/65 mb-2">
                  3 · Surface finish
                </div>
                <div className="flex flex-wrap gap-2">
                  {FINISH_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setFinish(opt)}
                      className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-colors ${
                        finish === opt
                          ? 'bg-[#231f1a] text-[#f7f1e3] border-[#231f1a]'
                          : 'bg-transparent text-[#231f1a] border-[#231f1a]/22 hover:border-[#231f1a]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11.5px] text-[#231f1a]/65 leading-snug">
                  {FINISH_HINTS[finish]}
                </p>
              </div>

              <div>
                <div className="font-mono-code text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#231f1a]/65 mb-2">
                  4 · Opacity
                </div>
                <div className="flex flex-wrap gap-2">
                  {OPACITY_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setOpacity(opt)}
                      className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-colors ${
                        opacity === opt
                          ? 'bg-[#231f1a] text-[#f7f1e3] border-[#231f1a]'
                          : 'bg-transparent text-[#231f1a] border-[#231f1a]/22 hover:border-[#231f1a]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11.5px] text-[#231f1a]/65 leading-snug">
                  {OPACITY_HINTS[opacity]}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
