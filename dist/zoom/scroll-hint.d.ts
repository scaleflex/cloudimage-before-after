export declare class ScrollHint {
    private el;
    private timeout;
    /** @param text Hint text; `{modifier}` is replaced with the Command key symbol on Mac and "Ctrl" elsewhere. */
    constructor(container: HTMLElement, text: string);
    show(): void;
    destroy(): void;
}
