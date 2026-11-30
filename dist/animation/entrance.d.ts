export declare class EntranceAnimation {
    private container;
    private duration;
    private delay;
    private easing;
    private animateOnce;
    private onAnimate;
    /** animateOnce: false — put the handle back at the start before a replay */
    private onReplay?;
    private observer;
    private hasPlayed;
    private isAnimating;
    private delayTimer;
    private durationTimer;
    constructor(container: HTMLElement, duration: number, delay: number, easing: string, animateOnce: boolean, onAnimate: (skipTransition: boolean) => void, 
    /** animateOnce: false — put the handle back at the start before a replay */
    onReplay?: (() => void) | undefined);
    private observe;
    private play;
    getHasPlayed(): boolean;
    destroy(): void;
}
