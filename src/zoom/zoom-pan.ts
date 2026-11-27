import type { ResolvedConfig } from '../core/types';
import { measureViewportBox, sameBox, type ViewportBox } from '../utils/viewport-box';

export type { ViewportBox } from '../utils/viewport-box';

const TRANSITION_MS = 300;

export class ZoomPanController {
  private zoomLevel = 1;
  private panX = 0;
  private panY = 0;
  private box: ViewportBox = { width: 0, height: 0, x: 0, y: 0, containerWidth: 0, containerHeight: 0 };
  private transitioning = false;
  private transitionEndCleanup: (() => void) | null = null;
  private resizeObserver: ResizeObserver | null = null;

  private onTransformChange?: () => void;
  private onTransformFrame?: () => void;
  private frameId: number | null = null;

  /**
   * @param onTransformFrame Called on every animation frame while a zoom
   *   transition runs (and once when it ends), so dependants like the clip
   *   edge can follow the rendered transform via getRenderedTransform().
   */
  constructor(
    private viewport: HTMLElement,
    private container: HTMLElement,
    private config: ResolvedConfig,
    private onZoomChange?: (level: number) => void,
    onTransformChange?: () => void,
    onTransformFrame?: () => void,
  ) {
    this.onTransformChange = onTransformChange;
    this.onTransformFrame = onTransformFrame;
    this.box = this.measureBox();
    this.observeResize();
  }

  private observeResize(): void {
    if (typeof ResizeObserver === 'undefined') return;
    // The container size and the viewport size/offset change independently
    // (e.g. the photo loading, or fullscreen centring a shorter viewport)
    this.resizeObserver = new ResizeObserver(() => this.handleResize(this.measureBox()));
    this.resizeObserver.observe(this.container);
    this.resizeObserver.observe(this.viewport);
  }

  /** Layout reads — only on resize, never per frame. */
  private measureBox(): ViewportBox {
    return measureViewportBox(this.viewport, this.container, this.getRenderedTransform());
  }

  /** Client (viewport-of-the-page) coordinates → viewport-local, untransformed coordinates. */
  toLocal(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.container.getBoundingClientRect();
    return {
      x: clientX - rect.left - (this.container.clientLeft || 0) - this.box.x,
      y: clientY - rect.top - (this.container.clientTop || 0) - this.box.y,
    };
  }

  getViewportBox(): ViewportBox {
    return this.box;
  }

  /**
   * Pan is stored in px, so on resize (e.g. entering/exiting fullscreen) it is
   * scaled by the size ratio to keep the same image point in view, then
   * re-clamped and re-applied. Without this the old offset can push the image
   * out of the smaller container, or off-center in the larger one.
   */
  private handleResize(box: ViewportBox): void {
    const old = this.box;
    this.box = box;

    if (sameBox(box, old)) return;
    // Unzoomed, or only the offset / container size changed: the transform stays,
    // only what the clip edge maps to changes
    if ((box.width === old.width && box.height === old.height) || (this.zoomLevel <= 1 && !this.isPanned())) {
      this.onTransformChange?.();
      return;
    }

    // Pan is in viewport px: scale it with the viewport (the photo), not the container
    if (old.width > 0) this.panX *= box.width / old.width;
    if (old.height > 0) this.panY *= box.height / old.height;
    this.clampPan();
    this.applyTransform(false);
  }

  getZoom(): number {
    return this.zoomLevel;
  }

  /**
   * The transform the browser is rendering right now: mid-transition this
   * differs from getZoom()/getPan(), which are the targets. The viewport
   * transform `translate(x, y) scale(z)` computes to matrix(z, 0, 0, z, x, y).
   */
  getRenderedTransform(): { zoom: number; panX: number; panY: number } {
    const target = { zoom: this.zoomLevel, panX: this.panX, panY: this.panY };
    if (!this.transitioning || typeof getComputedStyle === 'undefined') return target;
    const m = getComputedStyle(this.viewport).transform.match(/^matrix\(([^)]+)\)$/);
    if (!m) return target;
    const [a, , , , e, f] = m[1].split(',').map(Number);
    return [a, e, f].every(Number.isFinite) && a > 0 ? { zoom: a, panX: e, panY: f } : target;
  }

  setZoom(level: number, centerX?: number, centerY?: number): void {
    const clamped = Math.max(this.config.zoomMin, Math.min(this.config.zoomMax, level));
    if (clamped === this.zoomLevel) return;

    const oldZoom = this.zoomLevel;
    this.zoomLevel = clamped;

    // Adjust pan to keep the center point fixed
    if (centerX !== undefined && centerY !== undefined) {
      this.panX = centerX - (centerX - this.panX) * (clamped / oldZoom);
      this.panY = centerY - (centerY - this.panY) * (clamped / oldZoom);
    }

    this.clampPan();
    this.applyTransform(true);
    this.onZoomChange?.(this.zoomLevel);
  }

  zoomIn(): void {
    this.setZoom(this.zoomLevel * 1.5, this.box.width / 2, this.box.height / 2);
  }

  zoomOut(): void {
    this.setZoom(this.zoomLevel / 1.5, this.box.width / 2, this.box.height / 2);
  }

  /** Zoom level that resetZoom() returns to. */
  getResetLevel(): number {
    return Math.max(1, this.config.zoomMin);
  }

  isPanned(): boolean {
    return this.panX !== 0 || this.panY !== 0;
  }

  resetZoom(): void {
    // Nothing to reset: no transition (it would never end) and no onZoom, like setZoom
    if (this.zoomLevel === this.getResetLevel() && !this.isPanned()) return;
    this.zoomLevel = this.getResetLevel();
    this.panX = 0;
    this.panY = 0;
    this.applyTransform(true);
    this.onZoomChange?.(this.zoomLevel);
  }

  getPan(): { x: number; y: number } {
    return { x: this.panX, y: this.panY };
  }

  setPan(x: number, y: number): void {
    this.panX = x;
    this.panY = y;
    this.clampPan();
    this.applyTransform(false);
  }

  pan(dx: number, dy: number): void {
    if (this.zoomLevel <= 1) return;
    this.panX += dx;
    this.panY += dy;
    this.clampPan();
    this.applyTransform(false);
  }

  handleWheel(e: WheelEvent): void {
    if (!e.ctrlKey && !e.metaKey) return;

    e.preventDefault();

    const { x: centerX, y: centerY } = this.toLocal(e.clientX, e.clientY);

    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    this.setZoom(this.zoomLevel * delta, centerX, centerY);
  }

  toggleZoom(centerX: number, centerY: number): void {
    const resetLevel = this.getResetLevel();
    if (this.zoomLevel > resetLevel) {
      this.resetZoom();
    } else {
      this.setZoom(Math.max(2, resetLevel * 1.5), centerX, centerY);
    }
  }

  updateConfig(config: ResolvedConfig): void {
    this.config = config;
    // Re-clamp zoom level to new min/max bounds
    const clamped = Math.max(config.zoomMin, Math.min(config.zoomMax, this.zoomLevel));
    if (clamped !== this.zoomLevel) {
      this.zoomLevel = clamped;
      this.onZoomChange?.(this.zoomLevel);
    }
    this.clampPan();
    this.applyTransform(false);
  }

  private clampPan(): void {
    if (this.zoomLevel <= 1) {
      this.panX = 0;
      this.panY = 0;
      return;
    }

    const maxPanX = this.box.width * (this.zoomLevel - 1);
    const maxPanY = this.box.height * (this.zoomLevel - 1);

    this.panX = Math.max(-maxPanX, Math.min(0, this.panX));
    this.panY = Math.max(-maxPanY, Math.min(0, this.panY));
  }

  private applyTransform(animate: boolean): void {
    // Clean up previous transitionend listener to prevent accumulation
    if (this.transitionEndCleanup) {
      this.transitionEndCleanup();
      this.transitionEndCleanup = null;
    }

    if (animate) {
      this.viewport.style.transition = `transform ${TRANSITION_MS}ms ease`;
      this.transitioning = true;
      const onEnd = (e: Event) => {
        if (e.target !== this.viewport) return; // Ignore bubbled events from children
        this.viewport.style.transition = '';
        this.transitioning = false;
        this.transitionEndCleanup = null;
        this.viewport.removeEventListener('transitionend', onEnd);
        this.stopFrames();
      };
      this.viewport.addEventListener('transitionend', onEnd);
      this.transitionEndCleanup = () => {
        this.viewport.removeEventListener('transitionend', onEnd);
        this.viewport.style.transition = '';
        this.transitioning = false;
        this.stopFrames(false);
      };
      this.startFrames();
    } else if (!this.transitioning) {
      this.viewport.style.transition = '';
    }

    // translate() before scale(): browsers interpolate each function linearly,
    // and only pan + zoom·point (both linear) keeps the zoom point fixed on every
    // frame. scale(z) translate(x/z) made it drift mid-transition and slide back.
    this.viewport.style.transform =
      `translate(${this.panX}px, ${this.panY}px) scale(${this.zoomLevel})`;

    this.onTransformChange?.();
  }

  /** Follow the running transition frame by frame (see onTransformFrame). */
  private startFrames(): void {
    if (!this.onTransformFrame || typeof requestAnimationFrame === 'undefined') return;
    this.stopFrames(false);
    const start = performance.now();
    const tick = () => {
      // transitionend may never fire (e.g. unchanged transform, hidden element)
      if (!this.transitioning || performance.now() - start > TRANSITION_MS + 100) {
        // Also drops the inline transition and the transitionend listener
        if (this.transitionEndCleanup) {
          this.transitionEndCleanup();
          this.transitionEndCleanup = null;
        }
        this.transitioning = false;
        this.stopFrames();
        return;
      }
      this.onTransformFrame?.();
      this.frameId = requestAnimationFrame(tick);
    };
    this.frameId = requestAnimationFrame(tick);
  }

  /** @param finalSync re-sync once with the target transform */
  private stopFrames(finalSync = true): void {
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
    if (finalSync) this.onTransformFrame?.();
  }

  destroy(): void {
    this.stopFrames(false);
    if (this.transitionEndCleanup) {
      this.transitionEndCleanup();
      this.transitionEndCleanup = null;
    }
    this.viewport.style.transform = '';
    this.viewport.style.transition = '';
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
  }
}
