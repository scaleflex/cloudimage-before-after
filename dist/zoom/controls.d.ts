import type { ZoomControlsPosition } from '../core/types';
import { EventManager } from '../utils/events';
export interface ZoomControlsCallbacks {
    onZoomIn: () => void;
    onZoomOut: () => void;
    onReset: () => void;
}
export interface ZoomControlsResult {
    element: HTMLElement;
    events: EventManager;
    /** Sync the disabled state of the buttons with the current zoom/pan state. */
    updateState: (state: ZoomControlsState) => void;
}
export interface ZoomControlsState {
    level: number;
    min: number;
    max: number;
    /** Zoom level that "reset" goes to. */
    resetLevel: number;
    isPanned: boolean;
}
export declare function createZoomControls(position: ZoomControlsPosition, callbacks: ZoomControlsCallbacks): ZoomControlsResult;
