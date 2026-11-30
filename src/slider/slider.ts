import type { Orientation } from '../core/types';

/**
 * Maps the divider (a % of the container) into the clip element, which lives
 * inside the zoomed viewport. The viewport may be offset/smaller than the
 * container (fullscreen letterboxing); viewport* default to the container.
 */
export interface ClipZoomInfo {
  level: number;
  panX: number;
  panY: number;
  containerWidth: number;
  containerHeight: number;
  viewportWidth?: number;
  viewportHeight?: number;
  viewportX?: number;
  viewportY?: number;
  /**
   * Untransformed size of the clip element (the photo box). It can be larger than
   * the viewport: a fixed-height container crops a taller photo. Defaults to the viewport.
   */
  clipWidth?: number;
  clipHeight?: number;
}

export function updateClipPath(
  clipEl: HTMLElement,
  position: number,
  orientation: Orientation,
  zoom?: ClipZoomInfo,
): void {
  let adjusted = position;

  if (zoom) {
    const horizontal = orientation === 'horizontal';
    const container = horizontal ? zoom.containerWidth : zoom.containerHeight;
    const viewport = (horizontal ? zoom.viewportWidth : zoom.viewportHeight) ?? container;
    const offset = (horizontal ? zoom.viewportX : zoom.viewportY) ?? 0;
    const pan = horizontal ? zoom.panX : zoom.panY;
    const clip = (horizontal ? zoom.clipWidth : zoom.clipHeight) || viewport;
    // divider px in the container → viewport-local, untransformed px → % of the clip
    if (clip > 0) {
      adjusted = ((position / 100) * container - offset - pan) / (zoom.level * clip) * 100;
      adjusted = Math.max(0, Math.min(100, adjusted));
    }
  }

  const value = orientation === 'horizontal'
    ? `inset(0 0 0 ${adjusted}%)`
    : `inset(${adjusted}% 0 0 0)`;
  clipEl.style.clipPath = value;
  // Safari < 14 prefix (QUAL-03)
  clipEl.style.setProperty('-webkit-clip-path', value);
}

export function updateHandlePosition(
  handleEl: HTMLElement,
  position: number,
  orientation: Orientation,
): void {
  if (orientation === 'horizontal') {
    handleEl.style.left = `${position}%`;
    handleEl.style.top = '';
  } else {
    handleEl.style.top = `${position}%`;
    handleEl.style.left = '';
  }
}

export function clampPosition(value: number): number {
  if (!isFinite(value)) return 50;
  return Math.max(0, Math.min(100, value));
}
