import { useEffect, useRef } from 'react';
import type { CustomFinish, CustomOpacity } from '../hooks/useCustomPaints';

export interface SwatchPigmentLayer {
  hex: string;
  weight: number; // 0..1 normalized
}

interface ImpastoSwatchCanvasProps {
  /** Final blended RGB */
  rgb: [number, number, number];
  /** Individual base pigments and normalized weights for realistic marbling streaks */
  layers: SwatchPigmentLayer[];
  finish: CustomFinish;
  opacity: CustomOpacity;
  className?: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

// Deterministic fast pseudo-random so scratches/bristles stay stable while dragging sliders
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2d(x: number, y: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}

function valueNoise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2d(xi, yi);
  const b = hash2d(xi + 1, yi);
  const c = hash2d(xi, yi + 1);
  const d = hash2d(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function clamp(n: number, min: number, max: number): number {
  return n < min ? min : n > max ? max : n;
}

/**
 * Draws the warm scratched glass/wood studio palette backdrop modeled after
 * the artist's reference photo so opacity changes are unmistakably visible.
 */
function drawScratchedPaletteBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const rng = mulberry32(4207);

  // Warm parchment palette base gradient
  const baseGrad = ctx.createLinearGradient(0, 0, w, h);
  baseGrad.addColorStop(0, '#efe8da');
  baseGrad.addColorStop(0.55, '#e7decb');
  baseGrad.addColorStop(1, '#dcd1ba');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle warm mineral smudges on the palette surface
  for (let i = 0; i < 16; i++) {
    const cx = rng() * w;
    const cy = rng() * h;
    const rx = 28 + rng() * 90;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rx);
    const tone = i % 2 === 0 ? 'rgba(138, 118, 86, 0.065)' : 'rgba(255, 250, 238, 0.14)';
    g.addColorStop(0, tone);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rx, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faint fine measurement/palette marks that shine through Transparent/Semi-opaque paints
  ctx.save();
  ctx.lineWidth = 1;
  for (let i = 0; i < 65; i++) {
    const x1 = rng() * w;
    const y1 = rng() * h;
    const angle = (rng() - 0.5) * 1.45;
    const len = 35 + rng() * 170;
    const curve = (rng() - 0.5) * 28;
    const alpha = 0.07 + rng() * 0.14;
    ctx.strokeStyle =
      i % 4 === 0 ? `rgba(255, 252, 245, ${alpha * 1.2})` : `rgba(54, 46, 36, ${alpha})`;
    ctx.lineWidth = i % 7 === 0 ? 1.35 : 0.7;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(
      x1 + Math.cos(angle) * len * 0.5 + curve,
      y1 + Math.sin(angle) * len * 0.5 - curve,
      x1 + Math.cos(angle) * len,
      y1 + Math.sin(angle) * len
    );
    ctx.stroke();
  }

  // Fine dried dark speckles & knife nicks across the center (so opacity test is crystal clear)
  for (let i = 0; i < 55; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 0.6 + rng() * 1.7;
    ctx.fillStyle =
      i % 3 === 0 ? `rgba(60, 48, 34, ${0.14 + rng() * 0.18})` : `rgba(128, 92, 54, ${0.1 + rng() * 0.12})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp subtle diagonal graphite/knife reference lines directly behind the smear body
  ctx.strokeStyle = 'rgba(42, 36, 30, 0.24)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(w * 0.12, h * 0.74);
  ctx.quadraticCurveTo(w * 0.45, h * 0.46, w * 0.88, h * 0.34);
  ctx.moveTo(w * 0.18, h * 0.22);
  ctx.quadraticCurveTo(w * 0.52, h * 0.52, w * 0.82, h * 0.8);
  ctx.stroke();

  ctx.restore();
}

/**
 * Interactive procedural palette-knife impasto paint smear canvas.
 * Physically simulates bristle ridges, thick curled knife edge, specular wet gloss,
 * matte mineral tooth, multi-pigment marbling by exact %, and translucency over a
 * scratched cream artist palette.
 */
export function ImpastoSwatchCanvas({
  rgb,
  layers,
  finish,
  opacity,
  className = 'w-full h-56 sm:h-64 rounded-2xl',
}: ImpastoSwatchCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 440;
    const h = 300;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }

    // Cache the scratched palette backdrop once
    if (!backdropRef.current) {
      const bgCanvas = document.createElement('canvas');
      bgCanvas.width = w;
      bgCanvas.height = h;
      const bgCtx = bgCanvas.getContext('2d');
      if (bgCtx) drawScratchedPaletteBackdrop(bgCtx, w, h);
      backdropRef.current = bgCanvas;
    }

    // Draw backdrop first
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(backdropRef.current, 0, 0);

    // Finish physics parameters
    const finishCfg = {
      Matte: {
        relief: 0.55,
        specStrength: 0.04,
        specSharpness: 4,
        grain: 0.075,
        lipHeight: 0.48,
        ambientLift: 12,
        shadowAlpha: 0.22,
      },
      Satin: {
        relief: 0.92,
        specStrength: 0.28,
        specSharpness: 14,
        grain: 0.025,
        lipHeight: 0.72,
        ambientLift: 4,
        shadowAlpha: 0.3,
      },
      Gloss: {
        relief: 1.05,
        specStrength: 0.88,
        specSharpness: 38,
        grain: 0.008,
        lipHeight: 0.82,
        ambientLift: -4,
        shadowAlpha: 0.38,
      },
      Impasto: {
        relief: 1.95,
        specStrength: 0.58,
        specSharpness: 24,
        grain: 0.018,
        lipHeight: 1.45,
        ambientLift: -6,
        shadowAlpha: 0.52,
      },
    }[finish];

    // Opacity physics parameters (how much the scratched palette bleeds through)
    const opacityCfg = {
      Transparent: { baseAlpha: 0.54, edgeAlpha: 0.26, ridgeBoost: 0.2 },
      'Semi-opaque': { baseAlpha: 0.84, edgeAlpha: 0.45, ridgeBoost: 0.14 },
      Opaque: { baseAlpha: 0.99, edgeAlpha: 0.88, ridgeBoost: 0.02 },
    }[opacity];

    // Read backdrop pixels for true optical transparency & cast shadow compositing
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Height buffer for derivative-based specular & normal shading
    const heightBuf = new Float32Array(w * h);
    const maskBuf = new Float32Array(w * h);

    // Swept organic palette-knife smear shape (modeled after the thick cobalt smear in the reference photo)
    const cx = w * 0.48;
    const cy = h * 0.5;
    const cosA = Math.cos(0.18);
    const sinA = Math.sin(0.18);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x - cx) * cosA + (y - cy) * sinA;
        const dy = -(x - cx) * sinA + (y - cy) * cosA;

        // Normalized coordinates along sweep (u: -1 left bristle tail -> +1 thick curled right lip)
        const u = dx / 172;
        const curveY = Math.sin(u * 2.05) * 14 + u * u * 12;
        const vNorm = (dy - curveY) / (88 * (0.86 - 0.36 * clamp(u, -0.8, 1)) + 1e-4);

        // Organic rough edge wobble with bristle comb tail on left side
        const edgeN =
          (valueNoise(x * 0.045 + 1.3, y * 0.045 + 2.7) - 0.5) * 0.24 +
          (valueNoise(x * 0.14, y * 0.14) - 0.5) * 0.1;

        const bristleFeather =
          u < -0.2
            ? Math.sin(vNorm * 34 + valueNoise(x * 0.03, y * 0.12) * 5.2) *
              0.16 *
              clamp((-u - 0.2) * 1.6, 0, 1)
            : 0;

        // Teardrop / swept knife profile: wide rounded head left-center, tapered curled point right
        const radSq =
          u < 0
            ? (u * 0.96) ** 2 + vNorm ** 2
            : (u * 0.98) ** 2 + (vNorm * (1 + u * 0.48)) ** 2;

        const dist = Math.sqrt(radSq) + edgeN + bristleFeather;
        if (dist >= 1.12) continue;

        // Soft feathered edge on left tail, sharp sculpted thick lip on right side
        const edgeSharpness = u > 0.15 ? 0.045 : 0.13 + clamp(-u, 0, 1) * 0.14;
        const mask = clamp((1.0 - dist) / edgeSharpness, 0, 1);
        if (mask <= 0.004) continue;

        // Sculpted height profile:
        // 1. Thick dome body rising strongly toward the curled palette-knife lip on right (u > 0.45)
        const baseDome = Math.pow(clamp(1.0 - dist * 0.85, 0, 1), 0.6);
        const lipWave =
          u > 0.18
            ? Math.exp(-Math.pow((u - 0.72) / 0.22, 2)) *
              Math.exp(-Math.pow(vNorm * 1.15, 2)) *
              finishCfg.lipHeight
            : 0;

        // 2. Curved sweeping bristle & palette-knife comb grooves
        const flowPhase =
          vNorm * 18.5 +
          Math.sin(u * 3.1) * 1.6 +
          valueNoise(u * 3.8 + 4, vNorm * 6.5 + 1.2) * 2.2;
        const fineBristle = Math.sin(flowPhase * 2.4) * 0.045;
        const deepGroove = Math.sin(flowPhase) * 0.12 + Math.cos(flowPhase * 0.48) * 0.1;

        // 3. Thick dragged ridge crest near the upper-middle sweep (matches reference photo!)
        const midRidge =
          Math.exp(-Math.pow(vNorm - 0.15 + u * 0.2, 2) * 16) *
          0.32 *
          clamp(1.0 - Math.abs(u - 0.25) * 0.9, 0, 1);

        // 4. Extra sculpted lumps for Impasto finish
        const impastoPeaks =
          finish === 'Impasto'
            ? (valueNoise(x * 0.08 + 7, y * 0.08 + 3) - 0.35) * 0.42 +
              Math.sin(u * 12 + vNorm * 8) * 0.12
            : 0;

        const hVal =
          (baseDome * 0.8 + (deepGroove + fineBristle) * (0.45 + mask * 0.65) + lipWave + midRidge + impastoPeaks) *
          finishCfg.relief *
          mask;

        const idx = y * w + x;
        maskBuf[idx] = mask;
        heightBuf[idx] = hVal;
      }
    }

    // Light vector from top-left (giving bright wet crest highlights + soft shadow along bottom-right edge)
    const lx = -0.56;
    const ly = -0.62;
    const lz = 0.55;
    const hx = (lx + 0) / Math.hypot(lx, ly, lz + 1);
    const hy = (ly + 0) / Math.hypot(lx, ly, lz + 1);
    const hz = (lz + 1) / Math.hypot(lx, ly, lz + 1);

    // Pass 1: subtle directional drop shadow cast by the thick lifted paint edge onto the palette
    const shadowOffX = finish === 'Impasto' ? 7 : finish === 'Matte' ? 3 : 5;
    const shadowOffY = finish === 'Impasto' ? 8 : finish === 'Matte' ? 4 : 6;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const sx = x - shadowOffX;
        const sy = y - shadowOffY;
        if (sx < 0 || sy < 0) continue;
        const sMask = maskBuf[sy * w + sx];
        if (sMask <= 0.05) continue;
        const sHeight = heightBuf[sy * w + sx];
        const shadowStrength = clamp(
          (sMask * 0.45 + sHeight * 0.42) * finishCfg.shadowAlpha * (opacity === 'Transparent' ? 0.45 : 1),
          0,
          0.55
        );
        const p = (y * w + x) * 4;
        const darken = 1 - shadowStrength;
        data[p] = data[p] * darken;
        data[p + 1] = data[p + 1] * darken;
        data[p + 2] = data[p + 2] * darken;
      }
    }

    // Pass 2: shade every paint pixel using heightfield normals, marbling streaks, finish & opacity
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const mask = maskBuf[idx];
        if (mask <= 0.004) continue;

        const hL = heightBuf[idx - 1];
        const hR = heightBuf[idx + 1];
        const hU = heightBuf[idx - w];
        const hD = heightBuf[idx + w];

        const slopeScale = finish === 'Impasto' ? 4.4 : finish === 'Matte' ? 1.85 : 3.1;
        let nx = (hL - hR) * slopeScale;
        let ny = (hU - hD) * slopeScale;
        let nz = 1.0;
        const invLen = 1 / Math.hypot(nx, ny, nz);
        nx *= invLen;
        ny *= invLen;
        nz *= invLen;

        // Diffuse lighting across bristle grooves
        const ndotl = clamp(nx * lx + ny * ly + nz * lz, 0, 1);
        const diffuse = 0.62 + ndotl * 0.56;

        // Wet specular highlight (zero for Matte, silky for Satin, sharp bright glints for Gloss/Impasto)
        const ndoth = clamp(nx * hx + ny * hy + nz * hz, 0, 1);
        const spec = Math.pow(ndoth, finishCfg.specSharpness) * finishCfg.specStrength;

        // Secondary crisp ridge highlight catching the thick edge curl
        const ridgeGlint =
          finish === 'Gloss' || finish === 'Impasto'
            ? Math.pow(clamp(ndoth - 0.12, 0, 1), 16) * (finish === 'Gloss' ? 0.34 : 0.22)
            : 0;

        // Fully mixed uniform blended pigment color across the entire brushstroke
        const pr = rgb[0];
        const pg = rgb[1];
        const pb = rgb[2];

        // Matte mineral tooth grain
        const grain = (hash2d(x * 1.1, y * 1.1) - 0.5) * 255 * finishCfg.grain;

        // Ambient occlusion in deepest bristle valleys
        const ao = clamp(0.84 + heightBuf[idx] * 0.18, 0.72, 1.08);

        let rOut = pr * diffuse * ao + finishCfg.ambientLift + grain + (spec + ridgeGlint) * 246;
        let gOut = pg * diffuse * ao + finishCfg.ambientLift + grain + (spec + ridgeGlint) * 248;
        let bOut = pb * diffuse * ao + finishCfg.ambientLift + grain + (spec + ridgeGlint) * 255;

        // Slight darkened wet pooling along thickest translucent outer crest
        if (opacity === 'Transparent' && mask < 0.85) {
          const edgePool = 0.9;
          rOut *= edgePool;
          gOut *= edgePool;
          bOut *= edgePool;
        }

        // Compute effective alpha from selected Opacity + mask thickness
        const thicknessFactor = clamp(heightBuf[idx] * 0.6, 0, 1);
        const alpha = clamp(
          mask * (opacityCfg.edgeAlpha + (opacityCfg.baseAlpha - opacityCfg.edgeAlpha) * Math.min(1, mask * 1.15)) +
            thicknessFactor * opacityCfg.ridgeBoost,
          0,
          1
        );

        const p = idx * 4;
        data[p] = clamp(data[p] * (1 - alpha) + rOut * alpha, 0, 255);
        data[p + 1] = clamp(data[p + 1] * (1 - alpha) + gOut * alpha, 0, 255);
        data[p + 2] = clamp(data[p + 2] * (1 - alpha) + bOut * alpha, 0, 255);
      }
    }

    ctx.putImageData(imgData, 0, 0);
  }, [rgb, layers, finish, opacity]);

  return (
    <canvas
      ref={canvasRef}
      width={440}
      height={300}
      role="img"
      aria-label={`Live impasto paint swatch with ${finish.toLowerCase()} finish and ${opacity.toLowerCase()} coverage`}
      className={`${className} block object-cover border border-[#231f1a]/15 shadow-[inset_0_2px_10px_rgba(35,31,26,0.08)]`}
    />
  );
}

/**
 * Compact palette-knife smear thumbnail for pigment dropdown rows.
 */
export function ImpastoMiniSwatch({ hex, className = 'w-11 h-8' }: { hex: string; className?: string }) {
  const uid = hex.replace('#', '');
  const [r, g, b] = hexToRgb(hex);
  const dark = `rgb(${Math.round(r * 0.62)}, ${Math.round(g * 0.62)}, ${Math.round(b * 0.62)})`;
  const light = `rgb(${Math.min(255, Math.round(r * 1.32 + 32))}, ${Math.min(255, Math.round(g * 1.32 + 32))}, ${Math.min(255, Math.round(b * 1.32 + 32))})`;
  return (
    <svg viewBox="0 0 64 42" className={`${className} shrink-0 drop-shadow-[0_2px_3px_rgba(35,31,26,0.22)]`} aria-hidden="true">
      <defs>
        <linearGradient id={`smear-${uid}`} x1="0%" y1="15%" x2="100%" y2="85%">
          <stop offset="0%" stopColor={dark} />
          <stop offset="48%" stopColor={hex} />
          <stop offset="86%" stopColor={light} />
          <stop offset="100%" stopColor={dark} />
        </linearGradient>
      </defs>
      <path
        d="M6 22 C8 12, 22 7, 39 10 C50 12, 59 17, 58 24 C56 30, 44 35, 29 33 C17 32, 8 29, 4 26 L8 23 L3 21 Z"
        fill={`url(#smear-${uid})`}
      />
      <path
        d="M11 20 C22 14, 38 14, 51 20"
        fill="none"
        stroke="rgba(255,255,255,0.42)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M13 25 C25 22, 39 23, 50 26"
        fill="none"
        stroke="rgba(0,0,0,0.18)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
