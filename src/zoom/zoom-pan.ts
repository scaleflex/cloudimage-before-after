import type { ResolvedConfig } from '../core/types';

const TRANSITION_MS = 300;

export class ZoomPanController {
  private zoomLevel = 1;
  private panX = 0;
  private panY = 0;
  private containerWidth = 0;
  private containerHeight = 0;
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
    this.updateContainerSize();
    this.observeResize();
  }

  private observeResize(): void {
    if (typeof ResizeObserver === 'undefined') return;
    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        this.handleResize(width, height);
      }
    });
    this.resizeObserver.observe(this.container);
  }

  /**
   * Pan is stored in px, so on resize (e.g. entering/exiting fullscreen) it is
   * scaled by the size ratio to keep the same image point in view, then
   * re-clamped and re-applied. Without this the old offset can push the image
   * out of the smaller container, or off-center in the larger one.
   */
  private handleResize(width: number, height: number): void {
    const oldWidth = this.containerWidth;
    const oldHeight = this.containerHeight;
    this.containerWidth = width;
    this.containerHeight = height;

    if (width === oldWidth && height === oldHeight) return;
    if (this.zoomLevel <= 1 && !this.isPanned()) return;

    if (oldWidth > 0) this.panX *= width / oldWidth;
    if (oldHeight > 0) this.panY *= height / oldHeight;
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

  getContainerSize(): { width: number; height: number } {
    return { width: this.containerWidth, height: this.containerHeight };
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
    this.setZoom(
      this.zoomLevel * 1.5,
      this.containerWidth / 2,
      this.containerHeight / 2,
    );
  }

  zoomOut(): void {
    this.setZoom(
      this.zoomLevel / 1.5,
      this.containerWidth / 2,
      this.containerHeight / 2,
    );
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

    const rect = this.container.getBoundingClientRect();
    const centerX = e.clientX - rect.left;
    const centerY = e.clientY - rect.top;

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

  private updateContainerSize(): void {
    const rect = this.container.getBoundingClientRect();
    this.containerWidth = rect.width;
    this.containerHeight = rect.height;
  }

  private clampPan(): void {
    if (this.zoomLevel <= 1) {
      this.panX = 0;
      this.panY = 0;
      return;
    }

    const maxPanX = this.containerWidth * (this.zoomLevel - 1);
    const maxPanY = this.containerHeight * (this.zoomLevel - 1);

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
