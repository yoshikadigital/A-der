export interface SplitPiece {
  canvas: HTMLCanvasElement;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
  dxPct: number;
  dyPct: number;
  distRatio: number;
  index: number;
}

export interface SplitBurstResult {
  mainCanvas: HTMLCanvasElement;
  pieces: SplitPiece[];
}

export interface SplatterTransform {
  filter?: string;
  rotateDeg?: number;
  flipX?: boolean;
  flipY?: boolean;
}

const cache = new Map<string, Promise<SplitBurstResult>>();

/**
 * Loads a white-background paint splatter image, applies an optional pigment
 * transform (rotate / flip / hue-saturate-brightness) cleanly while preserving
 * pure white margins, strips the outer background via edge-seeded flood-fill,
 * and splits detached flying droplets into floating canvases so they radiate
 * dynamically over the painted hero lettering.
 */
export function splitBurstImage(
  url: string,
  transform?: SplatterTransform
): Promise<SplitBurstResult> {
  const key = `${url}|${transform?.filter ?? 'none'}|${transform?.rotateDeg ?? 0}|${transform?.flipX ? 1 : 0}|${transform?.flipY ? 1 : 0}`;
  const existing = cache.get(key);
  if (existing) return existing;

  const task = new Promise<SplitBurstResult>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        resolve(processImage(img, transform));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = (err) => reject(err);
    img.src = url;
  });

  cache.set(key, task);
  return task;
}

function processImage(
  img: HTMLImageElement,
  transform?: SplatterTransform
): SplitBurstResult {
  const SIZE = 700;
  const work = document.createElement('canvas');
  work.width = SIZE;
  work.height = SIZE;
  const wCtx = work.getContext('2d', { willReadFrequently: true })!;

  // Start with pure white so rotated corners stay uniform white for BFS keying
  wCtx.fillStyle = '#ffffff';
  wCtx.fillRect(0, 0, SIZE, SIZE);

  wCtx.save();
  if (transform?.filter && transform.filter !== 'none') {
    wCtx.filter = transform.filter;
  }
  wCtx.translate(SIZE / 2, SIZE / 2);
  if (transform?.rotateDeg) {
    wCtx.rotate((transform.rotateDeg * Math.PI) / 180);
  }
  wCtx.scale(transform?.flipX ? -1 : 1, transform?.flipY ? -1 : 1);
  // Fit slightly inside so radial splatter arms don't clip when rotated
  const drawScale = transform?.rotateDeg ? 0.94 : 1.0;
  const drawSize = SIZE * drawScale;
  wCtx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
  wCtx.restore();

  const imgData = wCtx.getImageData(0, 0, SIZE, SIZE);
  const d = imgData.data;
  const total = SIZE * SIZE;

  // 1. Edge-seeded BFS flood-fill to mark uniform pure-white/near-white background
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const isBgCandidate = (idx: number): boolean => {
    const p = idx * 4;
    const r = d[p];
    const g = d[p + 1];
    const b = d[p + 2];
    const max = r > g ? (r > b ? r : b) : g > b ? g : b;
    const min = r < g ? (r < b ? r : b) : g < b ? g : b;
    return min >= 224 && max - min <= 22;
  };

  const enqueue = (idx: number) => {
    if (isBg[idx]) return;
    if (isBgCandidate(idx)) {
      isBg[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < SIZE; x++) {
    enqueue(x);
    enqueue((SIZE - 1) * SIZE + x);
  }
  for (let y = 0; y < SIZE; y++) {
    enqueue(y * SIZE);
    enqueue(y * SIZE + (SIZE - 1));
  }

  while (qHead < qTail) {
    const idx = queue[qHead++];
    const x = idx % SIZE;
    const y = (idx - x) / SIZE;
    if (x > 0) enqueue(idx - 1);
    if (x < SIZE - 1) enqueue(idx + 1);
    if (y > 0) enqueue(idx - SIZE);
    if (y < SIZE - 1) enqueue(idx + SIZE);
  }

  // Zero alpha on background and softly feather fringe to kill any white halo
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    if (isBg[i]) {
      d[p + 3] = 0;
    } else {
      const r = d[p];
      const g = d[p + 1];
      const b = d[p + 2];
      const min = r < g ? (r < b ? r : b) : g < b ? g : b;
      const max = r > g ? (r > b ? r : b) : g > b ? g : b;
      if (min > 200 && max - min < 28) {
        const x = i % SIZE;
        const y = (i - x) / SIZE;
        const touchesBg =
          (x > 0 && isBg[i - 1]) ||
          (x < SIZE - 1 && isBg[i + 1]) ||
          (y > 0 && isBg[i - SIZE]) ||
          (y < SIZE - 1 && isBg[i + SIZE]);
        if (touchesBg) {
          d[p + 3] = Math.round(Math.max(0, Math.min(255, ((242 - min) / 42) * 255)));
        }
      }
    }
  }

  // 2. Label 4-neighbour connected opaque regions (alpha >= 36)
  const labels = new Int32Array(total);
  const compSizes: number[] = [0];
  const compBoxes: Array<{ minX: number; minY: number; maxX: number; maxY: number }> = [
    { minX: 0, minY: 0, maxX: 0, maxY: 0 },
  ];
  let nextLabel = 1;

  for (let i = 0; i < total; i++) {
    if (labels[i] !== 0 || d[i * 4 + 3] < 36) continue;

    const label = nextLabel++;
    let size = 0;
    let minX = SIZE;
    let minY = SIZE;
    let maxX = 0;
    let maxY = 0;

    qHead = 0;
    qTail = 0;
    labels[i] = label;
    queue[qTail++] = i;

    while (qHead < qTail) {
      const idx = queue[qHead++];
      size++;
      const x = idx % SIZE;
      const y = (idx - x) / SIZE;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      if (x > 0 && labels[idx - 1] === 0 && d[(idx - 1) * 4 + 3] >= 36) {
        labels[idx - 1] = label;
        queue[qTail++] = idx - 1;
      }
      if (x < SIZE - 1 && labels[idx + 1] === 0 && d[(idx + 1) * 4 + 3] >= 36) {
        labels[idx + 1] = label;
        queue[qTail++] = idx + 1;
      }
      if (y > 0 && labels[idx - SIZE] === 0 && d[(idx - SIZE) * 4 + 3] >= 36) {
        labels[idx - SIZE] = label;
        queue[qTail++] = idx - SIZE;
      }
      if (y < SIZE - 1 && labels[idx + SIZE] === 0 && d[(idx + SIZE) * 4 + 3] >= 36) {
        labels[idx + SIZE] = label;
        queue[qTail++] = idx + SIZE;
      }
    }

    compSizes.push(size);
    compBoxes.push({ minX, minY, maxX, maxY });
  }

  // Assign soft edge pixels to adjacent label
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 1; y < SIZE - 1; y++) {
      for (let x = 1; x < SIZE - 1; x++) {
        const idx = y * SIZE + x;
        if (labels[idx] !== 0 || d[idx * 4 + 3] === 0) continue;
        const n =
          labels[idx - 1] ||
          labels[idx + 1] ||
          labels[idx - SIZE] ||
          labels[idx + SIZE];
        if (n) labels[idx] = n;
      }
    }
  }

  // Identify main splatter pool (largest + any huge lobe >= 3.5% of image)
  let maxArea = 0;
  let maxLabel = 1;
  for (let l = 1; l < nextLabel; l++) {
    if (compSizes[l] > maxArea) {
      maxArea = compSizes[l];
      maxLabel = l;
    }
  }

  const isMainLabel = new Uint8Array(nextLabel);
  isMainLabel[maxLabel] = 1;
  for (let l = 1; l < nextLabel; l++) {
    if (compSizes[l] >= total * 0.035) {
      isMainLabel[l] = 1;
    }
  }

  const mainCanvas = document.createElement('canvas');
  mainCanvas.width = SIZE;
  mainCanvas.height = SIZE;
  const mainCtx = mainCanvas.getContext('2d')!;
  const mainData = mainCtx.createImageData(SIZE, SIZE);
  const md = mainData.data;

  // Keep tiny mist specks directly inside mainCanvas so nothing gets dropped,
  // while pulling the top 34 larger flying droplets into animated floating canvases!
  const minPiecePixels = Math.max(18, Math.floor(total * 0.00011));
  const candidateLabels: number[] = [];
  for (let l = 1; l < nextLabel; l++) {
    if (!isMainLabel[l] && compSizes[l] >= minPiecePixels) {
      candidateLabels.push(l);
    }
  }
  candidateLabels.sort((a, b) => compSizes[b] - compSizes[a]);
  const floatingSet = new Set(candidateLabels.slice(0, 34));

  for (let i = 0; i < total; i++) {
    const lbl = labels[i];
    if (lbl && (isMainLabel[lbl] || !floatingSet.has(lbl))) {
      const p = i * 4;
      md[p] = d[p];
      md[p + 1] = d[p + 1];
      md[p + 2] = d[p + 2];
      md[p + 3] = d[p + 3];
    }
  }
  mainCtx.putImageData(mainData, 0, 0);

  const selectedLabels = candidateLabels.slice(0, 34);
  const pieces: SplitPiece[] = [];
  let maxDist = 1;

  const rawPieces = selectedLabels.map((lbl, idx) => {
    const box = compBoxes[lbl];
    const pad = 3;
    const minX = Math.max(0, box.minX - pad);
    const minY = Math.max(0, box.minY - pad);
    const maxX = Math.min(SIZE - 1, box.maxX + pad);
    const maxY = Math.min(SIZE - 1, box.maxY + pad);
    const w = maxX - minX + 1;
    const h = maxY - minY + 1;

    const pCanvas = document.createElement('canvas');
    pCanvas.width = w;
    pCanvas.height = h;
    const pCtx = pCanvas.getContext('2d')!;
    const pData = pCtx.createImageData(w, h);
    const pd = pData.data;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const srcIdx = (minY + y) * SIZE + (minX + x);
        if (labels[srcIdx] === lbl) {
          const sp = srcIdx * 4;
          const dp = (y * w + x) * 4;
          pd[dp] = d[sp];
          pd[dp + 1] = d[sp + 1];
          pd[dp + 2] = d[sp + 2];
          pd[dp + 3] = d[sp + 3];
        }
      }
    }
    pCtx.putImageData(pData, 0, 0);

    const cx = minX + w / 2;
    const cy = minY + h / 2;
    const dxPct = ((cx - SIZE / 2) / SIZE) * 100;
    const dyPct = ((cy - SIZE / 2) / SIZE) * 100;
    const dist = Math.hypot(dxPct, dyPct);
    if (dist > maxDist) maxDist = dist;

    return {
      canvas: pCanvas,
      leftPct: (minX / SIZE) * 100,
      topPct: (minY / SIZE) * 100,
      widthPct: (w / SIZE) * 100,
      heightPct: (h / SIZE) * 100,
      dxPct,
      dyPct,
      dist,
      index: idx,
    };
  });

  for (const rp of rawPieces) {
    pieces.push({
      canvas: rp.canvas,
      leftPct: rp.leftPct,
      topPct: rp.topPct,
      widthPct: rp.widthPct,
      heightPct: rp.heightPct,
      dxPct: rp.dxPct,
      dyPct: rp.dyPct,
      distRatio: rp.dist / maxDist,
      index: rp.index,
    });
  }

  return { mainCanvas, pieces };
}
