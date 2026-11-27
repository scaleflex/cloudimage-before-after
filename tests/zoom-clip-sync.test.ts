import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CIBeforeAfterCore } from '../src/core/ci-before-after';

/**
 * While the zoom transition animates the image (CSS transform, 300ms), the
 * clip edge must follow the *rendered* transform, not jump to the target —
 * otherwise part of the photo sticks out past the divider and then slides
 * back (measured in Chrome: 43px off at the start of a "+" click).
 */
describe('clip edge follows the animated zoom transform', () => {
  let container: HTMLElement;
  let rendered: string;

  const insetLeft = () =>
    parseFloat((container.querySelector('.ci-before-after-clip') as HTMLElement).style.clipPath.match(/inset\(0 0 0 ([\d.]+)%\)/)![1]);
  const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

  beforeEach(() => {
    container = document.createElement('div');
    container.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 800, height: 450, right: 800, bottom: 450, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    document.body.appendChild(container);

    rendered = 'none';
    const original = window.getComputedStyle;
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
      const style = original(el, pseudo);
      if ((el as HTMLElement).classList?.contains('ci-before-after-viewport')) {
        return { ...style, transform: rendered } as CSSStyleDeclaration;
      }
      return style;
    });
  });

  afterEach(() => {
    vi.useRealTimers(); // also when an assertion in a fake-timer test failed
    vi.restoreAllMocks();
    container.remove();
  });

  it('uses the in-flight transform during the transition and the target after it', async () => {
    const instance = new CIBeforeAfterCore(container, {
      beforeSrc: '/before.jpg', afterSrc: '/after.jpg', zoom: true, initialPosition: 30,
    });
    const viewport = container.querySelector('.ci-before-after-viewport') as HTMLElement;

    (container.querySelector('.ci-before-after-zoom-in') as HTMLElement).click(); // target: 1.5×, pan -200/-112.5

    // Mid-transition the browser renders 1.2×, pan -80/-45
    rendered = 'matrix(1.2, 0, 0, 1.2, -80, -45)';
    await frame();
    await frame();
    expect(insetLeft()).toBeCloseTo(30 / 1.2 + (80 * 100) / (1.2 * 800), 2);

    // Transition finished → target values
    rendered = 'matrix(1.5, 0, 0, 1.5, -200, -112.5)';
    viewport.dispatchEvent(new Event('transitionend'));
    expect(insetLeft()).toBeCloseTo(30 / 1.5 + (200 * 100) / (1.5 * 800), 2);
    instance.destroy();
  });

  it('stops following frames if transitionend never fires', async () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    const instance = new CIBeforeAfterCore(container, {
      beforeSrc: '/before.jpg', afterSrc: '/after.jpg', zoom: true, initialPosition: 30,
    });
    (container.querySelector('.ci-before-after-zoom-in') as HTMLElement).click();
    rendered = 'matrix(1.2, 0, 0, 1.2, -80, -45)';
    vi.advanceTimersByTime(1000); // well past the 300ms transition

    // Falls back to the target once the safety window is over
    expect(insetLeft()).toBeCloseTo(30 / 1.5 + (200 * 100) / (1.5 * 800), 2);
    expect(vi.getTimerCount()).toBe(0);
    instance.destroy();
  });
});
