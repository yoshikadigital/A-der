/**
 * Shared WebGL2 instanced polar-ripple FBO engine modeled on the liquid displacement
 * pipeline: additive instanced organic ripple stamps accumulate into a half-float FBO
 * (with RGBA8 fallback) at 60 fps with zero heap allocations inside frame loops.
 */

export interface RippleInstance {
  x: number;
  y: number;
  birthMs: number;
  angle: number;
  strength: number;
  lifeMs: number;
  growSec: number;
  fadeSec: number;
  startDiam: number;
  endDiam: number;
}

export interface CompiledProgram {
  program: WebGLProgram;
  uniform: (name: string) => WebGLUniformLocation | null;
}

export const RIPPLE_MAX = 140;

const VS_RIPPLE = `#version 300 es
in vec2 aQuad;
in vec4 aRect;
in float aStrength;
uniform vec2 uSize;
out vec2 vLocal;
out float vStrength;
void main() {
  vLocal = aQuad;
  vStrength = aStrength;
  float c = cos(aRect.w);
  float s = sin(aRect.w);
  vec2 pos = mat2(c, s, -s, c) * aQuad * aRect.z + aRect.xy;
  gl_Position = vec4(pos.x / max(uSize.x, 1.0) * 2.0 - 1.0, 1.0 - pos.y / max(uSize.y, 1.0) * 2.0, 0.0, 1.0);
}`;

const FS_RIPPLE = `#version 300 es
precision highp float;
in vec2 vLocal;
in float vStrength;
out vec4 oColor;
void main() {
  float r = length(vLocal);
  float a = atan(vLocal.y, vLocal.x);
  r *= 1.0 + 0.075 * sin(a * 3.0) + 0.05 * sin(a * 5.0 + 1.7);
  float ring = smoothstep(1.0, 0.46, r) * mix(0.45, 1.0, smoothstep(0.0, 0.54, r));
  oColor = vec4(ring * vStrength, 0.0, 0.0, 1.0);
}`;

function smoothWindow(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function compileGlProgram(
  gl: WebGL2RenderingContext,
  vsSource: string,
  fsSource: string
): CompiledProgram {
  const program = gl.createProgram();
  if (!program) throw new Error('Failed to create WebGL2 program');

  const shaders: WebGLShader[] = [];
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vsSource],
    [gl.FRAGMENT_SHADER, fsSource],
  ] as const) {
    const sh = gl.createShader(type);
    if (!sh) throw new Error('Failed to create WebGL2 shader');
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(sh) || 'Shader compile error';
      gl.deleteShader(sh);
      throw new Error(log);
    }
    gl.attachShader(program, sh);
    shaders.push(sh);
  }

  gl.bindAttribLocation(program, 0, 'aQuad');
  gl.linkProgram(program);
  shaders.forEach((sh) => gl.deleteShader(sh));

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) || 'Program link error');
  }

  const cache = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    uniform: (name: string) => {
      if (cache.has(name)) return cache.get(name) ?? null;
      const loc = gl.getUniformLocation(program, name);
      cache.set(name, loc);
      return loc;
    },
  };
}

export function createLiquidRippleField(gl: WebGL2RenderingContext) {
  const hasHalfFloat = Boolean(
    gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
  );

  const rippleProg = compileGlProgram(gl, VS_RIPPLE, FS_RIPPLE);

  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const vaoRipple = gl.createVertexArray();
  gl.bindVertexArray(vaoRipple);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const instanceData = new Float32Array(RIPPLE_MAX * 5);
  const instanceBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuf);
  gl.bufferData(gl.ARRAY_BUFFER, instanceData.byteLength, gl.DYNAMIC_DRAW);

  const aRect = gl.getAttribLocation(rippleProg.program, 'aRect');
  const aStrength = gl.getAttribLocation(rippleProg.program, 'aStrength');
  if (aRect >= 0) {
    gl.enableVertexAttribArray(aRect);
    gl.vertexAttribPointer(aRect, 4, gl.FLOAT, false, 20, 0);
    gl.vertexAttribDivisor(aRect, 1);
  }
  if (aStrength >= 0) {
    gl.enableVertexAttribArray(aStrength);
    gl.vertexAttribPointer(aStrength, 1, gl.FLOAT, false, 20, 16);
    gl.vertexAttribDivisor(aStrength, 1);
  }

  const fieldTex = gl.createTexture();
  const fbo = gl.createFramebuffer();
  let fboW = 1;
  let fboH = 1;
  let logicalW = 1;
  let logicalH = 1;
  let scaleFactor = 1;
  let ripples: RippleInstance[] = [];
  let spinAngle = 0;

  const resize = (w: number, h: number) => {
    logicalW = Math.max(1, w);
    logicalH = Math.max(1, h);
    fboW = Math.max(2, Math.ceil(logicalW * 0.5));
    fboH = Math.max(2, Math.ceil(logicalH * 0.5));
    scaleFactor = Math.min(1.65, Math.max(0.55, Math.min(logicalW, logicalH) / 560));

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, fieldTex);
    if (hasHalfFloat) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, fboW, fboH, 0, gl.RGBA, gl.HALF_FLOAT, null);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, fboW, fboH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fieldTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    gl.useProgram(rippleProg.program);
    gl.uniform2f(rippleProg.uniform('uSize'), logicalW, logicalH);
  };

  const spawn = (
    x: number,
    y: number,
    nowMs: number,
    opts?: {
      strength?: number;
      lifeMs?: number;
      growSec?: number;
      fadeSec?: number;
      startDiam?: number;
      endDiam?: number;
    }
  ) => {
    spinAngle += 2.35;
    if (ripples.length >= RIPPLE_MAX) ripples.shift();
    ripples.push({
      x,
      y,
      birthMs: nowMs,
      angle: spinAngle,
      strength: opts?.strength ?? 0.56,
      lifeMs: opts?.lifeMs ?? 2100,
      growSec: opts?.growSec ?? 0.72,
      fadeSec: opts?.fadeSec ?? 0.36,
      startDiam: opts?.startDiam ?? 120,
      endDiam: opts?.endDiam ?? 420,
    });
  };

  const clear = () => {
    ripples = [];
  };

  const updateFbo = (nowMs: number): number => {
    let writeIdx = 0;
    for (let i = 0; i < ripples.length; i++) {
      const r = ripples[i];
      const ageMs = nowMs - r.birthMs;
      if (ageMs >= r.lifeMs) continue;
      if (writeIdx !== i) ripples[writeIdx] = r;

      const t = Math.max(0, ageMs) * 0.001;
      const lifeSec = r.lifeMs * 0.001;
      const radius =
        ((r.endDiam - (r.endDiam - r.startDiam) * Math.exp(-t / r.growSec)) * 0.5) * scaleFactor;
      const strength =
        Math.exp(-t / r.fadeSec) * (1 - smoothWindow(lifeSec - 0.55, lifeSec, t)) * r.strength;

      const base = writeIdx * 5;
      instanceData[base] = r.x;
      instanceData[base + 1] = r.y;
      instanceData[base + 2] = radius;
      instanceData[base + 3] = r.angle + t * 0.55;
      instanceData[base + 4] = strength;
      writeIdx++;
    }
    ripples.length = writeIdx;

    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, fboW, fboH);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    if (writeIdx > 0) {
      gl.useProgram(rippleProg.program);
      gl.bindVertexArray(vaoRipple);
      gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, instanceData.subarray(0, writeIdx * 5));
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, writeIdx);
      gl.disable(gl.BLEND);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return writeIdx;
  };

  const bindFieldTexture = (unitIndex = 0) => {
    gl.activeTexture(gl.TEXTURE0 + unitIndex);
    gl.bindTexture(gl.TEXTURE_2D, fieldTex);
  };

  const dispose = () => {
    gl.deleteProgram(rippleProg.program);
    gl.deleteBuffer(quadBuf);
    gl.deleteBuffer(instanceBuf);
    gl.deleteVertexArray(vaoRipple);
    gl.deleteTexture(fieldTex);
    gl.deleteFramebuffer(fbo);
  };

  return {
    quadBuf,
    resize,
    spawn,
    clear,
    updateFbo,
    bindFieldTexture,
    dispose,
    getScaleFactor: () => scaleFactor,
  };
}
