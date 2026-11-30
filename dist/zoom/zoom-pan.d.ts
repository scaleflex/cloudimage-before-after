import type { ResolvedConfig } from '../core/types';
import { type ViewportBox } from '../utils/viewport-box';
export type { ViewportBox } from '../utils/viewport-box';
/** 'resize': pan rescaled for a new layout; 'transform': zoom/pan changed. */
export type TransformChangeReason = 'transform' | 'resize';
export declare class ZoomPanController {
    private viewport;
    private container;
    private config;
    private onZoomChange?;
    private content?;
    private zoomLevel;
    private panX;
    private panY;
    private box;
    /** Last measured photo box size; null without a content element or before it has layout. */
    private contentSize;
    private contentTracked;
    private transitioning;
    private transitionEndCleanup;
    private resizeObserver;
    private onTransformChange?;
    private onTransformFrame?;
    private frameId;
    /**
     * @param onTransformFrame Called on every animation frame while a zoom
     *   transition runs (and once when it ends), so dependants like the clip
     *   edge can follow the rendered transform via getRenderedTransform().
     * @param content The photo box inside the viewport. It can be taller than the
     *   viewport (a fixed-height host box crops the photo); resizes keep the photo
     *   point in view by its size once setContentTracking(true) is called (images
     *   loaded). Until then, and without it, the viewport is used.
     */
    constructor(viewport: HTMLElement, container: HTMLElement, config: ResolvedConfig, onZoomChange?: ((level: number) => void) | undefined, onTransformChange?: (reason: TransformChangeReason) => void, onTransformFrame?: () => void, content?: HTMLElement | undefined);
    private observeResize;
    /** Layout reads — only on resize, never per frame. */
    private measureBox;
    /** Client (viewport-of-the-page) coordinates → viewport-local, untransformed coordinates. */
    toLocal(clientX: number, clientY: number): {
        x: number;
        y: number;
    };
    getViewportBox(): ViewportBox;
    /**
     * Map resizes by the photo box only once the images have loaded. While loading it
     * has a placeholder height (min-height) or only the before image's, so mapping the
     * view by it would move the view when the photo arrives.
     */
    setContentTracking(on: boolean): void;
    /**
     * Untransformed size of the photo box, or null when it is not tracked (no content
     * element, images not loaded) or has no layout.
     */
    private measureContent;
    /**
     * Pan is stored in px, so on resize (e.g. entering/exiting fullscreen) it is
     * recomputed to keep the same photo point at the centre of the visible area,
     * then re-clamped and re-applied. Without this the old offset can push the
     * image out of the smaller container, or off-center in the larger one.
     */
    private handleResize;
    getZoom(): number;
    /**
     * The transform the browser is rendering right now: mid-transition this
     * differs from getZoom()/getPan(), which are the targets. The viewport
     * transform `translate(x, y) scale(z)` computes to matrix(z, 0, 0, z, x, y).
     */
    getRenderedTransform(): {
        zoom: number;
        panX: number;
        panY: number;
    };
    setZoom(level: number, centerX?: number, centerY?: number): void;
    zoomIn(): void;
    zoomOut(): void;
    /** Zoom level that resetZoom() returns to. */
    getResetLevel(): number;
    isPanned(): boolean;
    /** True when at the reset level and in its resting pan (centred, or none at 1x). */
    isAtReset(): boolean;
    resetZoom(): void;
    /** Pan that keeps the photo centred at `level` (0 at 1x). */
    private centredPanFor;
    private centrePan;
    getPan(): {
        x: number;
        y: number;
    };
    setPan(x: number, y: number): void;
    pan(dx: number, dy: number): void;
    handleWheel(e: WheelEvent): void;
    toggleZoom(centerX: number, centerY: number): void;
    updateConfig(config: ResolvedConfig): void;
    private clampPan;
    private applyTransform;
    /** Follow the running transition frame by frame (see onTransformFrame). */
    private startFrames;
    /** @param finalSync re-sync once with the target transform */
    private stopFrames;
    destroy(): void;
}
