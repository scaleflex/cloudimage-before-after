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
/**
 * Screen px per layout px of the container: not 1 when an ancestor is scaled
 * (`transform: scale()`, e.g. a modal's opening animation, or CSS `zoom`).
 * Near-1 values are treated as 1, so rounding of offsetWidth does not cost
 * sub-pixel precision.
 */
export declare function getLayoutScale(container: HTMLElement, rect?: DOMRect): {
    x: number;
    y: number;
};
/**
 * Layout reads — call on resize, not per frame. Uses the rendered rects with the
 * transform (and any ancestor scale) taken out, so values are layout px with
 * sub-pixel precision (offset* values are rounded to whole pixels).
 */
export declare function measureViewportBox(viewport: HTMLElement, container: HTMLElement, rendered?: RenderedTransform): ViewportBox;
/**
 * Untransformed layout size of an element inside the zoomed viewport (the clip /
 * photo box). Layout reads — call on resize, not per frame.
 */
export declare function measureLayoutSize(el: HTMLElement, container: HTMLElement, renderedZoom?: number): {
    width: number;
    height: number;
};
/**
 * Sizes measured from rendered rects (divided by the zoom) carry sub-pixel noise:
 * compare them with a tolerance, not ===.
 */
export declare function sameSize(a: {
    width: number;
    height: number;
}, b: {
    width: number;
    height: number;
}): boolean;
/** A hidden (display: none) or not yet laid out element measures 0. */
export declare function isEmptyBox(box: ViewportBox): boolean;
export declare function boxFillsContainer(box: ViewportBox): boolean;
/** Same tolerance as sameSize(): the sizes come from rendered rects divided by the zoom. */
export declare function sameBox(a: ViewportBox, b: ViewportBox): boolean;
