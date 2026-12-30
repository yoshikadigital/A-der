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
  age: number;
  life: number;
  stretch: number;
  tailWeight: number;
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

// Snappy elastic splash curve: shoots quickly to ~1.10 overshoot, settles smoothly to 1.0
function splashOvershoot(t: number): number {
  const c1 = 1.95;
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
  float ang = ripple * 6.2831853;
  vec2 px = vUv * uSize;
  vec2 toCenter = px - uSize * 0.5;
  float distNorm = length(toCenter) / max(min(uSize.x, uSize.y) * 0.5, 1.0);
  vec2 radialDir = length(toCenter) > 0.001 ? normalize(toCenter) : vec2(0.0);

  // Combine polar liquid displacement + directional splash burst
  vec2 dispPx = px + vec2(sin(ang), cos(ang)) * ripple * uAmount
    - radialDir * (uRadialBurst * smoothstep(0.05, 0.95, distNorm));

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
  rgb = clamp(rgb, 0.0, 1.0);

  vec2 edge = smoothstep(0.01, 0.07, texUv) * (1.0 - smoothstep(0.93, 0.99, texUv));
  alpha *= edge.x * edge.y * uOpacity;

  oColor = vec4(rgb * alpha, alpha);
}`;

const SWITCH_DURATION_SEC = 0.64;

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

    const wakeLoop = () => {
      if (disposed || rafId !== 0) return;
      prevMs = performance.now();
      rafId = window.requestAnimationFrame(tick);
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

    // Dual-splatter wet splash switching state (strictly zero cursor tracking)
    let curIdx = activeIndexRef.current;
    let outIdx: number | null = null;
    let transT = 1;
    let transDir = 1;
    let popScale = 1;
    let popRotate = 0;
    let arrivalBurst = 0;
    let droplets: SplashDroplet[] = [];

    const spawnLiquidSplash = (flavourIdx: number, count: number, powerScale: number, dirBias: number) => {
      const f = PAINT_FLAVOURS[flavourIdx];
      if (!f) return;
      const palette = [f.tubeAccentHex, f.paintGrad[0], f.paintGrad[1], f.tubeBodyHex, f.paintGrad[2]];
      const minDim = Math.min(logicalW, logicalH);
      const speedBase = minDim * 0.62 * powerScale;
      const cx = splashW * 0.5;
      const cy = splashH * 0.5;

      for (let i = 0; i < count; i++) {
        // Cluster slightly more forcefully with directional spray energy
        const baseAngle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.34 + dirBias * 0.18;
        const speed = speedBase * (0.45 + Math.random() * 0.85);
        const startDist = minDim * (0.04 + Math.random() * 0.08);
        const r = (2.2 + Math.random() * 6.4) * Math.max(0.7, minDim / 520);

        droplets.push({
          x: cx + Math.cos(baseAngle) * startDist,
          y: cy + Math.sin(baseAngle) * startDist,
          vx: Math.cos(baseAngle) * speed,
          vy: Math.sin(baseAngle) * speed,
          radius: r,
          color: palette[i % palette.length],
          age: 0,
          life: 0.42 + Math.random() * 0.34,
          stretch: 1.5 + Math.random() * 2.4,
          tailWeight: 0.55 + Math.random() * 0.75,
        });
      }
    };

    const spawnSplashRipples = (nowMs: number, intensity = 1) => {
      if (!rippleEngine) return;
      const cx = logicalW * 0.5;
      const cy = logicalH * 0.5;
      const offsetRad = Math.min(logicalW, logicalH) * 0.1;

      // Center impact shockwave
      rippleEngine.spawn(cx, cy, nowMs, {
        strength: 1.15 * intensity,
        lifeMs: 820,
        growSec: 0.24,
        fadeSec: 0.22,
        startDiam: 38,
        endDiam: 540,
      });

      // Five asymmetric outer splash lobes
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
        const dist = offsetRad * (0.7 + Math.random() * 0.75);
        rippleEngine.spawn(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, nowMs + i * 18, {
          strength: (0.68 + Math.random() * 0.26) * intensity,
          lifeMs: 740,
          growSec: 0.28,
          fadeSec: 0.24,
          startDiam: 26,
          endDiam: 340,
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

      splashW = Math.max(1, splashCanvas.clientWidth || Math.round(logicalW * 1.32));
      splashH = Math.max(1, splashCanvas.clientHeight || Math.round(logicalH * 1.32));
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
        rippleEngine?.clear();
        wakeLoop();
        return;
      }

      if (nextIdx !== curIdx) {
        outIdx = curIdx;
        curIdx = nextIdx;
        transT = 0;
        transDir = dir || 1;
        popScale = 1.12;
        popRotate = transDir * 0.08;
        if (droplets.length > 36) droplets = droplets.slice(-36);
        spawnSplashRipples(performance.now(), 1);
        spawnLiquidSplash(nextIdx, 28, 1.0, transDir);
        wakeLoop();
      }
    };

    onPulseRef.current = () => {
      if (reducedMotionRef.current) return;
      popScale = 1.16;
      popRotate = 0.06;
      arrivalBurst = 1;
      spawnSplashRipples(performance.now(), 0.78);
      spawnLiquidSplash(curIdx, 20, 0.8, 0);
      wakeLoop();
    };

    window.addEventListener('resize', resize);
    resize();

    const drawSplatterPass = (
      flavourIdx: number,
      scale: number,
      extraRot: number,
      opacity: number,
      rippleAmount: number,
      radialBurstPx: number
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
      gl.uniform1f(splatProg.uniform('uHueRad'), filt.hueRad);
      gl.uniform1f(splatProg.uniform('uSat'), filt.sat);
      gl.uniform1f(splatProg.uniform('uBright'), filt.bright);
      gl.uniform1f(splatProg.uniform('uContrast'), filt.contrast);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const drawDroplets2D = (dt: number) => {
      if (!splashCtx) return;
      splashCtx.clearRect(0, 0, splashW, splashH);
      if (droplets.length === 0) return;

      const drag = Math.exp(-5.4 * dt);
      let writeIdx = 0;

      for (let i = 0; i < droplets.length; i++) {
        const d = droplets[i];
        d.age += dt;
        if (d.age >= d.life) continue;

        d.vx *= drag;
        d.vy *= drag;
        d.x += d.vx * dt;
        d.y += d.vy * dt;

        const lifeRatio = d.age / d.life;
        const alpha = (1 - smoothstep(0.45, 1.0, lifeRatio)) * 0.92;
        if (alpha <= 0.01) continue;

        const speed = Math.hypot(d.vx, d.vy);
        const ang = Math.atan2(d.vy, d.vx);
        const stretchFactor = 1 + Math.min(d.stretch, speed * 0.0065) * (1 - lifeRatio * 0.7);
        const rx = d.radius * stretchFactor;
        const ry = Math.max(1.2, d.radius * (1 - 0.22 * lifeRatio));

        splashCtx.save();
        splashCtx.translate(d.x, d.y);
        splashCtx.rotate(ang);
        splashCtx.globalAlpha = alpha;

        // Tapered wet splash streak behind flying droplet
        if (speed > 45 && lifeRatio < 0.72) {
          const tailLen = Math.min(48, speed * 0.068 * d.tailWeight);
          splashCtx.beginPath();
          splashCtx.moveTo(-tailLen, 0);
          splashCtx.quadraticCurveTo(-tailLen * 0.3, -ry * 0.85, 0, -ry * 0.75);
          splashCtx.lineTo(0, ry * 0.75);
          splashCtx.quadraticCurveTo(-tailLen * 0.3, ry * 0.85, -tailLen, 0);
          splashCtx.closePath();
          splashCtx.fillStyle = d.color;
          splashCtx.fill();
        }

        // Main glossy paint droplet
        splashCtx.beginPath();
        splashCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        splashCtx.fillStyle = d.color;
        splashCtx.fill();

        // Tiny specular highlight dot
        splashCtx.beginPath();
        splashCtx.ellipse(rx * 0.24, -ry * 0.28, rx * 0.28, ry * 0.24, 0, 0, Math.PI * 2);
        splashCtx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        splashCtx.fill();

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
        rippleEngine.clear();
      } else {
        if (transT < 1) {
          transT = Math.min(1, transT + dt / SWITCH_DURATION_SEC);
          if (transT >= 1) outIdx = null;
        }
        const springDamp = 1 - Math.exp(-10.5 * dt);
        popScale += (1 - popScale) * springDamp;
        popRotate += (0 - popRotate) * springDamp;
        arrivalBurst *= Math.exp(-7.5 * dt);
        if (arrivalBurst < 0.004) arrivalBurst = 0;
      }

      const activeRipples = rippleEngine.updateFbo(nowMs);
      drawDroplets2D(dt);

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
        const splashPop = splashOvershoot(Math.min(1, transT * 1.18));
        const outOpacity = 1 - smoothstep(0.0, 0.44, transT);
        const inOpacity = smoothstep(0.04, 0.54, transT);
        const waveAmp = (1 - easeOutCubic) * 46 * scaleFactor;
        const burstPx = (1 - easeOutCubic) * 28 * scaleFactor;

        // Outgoing splatter gets splashed outward and dissolves quickly
        drawSplatterPass(
          outIdx,
          baseScale * (1 + 0.24 * easeOutCubic),
          -transDir * 0.16 * easeOutCubic,
          outOpacity,
          waveAmp * 0.85,
          -burstPx * 0.9
        );

        // Incoming splatter slams in with elastic splash overshoot & liquid radial dispersion
        drawSplatterPass(
          curIdx,
          baseScale * (0.28 + 0.72 * splashPop),
          popRotate + transDir * 0.26 * (1 - easeOutCubic),
          inOpacity,
          waveAmp,
          burstPx
        );
      } else {
        const idleWave = arrivalBurst * 30 * scaleFactor;
        const idleBurst = arrivalBurst * 22 * scaleFactor;
        drawSplatterPass(curIdx, baseScale, popRotate, 1, idleWave, idleBurst);
      }

      gl.disable(gl.BLEND);

      const settlingPop = Math.abs(popScale - 1) > 0.0015 || Math.abs(popRotate) > 0.0015;
      const keepGoing =
        transT < 1 ||
        settlingPop ||
        arrivalBurst > 0.005 ||
        activeRipples > 0 ||
        droplets.length > 0;

      if (keepGoing) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    wakeLoop();

    return () => {
      disposed = true;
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
