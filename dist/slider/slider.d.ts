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
export declare function updateClipPath(clipEl: HTMLElement, position: number, orientation: Orientation, zoom?: ClipZoomInfo): void;
export declare function updateHandlePosition(handleEl: HTMLElement, position: number, orientation: Orientation): void;
export declare function clampPosition(value: number): number;
