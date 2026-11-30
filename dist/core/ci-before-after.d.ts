import type { CIBeforeAfterConfig, CIBeforeAfterInstance } from './types';
export declare class CIBeforeAfterCore implements CIBeforeAfterInstance {
    private config;
    private userConfig;
    private state;
    private elements;
    private events;
    private imageEvents;
    private sliderGestures;
    private zoomPan;
    private zoomGestures;
    private scrollHint;
    private fullscreenManager;
    private entranceAnimation;
    private keyboardHandler;
    private resizeObserver;
    private zoomControlsEl;
    private zoomControlsEvents;
    private zoomControlsUpdateState;
    private lazyLoadObserver;
    private resizeDebounceTimer;
    private animTransitionTimer;
    private suppressCallbacks;
    /** Photo fraction (0–1) under the divider, kept to restore it after a fullscreen switch. */
    private imageAnchor;
    private restoringAnchor;
    private anchorRestoreFrame;
    /**
     * Layout part of the anchor geometry. Measuring forces layout, so it is cached
     * and refreshed only when the layout changes (resize, fullscreen, images,
     * update()); capturing the anchor itself is then cheap enough for every move.
     */
    private anchorLayout;
    /** Until then, resizes are the tail of a fullscreen switch (e.g. Safari's animation): restore, don't re-capture. */
    private anchorSettleUntil;
    /**
     * The last restore had to clamp the position to 0/100, so the divider is not on
     * the anchor point: keep the anchor until the user moves the divider (or zoom),
     * instead of re-capturing it from the clamped position on re-renders/resizes.
     */
    private anchorPinned;
    private anchorResizeObserver;
    private viewportBoxObserver;
    private staticViewportBox;
    /** Untransformed size of the clip (photo box); cached, kept fresh by observeViewportBox(). */
    private clipSize;
    constructor(target: HTMLElement | string, userConfig: CIBeforeAfterConfig);
    getElements(): {
        container: HTMLElement;
        viewport: HTMLElement;
        beforeImage: HTMLImageElement;
        afterImage: HTMLImageElement;
        handle: HTMLElement;
    };
    setPosition(percent: number): void;
    getPosition(): number;
    setZoom(level: number): void;
    getZoom(): number;
    resetZoom(): void;
    enterFullscreen(): void;
    exitFullscreen(): void;
    isFullscreen(): boolean;
    update(newConfig: Partial<CIBeforeAfterConfig>): void;
    destroy(): void;
    private buildDOM;
    private initModules;
    private initZoom;
    private mountZoomControls;
    private syncZoomControlsState;
    private applyZoomPositionClasses;
    /** Start position of the entrance animation (animate.from, default: left/top edge), no onSlide. */
    private moveToAnimateFrom;
    private initEntranceAnimation;
    private loadImages;
    /**
     * Register load/error handlers for images. Cleans up previous handlers first.
     * When only one image changed, the unchanged image is treated as already loaded.
     */
    private registerImageLoadHandlers;
    private onImagesReady;
    /** A configured aspectRatio wins; without one, the before image's own ratio once it has loaded. */
    private applyAspectRatio;
    /**
     * Viewport box when zoom is off (ZoomPanController tracks it otherwise).
     * Fullscreen can letterbox the photo, so the divider (a % of the container)
     * and the clip (a % of the viewport) need it too. Cached; kept fresh by
     * observeViewportBox().
     */
    private getStaticViewportBox;
    private observeViewportBox;
    private measureClipSize;
    /** Cached photo box size; null while it has no layout (falls back to the viewport). */
    private getClipSize;
    private getClipZoomInfo;
    private syncClip;
    /**
     * @param isMove false for re-renders and restores: they neither cancel a pending
     *   fullscreen restore nor replace an anchor kept after a clamped restore.
     */
    private updatePosition;
    private onDragStart;
    private onDragEnd;
    private resolveImageSrc;
    private rebuildHandle;
    private rebuildLabels;
    private rebuildZoom;
    private rebuildFullscreen;
    private createFullscreenManager;
    /**
     * Responsive resizes outside fullscreen also move the photo under the divider
     * (object-fit: cover), so re-capture the anchor after them. Resizes caused by
     * a fullscreen switch restore the anchor instead.
     */
    private observeAnchorResize;
    /** Layout changed (container resize, or zoom rescaling its pan on resize). */
    private handleAnchorResize;
    /**
     * Fullscreen changes the container size and object-fit (cover → contain),
     * so the photo moves under the divider. Put the divider back on the same
     * photo point once the new layout — and the zoom pan adjustment, which runs
     * in a ResizeObserver — has settled: two frames after the change.
     */
    private scheduleAnchorRestore;
    private cancelAnchorRestore;
    /** @param passive re-render / resize, not a move: skipped while the anchor is pinned */
    private captureImageAnchor;
    /** Cached layout + current orientation, zoom and pan: no layout reads once cached. */
    private anchorGeometry;
    private measureAnchorLayout;
    private initResizeObserver;
}
