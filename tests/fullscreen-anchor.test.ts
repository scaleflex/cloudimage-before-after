import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CIBeforeAfterCore } from '../src/core/ci-before-after';
import type { CIBeforeAfterConfig } from '../src/core/types';

/**
 * The divider must stay on the same photo point when entering/exiting
 * fullscreen: fullscreen switches object-fit cover → contain and resizes the
 * container, so the same % of the container shows a different photo point.
 * Geometry mirrors the demo hero slider measured in Chrome (photo 800×600 here).
 */
describe('divider keeps its photo point across fullscreen', () => {
  let host: HTMLElement;
  let fsElement: Element | null = null;

  const define = (el: object, props: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(props)) {
      Object.defineProperty(el, k, { configurable: true, get: () => v });
    }
  };

  const layout = (mode: 'normal' | 'fullscreen') => {
    const viewport = host.querySelector('.ci-before-after-viewport') as HTMLElement;
    const wrapper = host.querySelector('.ci-before-after-wrapper') as HTMLElement;
    const img = host.querySelector('.ci-before-after-before') as HTMLImageElement;
    const [cw, ch, bw, bh, fit] = mode === 'normal'
      ? [940, 529, 940, 705, 'cover']
      : [1690, 939, 1690, 939, 'contain'];
    define(host, { clientWidth: cw, clientHeight: ch });
    define(viewport, { offsetLeft: 0, offsetTop: 0, offsetParent: host });
    define(wrapper, { offsetLeft: 0, offsetTop: 0, offsetParent: viewport });
    define(img, { offsetLeft: 0, offsetTop: 0, offsetParent: wrapper, offsetWidth: bw, offsetHeight: bh });
    img.dataset.fit = fit;
  };

  const frames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

  const switchFullscreen = async (on: boolean) => {
    layout(on ? 'fullscreen' : 'normal');
    fsElement = on ? host : null;
    document.dispatchEvent(new Event('fullscreenchange'));
    await frames();
  };

  beforeEach(() => {
    Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, get: () => true });
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => fsElement });
    const original = window.getComputedStyle;
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el, pseudo) => {
      const style = original(el, pseudo);
      const fit = (el as HTMLElement).dataset?.fit;
      return fit ? ({ ...style, objectFit: fit, objectPosition: '50% 50%' } as CSSStyleDeclaration) : style;
    });
    host = document.createElement('div');
    document.body.appendChild(host);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fsElement = null;
    host.remove();
    // defineProperty is not undone by restoreAllMocks
    delete (document as unknown as Record<string, unknown>).fullscreenEnabled;
    delete (document as unknown as Record<string, unknown>).fullscreenElement;
  });

  const create = (extra: Partial<CIBeforeAfterConfig> = {}) => {
    const instance = new CIBeforeAfterCore(host, {
      beforeSrc: '/before.jpg',
      afterSrc: '/after.jpg',
      fullscreenButton: true,
      animate: false,
      ...extra,
    });
    layout('normal');
    return instance;
  };

  const drag = (toClientX: number) => {
    const handle = host.querySelector('.ci-before-after-handle') as HTMLElement;
    handle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: toClientX, clientY: 10 }));
  };

  it('moves the divider so it stays on the same photo point when entering fullscreen', async () => {
    const instance = create();
    instance.setPosition(35);

    await switchFullscreen(true);

    // photo 1252px wide centered in 1690 → 219px bars; 35% of photo → 38.9% of container
    expect(instance.getPosition()).toBeCloseTo(((219 + 0.35 * 1252) / 1690) * 100, 0);
    instance.destroy();
  });

  it('returns to the original position after exiting fullscreen', async () => {
    const instance = create();
    instance.setPosition(35);

    await switchFullscreen(true);
    await switchFullscreen(false);

    expect(instance.getPosition()).toBeCloseTo(35, 5);
    instance.destroy();
  });

  it('keeps the photo point when the divider is moved inside fullscreen', async () => {
    const instance = create();
    await switchFullscreen(true);
    // 219px bar + 20% of a 1252px photo
    instance.setPosition(((219 + 0.2 * 1252) / 1690) * 100);

    await switchFullscreen(false);

    expect(instance.getPosition()).toBeCloseTo(20, 1);
    instance.destroy();
  });

  it('does not fire onSlide when the divider is restored after a fullscreen switch', async () => {
    const onSlide = vi.fn();
    const instance = create({ onSlide });
    instance.setPosition(35);
    onSlide.mockClear();

    await switchFullscreen(true);
    await switchFullscreen(false);

    expect(onSlide).not.toHaveBeenCalled();
    expect(instance.getPosition()).toBeCloseTo(35, 5); // still restored
    instance.destroy();
  });

  it('does not override the user dragging the handle during the switch', async () => {
    host.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 1690, height: 939, right: 1690, bottom: 939, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    const instance = create();
    instance.setPosition(35);

    layout('fullscreen');
    fsElement = host;
    document.dispatchEvent(new Event('fullscreenchange'));
    drag(1690 * 0.6); // grabbed before the restore frames run
    await frames();
    await frames();

    expect(instance.getPosition()).toBeCloseTo(60, 0);
    window.dispatchEvent(new MouseEvent('mouseup'));
    instance.destroy();
  });

  it('works for the vertical orientation', async () => {
    const instance = create({ orientation: 'vertical' });
    // normal: 705px-tall photo cropped to the 529px container from the top
    instance.setPosition(50);

    await switchFullscreen(true);

    // fullscreen: photo fills the 939px height (contain, bars left/right only)
    expect(instance.getPosition()).toBeCloseTo(((0.5 * 529) / 705) * 100, 1);
    instance.destroy();
  });

  it('re-captures the photo point after a regular (non-fullscreen) resize', async () => {
    const roCallbacks: ResizeObserverCallback[] = [];
    const OriginalRO = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      constructor(cb: ResizeObserverCallback) { roCallbacks.push(cb); }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    try {
      const instance = create();
      instance.setPosition(25); // 25% of the photo in the 940px layout

      // Responsive resize to a narrow 470×529 box, divider untouched: cover now
      // crops the photo left/right, so a different photo point sits under 25%
      const img = host.querySelector('.ci-before-after-before') as HTMLImageElement;
      define(host, { clientWidth: 470, clientHeight: 529 });
      define(img, { offsetWidth: 470, offsetHeight: 529 });
      const expected = (() => {
        // cover: photo 529*4/3 = 705.3px wide, centred → starts at -117.67px
        const w = (529 * 800) / 600;
        return (0.25 * 470 + (w - 470) / 2) / w;
      })();
      roCallbacks.forEach((cb) => cb([], {} as ResizeObserver));
      await new Promise((r) => setTimeout(r, 200));

      await switchFullscreen(true);
      const photoAt = ((instance.getPosition() / 100) * 1690 - (1690 - 1252) / 2) / 1252;
      expect(photoAt).toBeCloseTo(expected, 2);
      instance.destroy();
    } finally {
      globalThis.ResizeObserver = OriginalRO;
    }
  });

  it('keeps layout measurement out of drag frames', async () => {
    host.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 940, height: 529, right: 940, bottom: 529, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    const instance = create();
    const img = host.querySelector('.ci-before-after-before') as HTMLImageElement;
    const spy = window.getComputedStyle as unknown as ReturnType<typeof vi.fn>;
    const measures = () => spy.mock.calls.filter(([el]) => el === img).length;

    const handle = host.querySelector('.ci-before-after-handle') as HTMLElement;
    handle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    const before = measures();
    for (const x of [100, 200, 300, 400, 500]) {
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: x, clientY: 10 }));
      await new Promise<void>((r) => requestAnimationFrame(() => r()));
    }
    // The layout is measured at most once (then cached), not on every move
    expect(measures() - before).toBeLessThanOrEqual(1);
    const afterMoves = measures();

    window.dispatchEvent(new MouseEvent('mouseup'));
    expect(measures()).toBe(afterMoves);
    instance.destroy();
  });

  it('a click/key/API move during the restore window wins over the restore', async () => {
    const instance = create();
    instance.setPosition(35);

    layout('fullscreen');
    fsElement = host;
    document.dispatchEvent(new Event('fullscreenchange'));
    instance.setPosition(70); // before the restore frames run
    await frames();
    await frames();

    expect(instance.getPosition()).toBeCloseTo(70, 5);
    instance.destroy();
  });

  it('grabbing the handle (without moving yet) during the switch cancels the restore', async () => {
    const instance = create();
    instance.setPosition(35);

    layout('fullscreen');
    fsElement = host;
    document.dispatchEvent(new Event('fullscreenchange'));
    const handle = host.querySelector('.ci-before-after-handle') as HTMLElement;
    handle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await frames();
    await frames();

    expect(instance.getPosition()).toBeCloseTo(35, 5); // not moved under the held pointer
    window.dispatchEvent(new MouseEvent('mouseup'));
    instance.destroy();
  });

  it('a drag released inside the restore window keeps its position', async () => {
    host.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 1690, height: 939, right: 1690, bottom: 939, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    const instance = create();
    instance.setPosition(35);

    layout('fullscreen');
    fsElement = host;
    document.dispatchEvent(new Event('fullscreenchange'));
    drag(1690 * 0.6);
    window.dispatchEvent(new MouseEvent('mouseup')); // released before the restore frames
    await frames();
    await frames();

    expect(instance.getPosition()).toBeCloseTo(60, 0);
    instance.destroy();
  });

  it('hover moves right before leaving fullscreen (e.g. Esc) are not lost', async () => {
    const instance = create({ mode: 'hover' });
    await switchFullscreen(true);
    host.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 1690, height: 939, right: 1690, bottom: 939, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    // pointer over 20% of the photo (219px bar + 20% of 1252px)
    host.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: 219 + 0.2 * 1252, clientY: 400 }));
    await new Promise<void>((r) => requestAnimationFrame(() => r())); // hover applies on the next frame

    await switchFullscreen(false); // right away, no time for a debounce

    expect(instance.getPosition()).toBeCloseTo(20, 1);
    instance.destroy();
  });

  it('keeps the photo point when a restore had to clamp the position', async () => {
    const instance = create({ orientation: 'vertical' });
    await switchFullscreen(true);
    instance.setPosition(90); // 90% of the photo height, cropped away outside fullscreen

    await switchFullscreen(false);
    expect(instance.getPosition()).toBe(100); // clamped
    await switchFullscreen(true);

    expect(instance.getPosition()).toBeCloseTo(90, 1); // back on the same photo point
    instance.destroy();
  });

  it('turning fullscreenButton off while in fullscreen keeps the position', async () => {
    const instance = create();
    instance.setPosition(35);
    await switchFullscreen(true);
    const inFullscreen = instance.getPosition();

    instance.update({ fullscreenButton: false });
    layout('normal');
    fsElement = null;
    await frames();

    expect(instance.getPosition()).toBeCloseTo(inFullscreen, 5);
    instance.destroy();
  });

  it('turning fullscreenButton off right after a switch cancels its pending restore', async () => {
    const instance = create();
    instance.setPosition(35);

    layout('fullscreen');
    fsElement = host;
    document.dispatchEvent(new Event('fullscreenchange'));
    instance.update({ fullscreenButton: false }); // before the restore frames run
    await frames();
    await frames();

    expect(instance.getPosition()).toBeCloseTo(35, 5);
    instance.destroy();
  });

  it('resizes that trail a fullscreen switch restore the photo point again', async () => {
    const roCallbacks: ResizeObserverCallback[] = [];
    const OriginalRO = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      constructor(cb: ResizeObserverCallback) { roCallbacks.push(cb); }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    try {
      const instance = create();
      instance.setPosition(35);
      await switchFullscreen(true);

      // The window is still growing (e.g. Safari's fullscreen animation): wider container
      const img = host.querySelector('.ci-before-after-before') as HTMLImageElement;
      define(host, { clientWidth: 1800, clientHeight: 939 });
      define(img, { offsetWidth: 1800, offsetHeight: 939 });
      roCallbacks.forEach((cb) => cb([], {} as ResizeObserver));
      await frames();

      // photo 1252px wide centred in 1800 → 274px bars; still 35% of the photo
      expect(instance.getPosition()).toBeCloseTo(((274 + 0.35 * 1252) / 1800) * 100, 1);
      instance.destroy();
    } finally {
      globalThis.ResizeObserver = OriginalRO;
    }
  });
});
