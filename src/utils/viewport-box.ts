/**
 * Untransformed box of the viewport (the zoomed photo) inside the container.
 * Normally it fills the container; in fullscreen it is centred and can be
 * smaller (wide photos, portrait photos, portrait screens), so zoom and the
 * clip edge are computed against this box, not the container.
 */
export interface ViewportBox {
  width: number;
  height: number;
  /** Offset inside the container's padding box. */
  x: number;
  y: number;
  containerWidth: number;
  containerHeight: number;
}

/** Transform currently rendered on the viewport (`translate(panX, panY) scale(zoom)`, origin 0 0). */
export interface RenderedTransform {
  zoom: number;
  panX: number;
  panY: number;
}

const IDENTITY: RenderedTransform = { zoom: 1, panX: 0, panY: 0 };

/** Sub-pixel tolerance for "same size / no offset" comparisons. */
const EPSILON = 0.5;

/**
 * Screen px per layout px of the container: not 1 when an ancestor is scaled
 * (`transform: scale()`, e.g. a modal's opening animation, or CSS `zoom`).
 * Near-1 values are treated as 1, so rounding of offsetWidth does not cost
 * sub-pixel precision.
 */
export function getLayoutScale(container: HTMLElement, rect = container.getBoundingClientRect()): { x: number; y: number } {
  const sx = container.offsetWidth > 0 && rect.width > 0 ? rect.width / container.offsetWidth : 1;
  const sy = container.offsetHeight > 0 && rect.height > 0 ? rect.height / container.offsetHeight : 1;
  return { x: Math.abs(sx - 1) < 0.01 ? 1 : sx, y: Math.abs(sy - 1) < 0.01 ? 1 : sy };
}

/**
 * Layout reads — call on resize, not per frame. Uses the rendered rects with the
 * transform (and any ancestor scale) taken out, so values are layout px with
 * sub-pixel precision (offset* values are rounded to whole pixels).
 */
export function measureViewportBox(
  viewport: HTMLElement,
  container: HTMLElement,
  rendered: RenderedTransform = IDENTITY,
): ViewportBox {
  const cRect = container.getBoundingClientRect();
  const scale = getLayoutScale(container, cRect);
  // Padding box: the rect minus borders (and a scrollbar, if any)
  const frameX = container.offsetWidth ? container.offsetWidth - container.clientWidth : 0;
  const frameY = container.offsetHeight ? container.offsetHeight - container.clientHeight : 0;
  const containerWidth = cRect.width / scale.x - frameX || container.clientWidth;
  const containerHeight = cRect.height / scale.y - frameY || container.clientHeight;
  const borderLeft = container.clientLeft || 0;
  const borderTop = container.clientTop || 0;

  const vRect = viewport.getBoundingClientRect();
  if (vRect.width > 0 && vRect.height > 0 && rendered.zoom > 0) {
    return {
      width: vRect.width / scale.x / rendered.zoom,
      height: vRect.height / scale.y / rendered.zoom,
      x: (vRect.left - cRect.left) / scale.x - borderLeft - rendered.panX,
      y: (vRect.top - cRect.top) / scale.y - borderTop - rendered.panY,
      containerWidth,
      containerHeight,
    };
  }
  // No rects (e.g. no layout engine): fall back to the rounded offset* values
  if (viewport.offsetWidth > 0 && viewport.offsetHeight > 0) {
    // Sum along the offsetParent chain (the frame around the viewport is positioned)
    let x = 0;
    let y = 0;
    for (let node: HTMLElement | null = viewport; node && node !== container; node = node.offsetParent as HTMLElement | null) {
      x += node.offsetLeft;
      y += node.offsetTop;
    }
    return {
      width: viewport.offsetWidth,
      height: viewport.offsetHeight,
      x,
      y,
      containerWidth,
      containerHeight,
    };
  }
  // Viewport not laid out yet: it fills the container
  return { width: containerWidth, height: containerHeight, x: 0, y: 0, containerWidth, containerHeight };
}

/**
 * Untransformed layout size of an element inside the zoomed viewport (the clip /
 * photo box). Layout reads — call on resize, not per frame.
 */
export function measureLayoutSize(
  el: HTMLElement,
  container: HTMLElement,
  renderedZoom = 1,
): { width: number; height: number } {
  const r = el.getBoundingClientRect();
  if (r.width > 0 && r.height > 0 && renderedZoom > 0) {
    const scale = getLayoutScale(container);
    return { width: r.width / scale.x / renderedZoom, height: r.height / scale.y / renderedZoom };
  }
  return { width: el.offsetWidth, height: el.offsetHeight };
}

/**
 * Sizes measured from rendered rects (divided by the zoom) carry sub-pixel noise:
 * compare them with a tolerance, not ===.
 */
export function sameSize(a: { width: number; height: number }, b: { width: number; height: number }): boolean {
  return Math.abs(a.width - b.width) < EPSILON && Math.abs(a.height - b.height) < EPSILON;
}

/** A hidden (display: none) or not yet laid out element measures 0. */
export function isEmptyBox(box: ViewportBox): boolean {
  return !(box.width > 0 && box.height > 0);
}

export function boxFillsContainer(box: ViewportBox): boolean {
  return Math.abs(box.x) < EPSILON && Math.abs(box.y) < EPSILON
    && Math.abs(box.width - box.containerWidth) < EPSILON
    && Math.abs(box.height - box.containerHeight) < EPSILON;
}

/** Same tolerance as sameSize(): the sizes come from rendered rects divided by the zoom. */
export function sameBox(a: ViewportBox, b: ViewportBox): boolean {
  const near = (p: number, q: number) => Math.abs(p - q) < EPSILON;
  return near(a.width, b.width) && near(a.height, b.height) && near(a.x, b.x) && near(a.y, b.y)
    && near(a.containerWidth, b.containerWidth) && near(a.containerHeight, b.containerHeight);
}
