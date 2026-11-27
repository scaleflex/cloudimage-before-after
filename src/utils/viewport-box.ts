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
 * Layout reads — call on resize, not per frame. Uses the rendered rects with the
 * transform taken out, so sizes and offsets keep their sub-pixel precision
 * (offset* values are rounded to whole pixels).
 */
export function measureViewportBox(
  viewport: HTMLElement,
  container: HTMLElement,
  rendered: RenderedTransform = IDENTITY,
): ViewportBox {
  const cRect = container.getBoundingClientRect();
  // Padding box: the rect minus borders (and a scrollbar, if any)
  const frameX = container.offsetWidth ? container.offsetWidth - container.clientWidth : 0;
  const frameY = container.offsetHeight ? container.offsetHeight - container.clientHeight : 0;
  const containerWidth = cRect.width - frameX || container.clientWidth;
  const containerHeight = cRect.height - frameY || container.clientHeight;
  const borderLeft = container.clientLeft || 0;
  const borderTop = container.clientTop || 0;

  const vRect = viewport.getBoundingClientRect();
  if (vRect.width > 0 && vRect.height > 0 && rendered.zoom > 0) {
    return {
      width: vRect.width / rendered.zoom,
      height: vRect.height / rendered.zoom,
      x: vRect.left - cRect.left - borderLeft - rendered.panX,
      y: vRect.top - cRect.top - borderTop - rendered.panY,
      containerWidth,
      containerHeight,
    };
  }
  // No rects (e.g. no layout engine): fall back to the rounded offset* values
  if (viewport.offsetWidth > 0 && viewport.offsetHeight > 0) {
    return {
      width: viewport.offsetWidth,
      height: viewport.offsetHeight,
      x: viewport.offsetLeft,
      y: viewport.offsetTop,
      containerWidth,
      containerHeight,
    };
  }
  // Viewport not laid out yet: it fills the container
  return { width: containerWidth, height: containerHeight, x: 0, y: 0, containerWidth, containerHeight };
}

export function boxFillsContainer(box: ViewportBox): boolean {
  return Math.abs(box.x) < EPSILON && Math.abs(box.y) < EPSILON
    && Math.abs(box.width - box.containerWidth) < EPSILON
    && Math.abs(box.height - box.containerHeight) < EPSILON;
}

export function sameBox(a: ViewportBox, b: ViewportBox): boolean {
  return a.width === b.width && a.height === b.height && a.x === b.x && a.y === b.y
    && a.containerWidth === b.containerWidth && a.containerHeight === b.containerHeight;
}
