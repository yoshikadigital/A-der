import { useEffect, useRef } from 'react';
import { PAINT_FLAVOURS } from '../data/paints';
import { compileGlProgram, createLiquidRippleField, type CompiledProgram } from '../utils/rippleField';

interface HeroBurstProps {
  activeIndex: number;
  switchDir: number;
  switchNonce: number;
  pulseNonce: number;
  reducedMotion: boolean;
}

interface ParsedFilter {
  hueRad: number;
  sat: number;
  bright: number;
  contrast: number;
}

interface SplashDroplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  highlightColor: string;
  age: number;
  life: number;
  stretch: number;
  tailWeight: number;
  gravity: number;
  dragRate: number;
  kind: 'blob' | 'fleck';
  stickAge: number | null;
}

interface ImpactCrown {
  age: number;
  life: number;
  maxRadius: number;
  colorPrimary: string;
  colorHighlight: string;
  seed: number;
  lobes: number[];
}

function parseSplatterFilter(filterStr: string): ParsedFilter {
  let hueDeg = 0;
  let sat = 1;
  let bright = 1;
  let contrast = 1;
  const hueM = /hue-rotate\(([-\d.]+)deg\)/i.exec(filterStr);
  if (hueM) hueDeg = parseFloat(hueM[1]) || 0;
  const satM = /saturate\(([-\d.]+)\)/i.exec(filterStr);
  if (satM) sat = parseFloat(satM[1]) || 1;
  const briM = /brightness\(([-\d.]+)\)/i.exec(filterStr);
  if (briM) bright = parseFloat(briM[1]) || 1;
  const conM = /contrast\(([-\d.]+)\)/i.exec(filterStr);
  if (conM) contrast = parseFloat(conM[1]) || 1;
  return {
    hueRad: (hueDeg * Math.PI) / 180,
    sat,
    bright,
    contrast,
  };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

// Snappy acrylic slam curve: shoots quickly to ~1.09 overshoot, settles crisply onto paper
function splashOvershoot(t: number): number {
  const c1 = 1.85;
  const c3 = c1 + 1;
  const u = clamp01(t) - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
}

const VS_SPLAT_SCENE = `#version 300 es
in vec2 aQuad;
out vec2 vUv;
void main() {
  vUv = vec2(aQuad.x * 0.5 + 0.5, 0.5 - aQuad.y * 0.5);
  gl_Position = vec4(aQuad, 0.0, 1.0);
}`;

const FS_SPLAT_SCENE = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 oColor;

uniform sampler2D uField;
uniform sampler2D uSplatter;
uniform vec2 uSize;
uniform float uScale;
uniform float uRotate;
uniform vec2 uFlip;
uniform float uAmount;
uniform float uRadialBurst;
uniform float uOpacity;
uniform float uReveal;
uniform float uRevealMode;
uniform float uSeed;
uniform float uHueRad;
uniform float uSat;
uniform float uBright;
uniform float uContrast;

vec3 adjustHue(vec3 col, float angle) {
  const vec3 k = vec3(0.57735026919);
  float cosA = cos(angle);
  return col * cosA + cross(k, col) * sin(angle) + k * dot(k, col) * (1.0 - cosA);
}

void main() {
  float ripple = texture(uField, vec2(vUv.x, 1.0 - vUv.y)).r;
  float angField = ripple * 6.2831853;
  vec2 px = vUv * uSize;
  vec2 toCenter = px - uSize * 0.5;
  float distNorm = length(toCenter) / max(min(uSize.x, uSize.y) * 0.5, 1.0);
  vec2 radialDir = length(toCenter) > 0.001 ? normalize(toCenter) : vec2(0.0);

  // Combine polar liquid displacement + directional splash burst fling
  vec2 dispPx = px + vec2(sin(angField), cos(angField)) * ripple * uAmount
    - radialDir * (uRadialBurst * smoothstep(0.04, 0.96, distNorm));

  float minDim = min(uSize.x, uSize.y);
  vec2 rel = (dispPx - uSize * 0.5) / max(minDim * uScale, 1.0);

  float c = cos(uRotate);
  float s = sin(uRotate);
  rel = mat2(c, -s, s, c) * rel;
  rel *= uFlip;

  vec2 texUv = rel + 0.5;
  if (texUv.x < 0.01 || texUv.x > 0.99 || texUv.y < 0.01 || texUv.y > 0.99) {
    oColor = vec4(0.0);
    return;
  }

  // Organic multi-lobe splatter eruption mask (0 = normal static, 1 = expanding incoming, -1 = outgoing washed out)
  float revealAlpha = 1.0;
  float rimSheen = 0.0;
  if (abs(uRevealMode) > 0.5) {
    float r = length(rel);
    float a = atan(rel.y, rel.x);
    float lobes = 0.145 * sin(a * 5.0 + uSeed)
                + 0.095 * sin(a * 9.0 - uSeed * 1.37)
                + 0.055 * sin(a * 16.0 + uSeed * 2.13)
                + 0.032 * sin(a * 23.0 - uSeed * 0.7);
    if (uRevealMode > 0.0) {
      float lobeAmt = smoothstep(0.04, 0.52, uReveal) * (1.0 - smoothstep(0.92, 1.24, uReveal));
      float spread = uReveal * 1.18 + lobes * lobeAmt;
      revealAlpha = 1.0 - smoothstep(spread - 0.14, spread + 0.025, r);
      rimSheen = smoothstep(spread - 0.12, spread - 0.015, r)
               * (1.0 - smoothstep(spread - 0.015, spread + 0.03, r))
               * (1.0 - smoothstep(0.72, 1.02, uReveal));
    } else {
      // Outgoing paint separates outward from the center as the new splatter slams over it
      float hole = uReveal * 0.92 + lobes * 0.75 * smoothstep(0.05, 0.6, uReveal);
      revealAlpha = smoothstep(hole - 0.08, hole + 0.14, r);
    }
    if (revealAlpha < 0.008) {
      oColor = vec4(0.0);
      return;
    }
  }

  vec2 dx = dFdx(texUv);
  vec2 dy = dFdy(texUv);
  vec4 smp = textureGrad(uSplatter, texUv, dx, dy);
  vec3 rgb = smp.rgb;

  float luma = dot(rgb, vec3(0.299, 0.587, 0.114));
  float chroma = max(rgb.r, max(rgb.g, rgb.b)) - min(rgb.r, min(rgb.g, rgb.b));
  float paperMask = smoothstep(0.83, 0.96, luma) * (1.0 - smoothstep(0.03, 0.18, chroma));
  float alpha = smp.a * clamp(1.0 - paperMask, 0.0, 1.0);
  if (alpha < 0.01) {
    oColor = vec4(0.0);
    return;
  }

  rgb = clamp((rgb - vec3(paperMask * 0.16)) / max(1.0 - paperMask * 0.14, 0.25), 0.0, 1.0);

  if (abs(uHueRad) > 0.001) {
    rgb = clamp(adjustHue(rgb, uHueRad), 0.0, 1.0);
  }
  float grey = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
  rgb = mix(vec3(grey), rgb, uSat);
  rgb *= uBright;
  rgb = (rgb - 0.5) * uContrast + 0.5;
  // Brief glossy specular rim along the whipping acrylic edge
  rgb += vec3(rimSheen * 0.28);
  rgb = clamp(rgb, 0.0, 1.0);

  vec2 edge = smoothstep(0.01, 0.07, texUv) * (1.0 - smoothstep(0.93, 0.99, texUv));
  alpha *= edge.x * edge.y * uOpacity * revealAlpha;

  oColor = vec4(rgb * alpha, alpha);
}`;

const SWITCH_DURATION_SEC = 0.68;

export function HeroBurst({
  activeIndex,
  switchDir,
  switchNonce,
  pulseNonce,
  reducedMotion,
}: HeroBurstProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const splashCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeIndexRef = useRef(activeIndex);
  const switchDirRef = useRef(switchDir);
  const reducedMotionRef = useRef(reducedMotion);
  const onSwitchRef = useRef<((idx: number, dir: number, burst: boolean) => void) | null>(null);
  const onPulseRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    switchDirRef.current = switchDir;
  }, [switchDir]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
    onSwitchRef.current?.(activeIndex, switchDirRef.current, switchNonce > 0);
  }, [activeIndex, switchNonce]);

  useEffect(() => {
    if (pulseNonce > 0) {
      onPulseRef.current?.();
    }
  }, [pulseNonce]);

  useEffect(() => {
    const stageEl = stageRef.current;
    const glCanvas = glCanvasRef.current;
    const splashCanvas = splashCanvasRef.current;
    if (!stageEl || !glCanvas || !splashCanvas) return;

    const gl = glCanvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });

    if (!gl) return;

    const splashCtx = splashCanvas.getContext('2d');

    let rippleEngine: ReturnType<typeof createLiquidRippleField> | null = null;
    let splatProg: CompiledProgram | null = null;
    let vaoSplat: WebGLVertexArrayObject | null = null;
    const texByUrl = new Map<string, WebGLTexture>();
    let disposed = false;

    let rafId = 0;
    let prevMs = performance.now();
    let tickFn: ((nowMs: number) => void) | null = null;

    const wakeLoop = () => {
      if (disposed || rafId !== 0 || !tickFn) return;
      prevMs = performance.now();
      rafId = window.requestAnimationFrame(tickFn);
    };

    try {
      rippleEngine = createLiquidRippleField(gl);
      splatProg = compileGlProgram(gl, VS_SPLAT_SCENE, FS_SPLAT_SCENE);

      vaoSplat = gl.createVertexArray();
      gl.bindVertexArray(vaoSplat);
      gl.bindBuffer(gl.ARRAY_BUFFER, rippleEngine.quadBuf);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      gl.useProgram(splatProg.program);
      gl.uniform1i(splatProg.uniform('uField'), 0);
      gl.uniform1i(splatProg.uniform('uSplatter'), 1);

      const uniqueUrls = Array.from(new Set(PAINT_FLAVOURS.map((f) => f.burstUrl)));
      uniqueUrls.forEach((url) => {
        const tex = gl.createTexture();
        if (!tex) return;
        texByUrl.set(url, tex);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA8,
          1,
          1,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          new Uint8Array([255, 255, 255, 0])
        );
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          if (disposed) return;
          gl.activeTexture(gl.TEXTURE1);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
          gl.generateMipmap(gl.TEXTURE_2D);
          wakeLoop();
        };
        img.src = url;
      });
    } catch {
      return;
    }

    let logicalW = stageEl.clientWidth || 560;
    let logicalH = stageEl.clientHeight || 560;
    let splashW = 1;
    let splashH = 1;

    // Dual-splatter wet paint impact state (strictly zero cursor tracking)
    let curIdx = activeIndexRef.current;
    let outIdx: number | null = null;
    let transT = 1;
    let transDir = 1;
    let splashSeed = 1.7;
    let popScale = 1;
    let popRotate = 0;
    let arrivalBurst = 0;
    let droplets: SplashDroplet[] = [];
    let crowns: ImpactCrown[] = [];

    const spawnAuthenticSplatter = (
      flavourIdx: number,
      jetCount: number,
      fleckCount: number,
      powerScale: number,
      dirBias: number
    ) => {
      const f = PAINT_FLAVOURS[flavourIdx];
      if (!f) return;

      const palette = [
        f.paintGrad[0],
        f.tubeBodyHex,
        f.paintGrad[1],
        f.tubeAccentHex,
        f.paintGrad[2],
      ];
      const minDim = Math.min(logicalW, logicalH);
      const cx = splashW * 0.5;
      const cy = splashH * 0.5;
      const scaleNorm = Math.max(0.7, minDim / 520);

      // Brief organic crown ring right at the impact center
      const lobeCount = 18;
      const lobes: number[] = [];
      for (let i = 0; i < lobeCount; i++) {
        lobes.push(0.68 + Math.random() * 0.64);
      }
      crowns.push({
        age: 0,
        life: 0.34,
        maxRadius: minDim * 0.36 * (0.9 + powerScale * 0.2),
        colorPrimary: f.paintGrad[0],
        colorHighlight: f.tubeAccentHex,
        seed: Math.random() * Math.PI * 2,
        lobes,
      });

      // 1. Asymmetric dominant splash jets (each launches a fat head blob + trailing satellite drops)
      const baseSpin = Math.random() * Math.PI * 2;
      for (let j = 0; j < jetCount; j++) {
        const jetAngle =
          baseSpin + (j / jetCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.62 + dirBias * 0.2;
        const jetPower = (0.72 + Math.random() * 0.72) * powerScale;
        const jetSpeed = minDim * 0.88 * jetPower;
        const headRadius = (4.5 + Math.random() * 5.8) * scaleNorm;
        const color = palette[j % palette.length];
        const startDist = minDim * (0.03 + Math.random() * 0.06);

        // Leading heavy blob
        droplets.push({
          x: cx + Math.cos(jetAngle) * startDist,
          y: cy + Math.sin(jetAngle) * startDist,
          vx: Math.cos(jetAngle) * jetSpeed,
          vy: Math.sin(jetAngle) * jetSpeed,
          radius: headRadius,
          color,
          highlightColor: f.tubeAccentHex,
          age: 0,
          life: 0.58 + Math.random() * 0.32,
          stretch: 2.0 + Math.random() * 2.2,
          tailWeight: 0.85 + Math.random() * 0.55,
          gravity: 115 * scaleNorm,
          dragRate: 5.1 + Math.random() * 1.4,
          kind: 'blob',
          stickAge: null,
        });

        // 2–3 trailing satellite droplets inside the same splash arm
        const trailCount = 2 + (j % 2);
        for (let k = 1; k <= trailCount; k++) {
          const jitterAngle = jetAngle + (Math.random() - 0.5) * 0.14;
          const speedRatio = 0.74 - k * 0.16 + Math.random() * 0.08;
          droplets.push({
            x: cx + Math.cos(jitterAngle) * (startDist * 0.65),
            y: cy + Math.sin(jitterAngle) * (startDist * 0.65),
            vx: Math.cos(jitterAngle) * jetSpeed * speedRatio,
            vy: Math.sin(jitterAngle) * jetSpeed * speedRatio,
            radius: headRadius * (0.62 - k * 0.12),
            color: palette[(j + k) % palette.length],
            highlightColor: '#ffffff',
            age: 0,
            life: 0.46 + Math.random() * 0.34,
            stretch: 1.5 + Math.random() * 1.8,
            tailWeight: 0.6 + Math.random() * 0.45,
            gravity: 90 * scaleNorm,
            dragRate: 5.8 + Math.random() * 1.6,
            kind: 'blob',
            stickAge: null,
          });
        }
      }

      // 2. Fine peppered spray flecks flung outward across the paper
      for (let i = 0; i < fleckCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const speed = minDim * (0.58 + Math.random() * 0.92) * powerScale;
        const startDist = minDim * (0.05 + Math.random() * 0.12);
        droplets.push({
          x: cx + Math.cos(ang) * startDist,
          y: cy + Math.sin(ang) * startDist,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          radius: (1.3 + Math.random() * 2.8) * scaleNorm,
          color: palette[Math.floor(Math.random() * palette.length)],
          highlightColor: f.tubeAccentHex,
          age: 0,
          life: 0.38 + Math.random() * 0.36,
          stretch: 1.2 + Math.random() * 2.2,
          tailWeight: 0.35 + Math.random() * 0.4,
          gravity: 135 * scaleNorm,
          dragRate: 6.2 + Math.random() * 2.2,
          kind: 'fleck',
          stickAge: null,
        });
      }
    };

    const spawnSplashRipples = (nowMs: number, intensity = 1) => {
      if (!rippleEngine) return;
      const cx = logicalW * 0.5;
      const cy = logicalH * 0.5;
      const offsetRad = Math.min(logicalW, logicalH) * 0.12;

      rippleEngine.spawn(cx, cy, nowMs, {
        strength: 1.22 * intensity,
        lifeMs: 860,
        growSec: 0.22,
        fadeSec: 0.22,
        startDiam: 32,
        endDiam: 580,
      });

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
        const dist = offsetRad * (0.65 + Math.random() * 0.85);
        rippleEngine.spawn(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, nowMs + i * 16, {
          strength: (0.68 + Math.random() * 0.32) * intensity,
          lifeMs: 760,
          growSec: 0.26,
          fadeSec: 0.24,
          startDiam: 24,
          endDiam: 360,
        });
      }
    };

    const resize = () => {
      logicalW = Math.max(1, stageEl.clientWidth || 560);
      logicalH = Math.max(1, stageEl.clientHeight || 560);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      glCanvas.width = Math.round(logicalW * dpr);
      glCanvas.height = Math.round(logicalH * dpr);
      rippleEngine?.resize(logicalW, logicalH);

      splashW = Math.max(1, splashCanvas.clientWidth || Math.round(logicalW * 1.52));
      splashH = Math.max(1, splashCanvas.clientHeight || Math.round(logicalH * 1.52));
      splashCanvas.width = Math.round(splashW * dpr);
      splashCanvas.height = Math.round(splashH * dpr);
      if (splashCtx) {
        splashCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      wakeLoop();
    };

    onSwitchRef.current = (nextIdx, dir, burst) => {
      if (!burst || reducedMotionRef.current) {
        curIdx = nextIdx;
        outIdx = null;
        transT = 1;
        popScale = 1;
        popRotate = 0;
        arrivalBurst = 0;
        droplets = [];
        crowns = [];
        rippleEngine?.clear();
        wakeLoop();
        return;
      }

      if (nextIdx !== curIdx) {
        outIdx = curIdx;
        curIdx = nextIdx;
        transT = 0;
        transDir = dir || 1;
        splashSeed = nextIdx * 1.93 + Math.random() * 3.14;
        popScale = 1.1;
        popRotate = transDir * 0.065;
        if (droplets.length > 48) droplets = droplets.slice(-48);
        if (crowns.length > 2) crowns = crowns.slice(-2);
        spawnSplashRipples(performance.now(), 1.0);
        spawnAuthenticSplatter(nextIdx, 8, 24, 1.02, transDir);
        wakeLoop();
      }
    };

    onPulseRef.current = () => {
      if (reducedMotionRef.current) return;
      splashSeed = curIdx * 2.1 + Math.random() * 4.0;
      popScale = 1.14;
      popRotate = 0.05;
      arrivalBurst = 1;
      spawnSplashRipples(performance.now(), 0.85);
      spawnAuthenticSplatter(curIdx, 6, 18, 0.86, 0);
      wakeLoop();
    };

    const drawSplatterPass = (
      flavourIdx: number,
      scale: number,
      extraRot: number,
      opacity: number,
      rippleAmount: number,
      radialBurstPx: number,
      reveal: number,
      revealMode: number
    ) => {
      if (opacity <= 0.005 || !splatProg || !vaoSplat || !rippleEngine) return;
      const f = PAINT_FLAVOURS[flavourIdx];
      if (!f) return;
      const tex = texByUrl.get(f.burstUrl);
      if (!tex) return;

      rippleEngine.bindFieldTexture(0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, tex);

      const filt = parseSplatterFilter(f.splatterFilter);
      const baseRot = (f.splatterRotateDeg * Math.PI) / 180 + extraRot;

      gl.useProgram(splatProg.program);
      gl.bindVertexArray(vaoSplat);
      gl.uniform2f(splatProg.uniform('uSize'), logicalW, logicalH);
      gl.uniform1f(splatProg.uniform('uScale'), scale);
      gl.uniform1f(splatProg.uniform('uRotate'), baseRot);
      gl.uniform2f(
        splatProg.uniform('uFlip'),
        f.splatterFlipX ? -1 : 1,
        f.splatterFlipY ? -1 : 1
      );
      gl.uniform1f(splatProg.uniform('uAmount'), rippleAmount);
      gl.uniform1f(splatProg.uniform('uRadialBurst'), radialBurstPx);
      gl.uniform1f(splatProg.uniform('uOpacity'), opacity);
      gl.uniform1f(splatProg.uniform('uReveal'), reveal);
      gl.uniform1f(splatProg.uniform('uRevealMode'), revealMode);
      gl.uniform1f(splatProg.uniform('uSeed'), splashSeed);
      gl.uniform1f(splatProg.uniform('uHueRad'), filt.hueRad);
      gl.uniform1f(splatProg.uniform('uSat'), filt.sat);
      gl.uniform1f(splatProg.uniform('uBright'), filt.bright);
      gl.uniform1f(splatProg.uniform('uContrast'), filt.contrast);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const drawSplashOverlay2D = (dt: number) => {
      if (!splashCtx) return;
      splashCtx.clearRect(0, 0, splashW, splashH);
      if (crowns.length === 0 && droplets.length === 0) return;

      const cx = splashW * 0.5;
      const cy = splashH * 0.5;

      // 1. Expanding wet-paint impact crown rings
      let crownWrite = 0;
      for (let i = 0; i < crowns.length; i++) {
        const cr = crowns[i];
        cr.age += dt;
        if (cr.age >= cr.life) continue;
        const p = cr.age / cr.life;
        const ease = 1 - Math.pow(1 - p, 3);
        const rad = 18 + (cr.maxRadius - 18) * ease;
        const alpha = (1 - smoothstep(0.15, 1.0, p)) * 0.34;
        const lineW = Math.max(1.2, (1 - p) * 10);

        splashCtx.save();
        splashCtx.translate(cx, cy);
        splashCtx.rotate(cr.seed);
        splashCtx.globalAlpha = alpha;
        splashCtx.beginPath();

        const n = cr.lobes.length;
        for (let k = 0; k <= n; k++) {
          const ang = (k / n) * Math.PI * 2;
          const amp = cr.lobes[k % n];
          const r = rad * (0.72 + amp * 0.42);
          const x = Math.cos(ang) * r;
          const y = Math.sin(ang) * r;
          if (k === 0) splashCtx.moveTo(x, y);
          else {
            const prevAng = ((k - 0.5) / n) * Math.PI * 2;
            const prevAmp = (cr.lobes[(k - 1) % n] + amp) * 0.5;
            const pr = rad * (0.72 + prevAmp * 0.48);
            splashCtx.quadraticCurveTo(Math.cos(prevAng) * pr, Math.sin(prevAng) * pr, x, y);
          }
        }

        splashCtx.closePath();
        splashCtx.strokeStyle = cr.colorPrimary;
        splashCtx.lineWidth = lineW;
        splashCtx.stroke();

        splashCtx.strokeStyle = cr.colorHighlight;
        splashCtx.lineWidth = Math.max(0.8, lineW * 0.38);
        splashCtx.stroke();
        splashCtx.restore();

        crowns[crownWrite++] = cr;
      }
      crowns.length = crownWrite;

      // 2. Asymmetric acrylic splash droplets, whip streaks, and fine flecks
      let writeIdx = 0;
      for (let i = 0; i < droplets.length; i++) {
        const d = droplets[i];
        d.age += dt;
        if (d.age >= d.life) continue;

        let speed = Math.hypot(d.vx, d.vy);
        if (d.stickAge === null) {
          const drag = Math.exp(-d.dragRate * dt);
          d.vx *= drag;
          d.vy = d.vy * drag + d.gravity * dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          speed = Math.hypot(d.vx, d.vy);
          // Once a heavy blob loses momentum it lands softly on the paper before fading
          if (d.kind === 'blob' && speed < 34 && d.age > 0.14) {
            d.stickAge = d.age;
          }
        }

        const lifeRatio = d.age / d.life;
        const fadeStart = d.kind === 'blob' ? 0.56 : 0.4;
        const alpha = (1 - smoothstep(fadeStart, 1.0, lifeRatio)) * (d.kind === 'blob' ? 0.94 : 0.85);
        if (alpha <= 0.01) continue;

        const isStuck = d.stickAge !== null;
        const ang = Math.atan2(d.vy, d.vx);
        const stretchFactor = isStuck
          ? 1.06
          : 1 + Math.min(d.stretch, speed * 0.0072) * (1 - lifeRatio * 0.72);
        const rx = d.radius * stretchFactor;
        const ry = Math.max(1.0, d.radius * (isStuck ? 0.98 : 1 - 0.16 * lifeRatio));

        splashCtx.save();
        splashCtx.translate(d.x, d.y);
        splashCtx.rotate(ang);
        splashCtx.globalAlpha = alpha;

        // Tapered wet whip-streak tail behind flying splash blobs
        if (!isStuck && speed > 55 && lifeRatio < 0.68) {
          const tailLen = Math.min(54, speed * 0.074 * d.tailWeight);
          splashCtx.beginPath();
          splashCtx.moveTo(-tailLen, 0);
          splashCtx.quadraticCurveTo(-tailLen * 0.28, -ry * 0.9, 0, -ry * 0.72);
          splashCtx.lineTo(0, ry * 0.72);
          splashCtx.quadraticCurveTo(-tailLen * 0.28, ry * 0.9, -tailLen, 0);
          splashCtx.closePath();
          splashCtx.fillStyle = d.color;
          splashCtx.fill();
        }

        // Main glossy wet paint bead
        splashCtx.beginPath();
        splashCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        splashCtx.fillStyle = d.color;
        splashCtx.fill();

        // Crisp specular highlight catchlight
        if (d.radius >= 2.2) {
          splashCtx.beginPath();
          splashCtx.ellipse(rx * 0.22, -ry * 0.26, rx * 0.26, ry * 0.22, 0, 0, Math.PI * 2);
          splashCtx.fillStyle = 'rgba(255, 255, 255, 0.56)';
          splashCtx.fill();
        }

        splashCtx.restore();
        droplets[writeIdx++] = d;
      }

      droplets.length = writeIdx;
    };

    const tick = (nowMs: number) => {
      rafId = 0;
      if (disposed || !rippleEngine || !splatProg || !vaoSplat) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - prevMs) * 0.001));
      prevMs = nowMs;

      if (reducedMotionRef.current) {
        transT = 1;
        outIdx = null;
        popScale = 1;
        popRotate = 0;
        arrivalBurst = 0;
        droplets = [];
        crowns = [];
        rippleEngine.clear();
      } else {
        if (transT < 1) {
          transT = Math.min(1, transT + dt / SWITCH_DURATION_SEC);
          if (transT >= 1) outIdx = null;
        }
        const springDamp = 1 - Math.exp(-10.5 * dt);
        popScale += (1 - popScale) * springDamp;
        popRotate += (0 - popRotate) * springDamp;
        arrivalBurst *= Math.exp(-7.2 * dt);
        if (arrivalBurst < 0.004) arrivalBurst = 0;
      }

      const activeRipples = rippleEngine.updateFbo(nowMs);
      drawSplashOverlay2D(dt);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      const baseScale = 0.66 * popScale;
      const scaleFactor = rippleEngine.getScaleFactor();

      if (transT < 1 && outIdx !== null) {
        const easeOutCubic = 1 - Math.pow(1 - transT, 3);
        const revealProgress = 1 - Math.pow(1 - Math.min(1, transT * 1.15), 2.6);
        const splashPop = splashOvershoot(Math.min(1, transT * 1.16));
        const outOpacity = 1 - smoothstep(0.08, 0.56, transT);
        const inOpacity = smoothstep(0.0, 0.14, transT);
        const waveAmp = (1 - easeOutCubic) * 52 * scaleFactor;
        const burstPx = (1 - easeOutCubic) * 34 * scaleFactor;

        // Outgoing splatter separates outward and gets washed away by the impact
        drawSplatterPass(
          outIdx,
          baseScale * (1 + 0.2 * easeOutCubic),
          -transDir * 0.12 * easeOutCubic,
          outOpacity,
          waveAmp * 0.78,
          -burstPx * 1.05,
          clamp01(transT * 1.3),
          -1
        );

        // Incoming splatter erupts organically from the center along jagged splatter arms
        drawSplatterPass(
          curIdx,
          baseScale * (0.44 + 0.56 * splashPop),
          popRotate + transDir * 0.2 * (1 - easeOutCubic),
          inOpacity,
          waveAmp,
          burstPx,
          revealProgress * 1.15,
          1
        );
      } else if (arrivalBurst > 0.005) {
        // Welcome arrival splash pulse when landing from the Hero cover
        const pulseReveal = 1.15 - arrivalBurst * 0.82;
        const idleWave = arrivalBurst * 36 * scaleFactor;
        const idleBurst = arrivalBurst * 26 * scaleFactor;
        drawSplatterPass(curIdx, baseScale, popRotate, 1, idleWave, idleBurst, pulseReveal, 1);
      } else {
        drawSplatterPass(curIdx, baseScale, popRotate, 1, 0, 0, 1, 0);
      }

      gl.disable(gl.BLEND);

      const settlingPop = Math.abs(popScale - 1) > 0.0015 || Math.abs(popRotate) > 0.0015;
      const keepGoing =
        transT < 1 ||
        settlingPop ||
        arrivalBurst > 0.005 ||
        activeRipples > 0 ||
        droplets.length > 0 ||
        crowns.length > 0;

      if (keepGoing) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    tickFn = tick;
    window.addEventListener('resize', resize);
    resize();
    wakeLoop();

    return () => {
      disposed = true;
      tickFn = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);

      texByUrl.forEach((t) => gl.deleteTexture(t));
      if (splatProg) gl.deleteProgram(splatProg.program);
      if (vaoSplat) gl.deleteVertexArray(vaoSplat);
      rippleEngine?.dispose();
    };
  }, []);

  const activeFlavour = PAINT_FLAVOURS[activeIndex];

  return (
    <div
      ref={stageRef}
      className="burst-stage"
      role="img"
      aria-label={activeFlavour.burstAlt}
    >
      <canvas ref={glCanvasRef} className="burst-main-canvas" />
      <canvas ref={splashCanvasRef} className="burst-splash-canvas" aria-hidden="true" />
    </div>
  );
}
