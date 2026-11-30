export declare class EventManager {
    private cleanups;
    on<K extends keyof HTMLElementEventMap>(el: HTMLElement | Window | Document, event: K, handler: (e: HTMLElementEventMap[K]) => void, options?: AddEventListenerOptions): void;
    onPassive<K extends keyof HTMLElementEventMap>(el: HTMLElement | Window | Document, event: K, handler: (e: HTMLElementEventMap[K]) => void): void;
    onNonPassive<K extends keyof HTMLElementEventMap>(el: HTMLElement | Window | Document, event: K, handler: (e: HTMLElementEventMap[K]) => void): void;
    destroy(): void;
}
export declare function getPointerPosition(e: MouseEvent | TouchEvent, rect: DOMRect): {
    x: number;
    y: number;
};
export declare function getPositionPercent(e: MouseEvent | TouchEvent, rect: DOMRect, orientation: 'horizontal' | 'vertical'): number;
/**
 * True when the event originated on a UI control rendered inside the
 * container (zoom buttons, fullscreen button). Container-level gestures
 * (dblclick-to-zoom, click-to-move, pan) must ignore such events.
 */
export declare function isControlTarget(e: Event, container: HTMLElement): boolean;
