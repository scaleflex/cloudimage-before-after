/**
 * Maps the slider position (a percentage of the container) to a point on the
 * photo and back. Used to keep the divider on the same photo point when the
 * layout changes in a way that moves the photo under it — e.g. fullscreen
 * switches object-fit from `cover` to `contain` and adds letterbox bars.
 *
 * All values are along the slider axis (x for horizontal, y for vertical) and
 * untransformed (layout px); zoom/pan are applied explicitly so that the
 * result does not depend on an in-flight CSS transition.
 */
export interface AnchorGeometry {
  /** Container size along the axis. */
  containerSize: number;
  /** Viewport start inside the container. */
  viewportOffset: number;
  /** Image element box start inside the viewport. */
  imageOffset: number;
  /** Image element box size along the axis / across it. */
  boxMain: number;
  boxCross: number;
  /** Intrinsic image size along the axis / across it. */
  naturalMain: number;
  naturalCross: number;
  objectFit: string;
  /** object-position component along the axis, as written in CSS (e.g. "50%", "10px", "left"). */
  objectPosition: string;
  zoom: number;
  /** Pan offset along the axis (px, <= 0). */
  pan: number;
}

const KEYWORD_FRACTION: Record<string, number> = {
  left: 0, top: 0, center: 0.5, right: 1, bottom: 1,
};

/** Start and size of the rendered photo inside the image element box. */
function contentRect(g: AnchorGeometry): { start: number; size: number } {
  const { boxMain, boxCross, naturalMain, naturalCross } = g;
  let size: number;

  switch (g.objectFit) {
    case 'contain':
      size = naturalMain * Math.min(boxMain / naturalMain, boxCross / naturalCross);
      break;
    case 'cover':
      size = naturalMain * Math.max(boxMain / naturalMain, boxCross / naturalCross);
      break;
    case 'none':
      size = naturalMain;
      break;
    case 'scale-down':
      size = naturalMain * Math.min(1, boxMain / naturalMain, boxCross / naturalCross);
      break;
    default: // 'fill'
      return { start: 0, size: boxMain };
  }

  const free = boxMain - size;
  const start = resolvePosition(g.objectPosition.trim(), free);
  return { start: Number.isFinite(start) ? start : free / 2, size };
}

/**
 * One object-position component → offset in px. Handles keywords, `%`, `px` and
 * the computed `calc(P% ± Npx)` form browsers return for e.g. `right 10px`.
 */
function resolvePosition(pos: string, free: number): number {
  if (Object.prototype.hasOwnProperty.call(KEYWORD_FRACTION, pos)) return free * KEYWORD_FRACTION[pos];
  const calc = pos.match(/^calc\((.*)\)$/i);
  // "a + -b" → "a-b", so every term carries exactly one sign
  const expr = (calc ? calc[1] : pos).replace(/\s+/g, '').replace(/\+-|-\+/g, '-').replace(/--/g, '+');
  const terms = expr.match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(?:%|px)/gi);
  if (!terms || terms.join('') !== expr) return NaN;
  return terms.reduce((sum, t) => sum + (t.endsWith('%') ? free * (parseFloat(t) / 100) : parseFloat(t)), 0);
}

/**
 * Computed `object-position` → [x, y] components. Splits on top-level spaces
 * only, so `calc(100% - 10px) 0%` stays two components.
 */
export function splitObjectPosition(value: string | undefined): [string, string] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of (value || '').trim()) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (/\s/.test(ch) && depth === 0) {
      if (current) parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  const x = parts[0] ?? '50%';
  return [x, parts[1] ?? x];
}

export function isUsableGeometry(g: AnchorGeometry): boolean {
  return g.containerSize > 0 && g.boxMain > 0 && g.boxCross > 0
    && g.naturalMain > 0 && g.naturalCross > 0 && g.zoom > 0;
}

/** Slider position (0–100, % of container) → photo fraction (0–1, may fall outside on letterbox bars). */
export function positionToImageFraction(position: number, g: AnchorGeometry): number {
  const { start, size } = contentRect(g);
  const screen = (position / 100) * g.containerSize - g.viewportOffset;
  const local = (screen - g.pan) / g.zoom;
  return (local - g.imageOffset - start) / size;
}

/** Photo fraction (0–1) → slider position (% of container, unclamped). */
export function imageFractionToPosition(fraction: number, g: AnchorGeometry): number {
  const { start, size } = contentRect(g);
  const local = g.imageOffset + start + fraction * size;
  const screen = g.viewportOffset + g.pan + g.zoom * local;
  return (screen / g.containerSize) * 100;
}
