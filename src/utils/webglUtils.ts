import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface RendererCapability {
  isSoftwareGl: boolean;
  maxDpr: number;
}

/**
 * Inspects WebGL renderer info so headless SwiftShader/llvmpipe environments
 * gracefully dial back heavy multi-pass work while hardware GPUs run full crispness.
 */
export function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): RendererCapability {
  try {
    const gl = renderer.getContext();
    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const unmasked = debugExt
      ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(unmasked);
    return {
      isSoftwareGl,
      maxDpr: isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    };
  } catch {
    return {
      isSoftwareGl: false,
      maxDpr: Math.min(window.devicePixelRatio || 1, 2),
    };
  }
}

/**
 * Generates an indoor studio PMREM environment texture for hyper-glossy clearcoat
 * specular reflections on wet 3D paint surfaces.
 */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new RoomEnvironment();
  const rt = pmrem.fromScene(envScene, 0.04);
  envScene.dispose();
  pmrem.dispose();
  return rt.texture;
}

/**
 * Deterministic seeded PRNG (Mulberry32) so each of the 16 pigments keeps a distinct,
 * reproducible sculptural 3D splash silhouette and droplet cloud.
 */
export function createSeededRng(seed: number): () => number {
  let a = (seed + 0x6d2b79f5) | 0;
  return () => {
    a = Math.imul(a ^ (a >>> 15), 1 | a);
    a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  };
}
