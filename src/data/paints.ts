export interface PaintFlavour {
  id: number;
  name: string;
  lines: [string, string];
  pricePence: number;
  coat: string;
  finish: string;
  stageColour: string;
  /** Shoulder pigment band colour on the vintage crushed aluminum tube */
  tubeBodyHex: string;
  /** Secondary highlight stroke for the expressive painted hero typography */
  tubeAccentHex: string;
  /** Deep shade for title shadow & vintage label rules */
  tubeDarkHex: string;
  /** Expressive painted font gradient triad (inspired by reference brush-stroke art) */
  paintGrad: [string, string, string];
  pigmentCode: string;
  lightfastness: string;
  opacity: string;
  burstCentreU: number;
  burstUrl: string;
  /** Unique organic variation applied when keying & rendering the splatter on canvas */
  splatterFilter: string;
  splatterRotateDeg: number;
  splatterFlipX?: boolean;
  splatterFlipY?: boolean;
  burstAlt: string;
  /** Rich colour description shown clearly in the bottom info section */
  description: string;
  ingredients: string;
  contains: string;
  mayContain: string;
  sizeLabel: string;
  soldOut?: boolean;
  alternativeId?: number;
  leanDeg: number;
}

const SPLATTER_CRIMSON = '/src/assets/images/splatter_crimson_rose_1798609958844.jpg';
const SPLATTER_SIENNA = '/src/assets/images/splatter_sienna_earth_1798609958920.jpg';
const SPLATTER_OCHRE = '/src/assets/images/splatter_ochre_gold_1798609959670.jpg';
const SPLATTER_VIRIDIAN = '/src/assets/images/splatter_viridian_emerald_1798609959334.jpg';
const SPLATTER_VIOLET = '/src/assets/images/splatter_violet_plum_1798609960233.jpg';
const SPLATTER_SLATE = '/src/assets/images/splatter_ivory_slate_1798609959225.jpg';
/** User's exact attached indigo splatter reference */
const SPLATTER_INDIGO_REF = '/assets/aistudio/image_7c818681.png';

export const PAINT_FLAVOURS: PaintFlavour[] = [
  {
    id: 0,
    name: 'Cadmium Rose',
    lines: ['Cadmium', 'Rose'],
    pricePence: 295,
    coat: 'Satin heavy-body acrylic',
    finish: 'Semi-gloss',
    stageColour: '#f7d5de',
    tubeBodyHex: '#c8204c',
    tubeAccentHex: '#ff5270',
    tubeDarkHex: '#631232',
    paintGrad: ['#e61e43', '#b81d72', '#522266'],
    pigmentCode: 'PR122',
    lightfastness: 'ASTM I',
    opacity: 'Semi-transparent',
    burstCentreU: 660,
    burstUrl: SPLATTER_CRIMSON,
    splatterFilter: 'none',
    splatterRotateDeg: 0,
    burstAlt: 'Explosive wet crimson and rose-magenta acrylic paint splatter with glossy pooled centre and flying droplets.',
    description:
      'Velvety quinacridone rose-crimson with ruby pooling edges and warm coral highlights. Built for botanical glazes, bright portrait blooms, and expressive palette strokes.',
    ingredients:
      'Quinacridone magenta (PR122), naphthol crimson (PR112), pure acrylic polymer emulsion, wetting agent, natural calcium carbonate.',
    contains: 'acrylic dispersion, trace ammonia stabiliser',
    mayContain: 'cadmium-free studio formulation · clean brush with soap & warm water',
    sizeLabel: '60 ml',
    leanDeg: -5,
  },
  {
    id: 1,
    name: 'Vermilion Scarlet',
    lines: ['Vermilion', 'Scarlet'],
    pricePence: 315,
    coat: 'Opaque studio impasto',
    finish: 'Satin',
    stageColour: '#f6d4ca',
    tubeBodyHex: '#d93822',
    tubeAccentHex: '#ff7048',
    tubeDarkHex: '#6f180e',
    paintGrad: ['#ff4b2b', '#cc1f28', '#7a1026'],
    pigmentCode: 'PR108',
    lightfastness: 'ASTM I',
    opacity: 'Opaque',
    burstCentreU: 660,
    burstUrl: SPLATTER_CRIMSON,
    splatterFilter: 'hue-rotate(19deg) saturate(1.25) brightness(1.06)',
    splatterRotateDeg: 112,
    splatterFlipX: true,
    burstAlt: 'Fiery vermilion scarlet paint splatter with bold radiating flicks and thick wet sheen.',
    description:
      'Hot, orange-leaning signal scarlet with unmistakable mid-century poster punch. Covers dark grounds cleanly in a single knife pass with fiery undertones.',
    ingredients:
      'Pyrrole scarlet (PR255), arylamide orange (PO73), archival acrylic resin binder, distilled water, mineral rheology modifier.',
    contains: 'pyrrole pigment, acrylic polymer binder',
    mayContain: 'heavy-metal-free modern vermilion substitute',
    sizeLabel: '60 ml',
    leanDeg: 4,
  },
  {
    id: 2,
    name: 'Coral Blush',
    lines: ['Coral', 'Blush'],
    pricePence: 285,
    coat: 'Soft satin glaze',
    finish: 'Satin-matte',
    stageColour: '#fae0d6',
    tubeBodyHex: '#e36e61',
    tubeAccentHex: '#ffab94',
    tubeDarkHex: '#8d302b',
    paintGrad: ['#ff886b', '#d94854', '#94294a'],
    pigmentCode: 'PR209',
    lightfastness: 'ASTM I',
    opacity: 'Semi-opaque',
    burstCentreU: 660,
    burstUrl: SPLATTER_CRIMSON,
    splatterFilter: 'hue-rotate(24deg) saturate(0.82) brightness(1.22)',
    splatterRotateDeg: -68,
    burstAlt: 'Warm sunlit coral blush paint splatter with soft feathered washes and scattered pink-peach droplets.',
    description:
      'Sun-washed terracotta pink softened with warm unbleached titanium. Ideal for dawn skies, petal edges, and luminous flesh mid-tones.',
    ingredients:
      'Quinacridone red-yellow (PR209), titanium dioxide (PW6), warm yellow oxide (PY42), pure acrylic emulsion.',
    contains: 'quinacridone pigment, titanium white',
    mayContain: 'low odour · safe for indoor studio tables',
    sizeLabel: '60 ml',
    leanDeg: -3,
  },
  {
    id: 3,
    name: 'Burnt Sienna',
    lines: ['Burnt', 'Sienna'],
    pricePence: 295,
    coat: 'Rich earth impasto',
    finish: 'Matte-satin',
    stageColour: '#edd8c8',
    tubeBodyHex: '#a64724',
    tubeAccentHex: '#de7c4e',
    tubeDarkHex: '#521f0c',
    paintGrad: ['#cc5a29', '#8f3116', '#4a1b10'],
    pigmentCode: 'PBr7',
    lightfastness: 'ASTM I',
    opacity: 'Semi-transparent',
    burstCentreU: 660,
    burstUrl: SPLATTER_SIENNA,
    splatterFilter: 'none',
    splatterRotateDeg: 0,
    burstAlt: 'Granulated burnt sienna terracotta paint splatter with warm rust blooms and flying earth droplets.',
    description:
      'Calcined Tuscan iron oxide milled for toasted terracotta warmth and lively granulation. Mixes instantly with cobalt or ultramarine for crisp velvety greys.',
    ingredients:
      'Calcined natural iron oxide (PBr7), acrylic polymer emulsion, archival buffer, mineral thickener.',
    contains: 'natural iron oxide, acrylic binder',
    mayContain: 'conforms to ASTM D-4236 studio safety standard',
    sizeLabel: '60 ml',
    leanDeg: 5,
  },
  {
    id: 4,
    name: 'Terracotta Red',
    lines: ['Terracotta', 'Red'],
    pricePence: 295,
    coat: 'Velvet earth body',
    finish: 'Matte',
    stageColour: '#f0d4c8',
    tubeBodyHex: '#bc4932',
    tubeAccentHex: '#e67d63',
    tubeDarkHex: '#5c1f14',
    paintGrad: ['#de5f3e', '#9e2f26', '#5e1a1b'],
    pigmentCode: 'PR101',
    lightfastness: 'ASTM I',
    opacity: 'Opaque',
    burstCentreU: 660,
    burstUrl: SPLATTER_SIENNA,
    splatterFilter: 'hue-rotate(-14deg) saturate(1.18) brightness(1.04)',
    splatterRotateDeg: 146,
    splatterFlipX: true,
    burstAlt: 'Rich brick terracotta red paint splatter with chalky mineral granulation and radial drips.',
    description:
      'Kiln-baked clay red inspired by weathered rooftops and red-earth fresco walls. Dries dead-flat and velvety with effortless opacity over pencil sketches.',
    ingredients:
      'Synthetic red iron oxide (PR101), natural clay extender, pure matte acrylic dispersion, archival preservative.',
    contains: 'iron oxide pigment, matte acrylic binder',
    mayContain: 'excellent covering power for underpaintings',
    sizeLabel: '60 ml',
    leanDeg: -6,
  },
  {
    id: 5,
    name: 'Raw Umber',
    lines: ['Raw', 'Umber'],
    pricePence: 275,
    coat: 'Granulating earth wash',
    finish: 'Matte',
    stageColour: '#e2d7cb',
    tubeBodyHex: '#6a4b32',
    tubeAccentHex: '#a37c59',
    tubeDarkHex: '#332215',
    paintGrad: ['#8f6944', '#573a25', '#291c14'],
    pigmentCode: 'PBr7',
    lightfastness: 'ASTM I',
    opacity: 'Semi-transparent',
    burstCentreU: 660,
    burstUrl: SPLATTER_SIENNA,
    splatterFilter: 'hue-rotate(16deg) saturate(0.55) brightness(0.76) contrast(1.15)',
    splatterRotateDeg: -95,
    splatterFlipY: true,
    burstAlt: 'Deep espresso raw umber paint splatter with cool woody pooling and fine dark mist.',
    description:
      'Cool smoky walnut-brown grounded with classic Cypriot umber earth. Anchors tonal drawings, quiet shadow glazes, and driftwood textures without turning black.',
    ingredients:
      'Natural raw umber (PBr7), iron manganese oxide, acrylic resin binder, wetting agent.',
    contains: 'natural earth pigment, trace manganese oxide',
    mayContain: 'fast-drying studio foundation tone',
    sizeLabel: '60 ml',
    leanDeg: 3,
  },
  {
    id: 6,
    name: 'Honey Ochre',
    lines: ['Honey', 'Ochre'],
    pricePence: 295,
    coat: 'Luminous satin finish',
    finish: 'Satin',
    stageColour: '#f7e5be',
    tubeBodyHex: '#cf8e1e',
    tubeAccentHex: '#ffd159',
    tubeDarkHex: '#6b4208',
    paintGrad: ['#f5b82e', '#c97810', '#6e3809'],
    pigmentCode: 'PY43',
    lightfastness: 'ASTM I',
    opacity: 'Semi-opaque',
    burstCentreU: 660,
    burstUrl: SPLATTER_OCHRE,
    splatterFilter: 'none',
    splatterRotateDeg: 0,
    burstAlt: 'Golden honey ochre paint splatter with shimmering amber ridges and sunlit yellow pools.',
    description:
      'Warm wildflower amber and sunlit clay yellow milled with creamy satin drag. Illuminates dry grasses, sandstone walls, and antique linen highlights.',
    ingredients:
      'Natural hydrated iron oxide (PY43), warm diarylide tint (PY74), titanium dioxide (PW6), pure acrylic emulsion.',
    contains: 'natural ochre oxide, acrylic binder',
    mayContain: 'ASTM I excellent archival lightfastness',
    sizeLabel: '60 ml',
    leanDeg: -4,
  },
  {
    id: 7,
    name: 'Chrome Yellow',
    lines: ['Chrome', 'Yellow'],
    pricePence: 310,
    coat: 'High-chroma copperplate',
    finish: 'Gloss-satin',
    stageColour: '#faf0bd',
    tubeBodyHex: '#e3b00b',
    tubeAccentHex: '#ffe347',
    tubeDarkHex: '#7d5b04',
    paintGrad: ['#ffd91a', '#e39609', '#994708'],
    pigmentCode: 'PY34',
    lightfastness: 'ASTM I',
    opacity: 'Opaque',
    burstCentreU: 660,
    burstUrl: SPLATTER_OCHRE,
    splatterFilter: 'hue-rotate(11deg) saturate(1.22) brightness(1.14)',
    splatterRotateDeg: 84,
    splatterFlipX: true,
    burstAlt: 'Electric vintage chrome yellow paint splatter with vivid marigold drips and bright gold droplets.',
    description:
      'Our nod to classic London copperplate inks: dazzling marigold-lemon yellow with dense buttery peaks and crisp sunlit saturation.',
    ingredients:
      'Benzimidazolone yellow (PY154), bismuth vanadate (PY184), heavy-body acrylic binder, archival buffer.',
    contains: 'lead-free chrome yellow alternative pigment',
    mayContain: 'non-toxic studio grade · bright tinting power',
    sizeLabel: '60 ml',
    leanDeg: 6,
  },
  {
    id: 8,
    name: 'Naples Buff',
    lines: ['Naples', 'Buff'],
    pricePence: 285,
    coat: 'Creamy opaque body',
    finish: 'Matte-satin',
    stageColour: '#f5ead6',
    tubeBodyHex: '#d4b37f',
    tubeAccentHex: '#f5dfb8',
    tubeDarkHex: '#735833',
    paintGrad: ['#e6c78c', '#ba8f52', '#6e4f28'],
    pigmentCode: 'PY53',
    lightfastness: 'ASTM I',
    opacity: 'Opaque',
    burstCentreU: 660,
    burstUrl: SPLATTER_OCHRE,
    splatterFilter: 'hue-rotate(6deg) saturate(0.45) brightness(1.24)',
    splatterRotateDeg: -135,
    burstAlt: 'Soft pale parchment Naples buff paint splatter with delicate ochre edge pooling.',
    description:
      'Sun-bleached parchment cream with subtle apricot-gold warmth. Replaces harsh stark white for natural sunlit plaster, seafoam, and warm paper grounds.',
    ingredients:
      'Unbleached titanium (PW6), nickel titanium yellow (PY53), raw sienna trace (PBr7), acrylic emulsion.',
    contains: 'mineral buff pigment, titanium dioxide',
    mayContain: 'gentle tinting strength for effortless blending',
    sizeLabel: '60 ml',
    leanDeg: -2,
  },
  {
    id: 9,
    name: 'Viridian Teal',
    lines: ['Viridian', 'Teal'],
    pricePence: 315,
    coat: 'Granulating jewel glaze',
    finish: 'Semi-gloss',
    stageColour: '#cde5e0',
    tubeBodyHex: '#0d7066',
    tubeAccentHex: '#35b5a8',
    tubeDarkHex: '#063330',
    paintGrad: ['#12a89d', '#096b68', '#063340'],
    pigmentCode: 'PG18',
    lightfastness: 'ASTM I',
    opacity: 'Transparent',
    burstCentreU: 660,
    burstUrl: SPLATTER_VIRIDIAN,
    splatterFilter: 'none',
    splatterRotateDeg: 0,
    burstAlt: 'Jewel-like viridian teal and deep emerald green paint splatter with mineral granulation and long splayed drips.',
    description:
      'Glacial blue-green with cool glass clarity and rich mineral settling. Shifts seamlessly from translucent sea-spray teal to pine-forest shadow.',
    ingredients:
      'Hydrated chromium oxide (PG18), phthalo green blue shade (PG7), pure acrylic resin, wetting agent.',
    contains: 'hydrated chromium oxide, acrylic binder',
    mayContain: 'water-cleanup · high transparency for layering',
    sizeLabel: '60 ml',
    leanDeg: 4,
  },
  {
    id: 10,
    name: 'Forest Emerald',
    lines: ['Forest', 'Emerald'],
    pricePence: 305,
    coat: 'Deep botanical body',
    finish: 'Satin',
    stageColour: '#cfe4d3',
    tubeBodyHex: '#1c6e3b',
    tubeAccentHex: '#43b366',
    tubeDarkHex: '#0c331c',
    paintGrad: ['#2fa857', '#136634', '#083024'],
    pigmentCode: 'PG7',
    lightfastness: 'ASTM I',
    opacity: 'Semi-transparent',
    burstCentreU: 660,
    burstUrl: SPLATTER_VIRIDIAN,
    splatterFilter: 'hue-rotate(-24deg) saturate(1.12) brightness(0.96)',
    splatterRotateDeg: 118,
    splatterFlipX: true,
    burstAlt: 'Lush forest emerald green paint splatter with velvety botanical streaks and droplets.',
    description:
      'Dense evergreen foliage green warmed with subtle woodland shadow depth. Tints cleanly with honey ochre for mossy glades and sunlit canopies.',
    ingredients:
      'Chlorinated copper phthalocyanine (PG7), diarylide yellow trace (PY74), pure acrylic emulsion.',
    contains: 'phthalocyanine green pigment, acrylic binder',
    mayContain: 'intense tinting power — a little goes far',
    sizeLabel: '60 ml',
    leanDeg: -5,
  },
  {
    id: 11,
    name: 'Sage Olive',
    lines: ['Sage', 'Olive'],
    pricePence: 285,
    coat: 'Quiet earth-green matte',
    finish: 'Matte',
    stageColour: '#dde3d1',
    tubeBodyHex: '#637542',
    tubeAccentHex: '#9eb072',
    tubeDarkHex: '#2f381c',
    paintGrad: ['#859c57', '#546633', '#2d381e'],
    pigmentCode: 'PG17',
    lightfastness: 'ASTM I',
    opacity: 'Opaque',
    burstCentreU: 660,
    burstUrl: SPLATTER_VIRIDIAN,
    splatterFilter: 'hue-rotate(-58deg) saturate(0.56) brightness(1.06)',
    splatterRotateDeg: -54,
    splatterFlipY: true,
    burstAlt: 'Soft botanical sage olive paint splatter with calm earthy granulation and speckled mist.',
    description:
      'Dusty Mediterranean herb green muted with warm limestone grey. Calm, architectural, and effortless for olive groves, ceramic motifs, and linen palettes.',
    ingredients:
      'Chromium oxide green (PG17), yellow ochre (PY43), titanium white (PW6), matte acrylic polymer.',
    contains: 'mineral oxide green, acrylic binder',
    mayContain: 'opaque velvet dry film · ideal for flat colour fields',
    sizeLabel: '60 ml',
    leanDeg: 5,
  },
  {
    id: 12,
    name: 'Indigo Ink',
    lines: ['Indigo', 'Ink'],
    pricePence: 315,
    coat: 'Wet pooling indigo',
    finish: 'Deep satin',
    stageColour: '#cfd9ec',
    tubeBodyHex: '#193b6b',
    tubeAccentHex: '#3f6fb3',
    tubeDarkHex: '#0b1b36',
    paintGrad: ['#26589e', '#112c5c', '#0b162e'],
    pigmentCode: 'PB60',
    lightfastness: 'ASTM I',
    opacity: 'Semi-transparent',
    burstCentreU: 660,
    burstUrl: SPLATTER_INDIGO_REF,
    splatterFilter: 'none',
    splatterRotateDeg: 0,
    burstAlt: 'Deep indigo-blue wet pigment splatter blotch with radial drips, pooling texture, and flying blue droplets.',
    description:
      'Inky twilight denim-indigo that pools dark as midnight at thick ridges and blooms into stormy sky-blue along wet feathered paper edges.',
    ingredients:
      'Indanthrone blue (PB60), ivory black trace (PBk9), pure acrylic resin emulsion, archival dispersant.',
    contains: 'indanthrone blue pigment, acrylic binder',
    mayContain: 'high staining depth · signature Alder studio blue',
    sizeLabel: '60 ml',
    leanDeg: -4,
  },
  {
    id: 13,
    name: 'Cobalt Midnight',
    lines: ['Cobalt', 'Midnight'],
    pricePence: 335,
    coat: 'Royal cobalt impasto',
    finish: 'Satin',
    stageColour: '#cdd8f2',
    tubeBodyHex: '#173da6',
    tubeAccentHex: '#4f7cff',
    tubeDarkHex: '#0b1c52',
    paintGrad: ['#2e66ff', '#163599', '#0f164d'],
    pigmentCode: 'PB28',
    lightfastness: 'ASTM I',
    opacity: 'Semi-opaque',
    burstCentreU: 660,
    burstUrl: SPLATTER_INDIGO_REF,
    splatterFilter: 'hue-rotate(14deg) saturate(1.38) brightness(1.08)',
    splatterRotateDeg: 18,
    splatterFlipX: true,
    burstAlt: 'Vibrant royal cobalt blue paint splatter with deep marine pools and crisp speckled spray.',
    description:
      'Classic lapis-bright cobalt blue with luminous marine clarity. Currently resting while our studio mills a fresh batch — try Indigo Ink in the meantime.',
    ingredients:
      'Cobalt aluminate blue (PB28), titanium white trace (PW6), heavy-body acrylic binder, mineral rheology modifier.',
    contains: 'cobalt aluminate pigment — avoid inhaling dry dust',
    mayContain: 'small-batch studio mill currently awaiting fresh pour',
    sizeLabel: '60 ml',
    soldOut: true,
    alternativeId: 12,
    leanDeg: 6,
  },
  {
    id: 14,
    name: 'Dioxazine Violet',
    lines: ['Dioxazine', 'Violet'],
    pricePence: 305,
    coat: 'Rich royal plum glaze',
    finish: 'Semi-gloss',
    stageColour: '#e2d4ed',
    tubeBodyHex: '#5a1e7a',
    tubeAccentHex: '#a34ed6',
    tubeDarkHex: '#2b0b3d',
    paintGrad: ['#9b32cc', '#52157d', '#290d40'],
    pigmentCode: 'PV23',
    lightfastness: 'ASTM I',
    opacity: 'Transparent',
    burstCentreU: 660,
    burstUrl: SPLATTER_VIOLET,
    splatterFilter: 'none',
    splatterRotateDeg: 0,
    burstAlt: 'Royal dioxazine violet and plum pigment splatter with dusty lavender blooms and glossy core.',
    description:
      'Dramatic velvet aubergine-violet that dilutes into delicate iris-lavender washes. Essential for rich dusk shadows and vibrant botanical darks.',
    ingredients:
      'Carbazole dioxazine violet (PV23), pure acrylic polymer emulsion, wetting agent, archival stabiliser.',
    contains: 'dioxazine violet pigment, acrylic binder',
    mayContain: 'very strong tinting power · mixes clean deep blacks with yellow ochre',
    sizeLabel: '60 ml',
    leanDeg: -5,
  },
  {
    id: 15,
    name: "Payne's Grey",
    lines: ["Payne's", 'Grey'],
    pricePence: 280,
    coat: 'Atmospheric slate ink',
    finish: 'Matte-satin',
    stageColour: '#d5dade',
    tubeBodyHex: '#33424a',
    tubeAccentHex: '#6c808c',
    tubeDarkHex: '#182024',
    paintGrad: ['#566d78', '#2a373d', '#151c1f'],
    pigmentCode: 'PBk6',
    lightfastness: 'ASTM I',
    opacity: 'Semi-opaque',
    burstCentreU: 660,
    burstUrl: SPLATTER_SLATE,
    splatterFilter: 'none',
    splatterRotateDeg: 0,
    burstAlt: 'Dramatic Payne’s grey slate and graphite charcoal paint splatter with fine ink granulation and flying specks.',
    description:
      'Storm-cloud graphite slate warmed subtly with burnt umber undertones. Softens shadows and rain-washed horizons far more gracefully than flat black.',
    ingredients:
      'Ultramarine blue (PB29), carbon black (PBk7), raw umber trace (PBr7), pure acrylic dispersion.',
    contains: 'mineral slate pigment blend, acrylic binder',
    mayContain: 'velvety dark neutral · dries evenly with zero glossy glare',
    sizeLabel: '60 ml',
    leanDeg: 4,
  },
];

export const BOX_SIZES = [6, 12, 18] as const;
export type BoxSize = (typeof BOX_SIZES)[number];

export interface SampleRecipient {
  id: number;
  name: string;
  address: string;
}

export const SAMPLE_RECIPIENTS: SampleRecipient[] = [
  { id: 0, name: 'Tali Pip', address: 'The Pantry Loft, 6 Crumble Lane, Larkfield' },
  { id: 1, name: 'Nico Ash', address: 'Studio Nine, 21 Oatmeal Yard, Larkfield' },
  { id: 2, name: 'Uma Bloom', address: 'Bramble Cottage, 9 Hazel Grove, Larkfield' },
];

export interface DeliveryWindow {
  id: 'morning' | 'evening';
  name: string;
  hours: string;
  pricePence: number;
}

export const DELIVERY_WINDOWS: DeliveryWindow[] = [
  { id: 'morning', name: 'Morning van', hours: '10 am – 1 pm', pricePence: 350 },
  { id: 'evening', name: 'Evening courier', hours: '5 – 8 pm', pricePence: 550 },
];

export function formatGBP(pence: number): string {
  return `£${(pence / 100).toFixed(2)}`;
}

export interface DeliveryDayOption {
  index: number;
  date: Date;
  label: string;
  shortLabel: string;
  isTomorrow: boolean;
}

export function getDeliveryDays(now = new Date()): DeliveryDayOption[] {
  const days: DeliveryDayOption[] = [];
  for (let i = 1; i <= 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12, 0, 0);
    const shortLabel = d.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    days.push({
      index: i - 1,
      date: d,
      label: i === 1 ? `Tomorrow · ${shortLabel}` : shortLabel,
      shortLabel,
      isTomorrow: i === 1,
    });
  }
  return days;
}

export function isMorningCutoffPassed(now = new Date()): boolean {
  return now.getHours() >= 14;
}

export const ADVENTURE_STUDIO_REF = '/assets/aistudio/image_544f5311.png';
export const VINTAGE_TUBE_REF = '/assets/aistudio/image_a4964824.png';
export const PAINTED_TYPE_REF = '/assets/aistudio/image_d057060e.png';
export const INDIGO_SPLATTER_REF = '/assets/aistudio/image_7c818681.png';
export const STORY_PAINTING_ONE = '/assets/aistudio/image_a53b1189.png';
export const STORY_PAINTING_TWO = '/assets/aistudio/image_cf3d7713.png';
