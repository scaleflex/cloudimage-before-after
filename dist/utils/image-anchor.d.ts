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
/**
 * Computed `object-position` → [x, y] components. Splits on top-level spaces
 * only, so `calc(100% - 10px) 0%` stays two components.
 */
export declare function splitObjectPosition(value: string | undefined): [string, string];
export declare function isUsableGeometry(g: AnchorGeometry): boolean;
/** Slider position (0–100, % of container) → photo fraction (0–1, may fall outside on letterbox bars). */
export declare function positionToImageFraction(position: number, g: AnchorGeometry): number;
/** Photo fraction (0–1) → slider position (% of container, unclamped). */
export declare function imageFractionToPosition(fraction: number, g: AnchorGeometry): number;
