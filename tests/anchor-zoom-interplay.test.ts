import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CIBeforeAfterCore } from '../src/core/ci-before-after';
import { ZoomPanController } from '../src/zoom/zoom-pan';
import { resolveConfig } from '../src/core/config';
import { positionToImageFraction, type AnchorGeometry } from '../src/utils/image-anchor';
import type { CIBeforeAfterConfig } from '../src/core/types';

const define = (el: object, props: Record<string, unknown>) => {
  for (const [k, v] of Object.entries(props)) {
    Object.defineProperty(el, k, { configurable: true, get: () => v });
  }
};
const rect = (w: number, h: number, left = 0, top = 0) =>
  ({ left, top, width: w, height: h, right: left + w, bottom: top + h, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
const frames = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
const tick = (ms = 5) => new Promise((r) => setTimeout(r, ms));

/**
 * The fullscreen photo anchor and zoom both react to resizes and re-renders.
 * Same geometry as fullscreen-anchor.test.ts (800×600 photo, Chrome-measured
 * demo hero: normal 940×529 cover, fullscreen 1690×939 contain).
 */
describe('fullscreen anchor with update() and zoom', () => {
  let host: HTMLElement;
  let fsElement: Element | null = null;
  let roCallbacks: ResizeObserverCallback[] = [];
  const OriginalRO = globalThis.ResizeObserver;
  const fireRO = () => roCallbacks.forEach((cb) => cb([], {} as ResizeObserver));

  const layout = (mode: 'normal' | 'fullscreen', ch = 529, bh = 705) => {
    const viewport = host.querySelector('.ci-before-after-viewport') as HTMLElement;
    const wrapper = host.querySelector('.ci-before-after-wrapper') as HTMLElement;
    const img = host.querySelector('.ci-before-after-before') as HTMLImageElement;
    const [cw, chh, bw, bhh, fit] = mode === 'normal' ? [940, ch, 940, bh, 'cover'] : [1690, 939, 1690, 939, 'contain'];
    define(host, { clientWidth: cw, clientHeight: chh });
    define(viewport, { offsetLeft: 0, offsetTop: 0, offsetParent: host });
    define(wrapper, { offsetLeft: 0, offsetTop: 0, offsetParent: viewport });
    define(img, { offsetLeft: 0, offsetTop: 0, offsetParent: wrapper, offsetWidth: bw, offsetHeight: bhh });
    img.dataset.fit = fit;
  };

  const switchFullscreen = async (on: boolean) => {
    layout(on ? 'fullscreen' : 'normal');
    fsElement = on ? host : null;
    document.dispatchEvent(new Event('fullscreenchange'));
    fireRO();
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
    roCallbacks = [];
    globalThis.ResizeObserver = class {
      constructor(cb: ResizeObserverCallback) { roCallbacks.push(cb); }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    host = document.createElement('div');
    document.body.appendChild(host);
  });

  afterEach(() => {
    globalThis.ResizeObserver = OriginalRO;
    vi.restoreAllMocks();
    fsElement = null;
    host.remove();
    delete (document as unknown as Record<string, unknown>).fullscreenEnabled;
    delete (document as unknown as Record<string, unknown>).fullscreenElement;
  });

  const create = (extra: Partial<CIBeforeAfterConfig> = {}) => {
    const instance = new CIBeforeAfterCore(host, {
      beforeSrc: '/before.jpg', afterSrc: '/after.jpg', fullscreenButton: true, animate: false, lazyLoad: false, ...extra,
    });
    layout('normal');
    fireRO();
    return instance;
  };
  const inFullscreen35 = ((219 + 0.35 * 1252) / 1690) * 100;

  it('update() from onFullscreenChange (e.g. a React re-render) does not cancel the restore', async () => {
    let instance!: CIBeforeAfterCore;
    instance = create({ onFullscreenChange: () => instance.update({ theme: 'dark' }) });
    await tick();
    instance.setPosition(35);

    await switchFullscreen(true);
    expect(instance.getPosition()).toBeCloseTo(inFullscreen35, 1);
    await switchFullscreen(false);
    expect(instance.getPosition()).toBeCloseTo(35, 3);
    instance.destroy();
  });

  it('a clamped anchor survives update() re-renders', async () => {
    const instance = create({ orientation: 'vertical' });
    await tick();
    await switchFullscreen(true);
    instance.setPosition(90);
    await switchFullscreen(false);
    expect(instance.getPosition()).toBe(100);

    instance.update({ theme: 'dark' });
    await switchFullscreen(true);
    expect(instance.getPosition()).toBeCloseTo(90, 1);
    instance.destroy();
  });

  it('with zoom, a trailing resize after a clamped restore keeps the anchor', async () => {
    const instance = create({ orientation: 'vertical', zoom: true });
    await tick();
    await switchFullscreen(true);
    instance.setPosition(90);
    await switchFullscreen(false);
    expect(instance.getPosition()).toBe(100);

    layout('normal', 530, 706);
    fireRO();
    await frames();
    await switchFullscreen(true);
    expect(instance.getPosition()).toBeCloseTo(90, 1);
    instance.destroy();
  });

  it('zoomed + panned: a resize reported before fullscreenchange gives the same result', async () => {
    const run = async (roFirst: boolean) => {
      host.innerHTML = '';
      roCallbacks = [];
      const instance = create({ zoom: true });
      await tick();
      instance.setZoom(2);
      (instance as unknown as { zoomPan: ZoomPanController }).zoomPan.setPan(-300, -100);
      instance.setPosition(35);
      layout('fullscreen');
      fsElement = host;
      if (roFirst) fireRO();
      document.dispatchEvent(new Event('fullscreenchange'));
      if (!roFirst) fireRO();
      await frames();
      await frames();
      const position = instance.getPosition();
      instance.destroy();
      fsElement = null;
      return position;
    };
    const normalOrder = await run(false);
    const resizeFirst = await run(true);
    expect(resizeFirst).toBeCloseTo(normalOrder, 1);
  });

  it('a trailing resize while the handle is held does not move it', async () => {
    host.getBoundingClientRect = () => rect(940, 529);
    const instance = create();
    await tick();
    instance.setPosition(35);
    await switchFullscreen(true);
    await switchFullscreen(false);

    const handle = host.querySelector('.ci-before-after-handle') as HTMLElement;
    handle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    // Trailing resize within the settle window that moves the photo under the divider
    // (narrower box: cover now crops the photo left/right)
    const img = host.querySelector('.ci-before-after-before') as HTMLImageElement;
    define(host, { clientWidth: 800, clientHeight: 529 });
    define(img, { offsetWidth: 800, offsetHeight: 705 });
    fireRO();
    await frames();

    expect(instance.getPosition()).toBeCloseTo(35, 5);
    window.dispatchEvent(new MouseEvent('mouseup'));
    instance.destroy();
  });

  it('the fullscreen photo ratio class is set only once the ratio is known', async () => {
    const instance = create();
    const frame = host.querySelector('.ci-before-after-frame') as HTMLElement;
    await tick();
    expect(frame.classList.contains('ci-before-after-frame--has-ratio')).toBe(true);
    instance.destroy();
  });
});

describe('zoomMin > 1 and zoom gestures', () => {
  let container: HTMLElement;
  const OriginalRO = globalThis.ResizeObserver;

  beforeEach(() => {
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    container = document.createElement('div');
    document.body.appendChild(container);
    container.getBoundingClientRect = () => rect(600, 400);
    define(container, { clientWidth: 600, clientHeight: 400, offsetWidth: 600, offsetHeight: 400 });
  });
  afterEach(() => {
    globalThis.ResizeObserver = OriginalRO;
    container.remove();
  });

  const layoutViewport = () => {
    const vp = container.querySelector('.ci-before-after-viewport') as HTMLElement;
    define(vp, { offsetWidth: 600, offsetHeight: 400, offsetLeft: 0, offsetTop: 0 });
    return vp;
  };

  it('starts zoomed with the clip edge on the divider', () => {
    // Lay out the viewport before the zoom controller measures it
    const proto = HTMLElement.prototype;
    const ow = Object.getOwnPropertyDescriptor(proto, 'offsetWidth')!;
    const oh = Object.getOwnPropertyDescriptor(proto, 'offsetHeight')!;
    Object.defineProperty(proto, 'offsetWidth', { configurable: true, get() { return this.classList?.contains('ci-before-after-viewport') ? 600 : 0; } });
    Object.defineProperty(proto, 'offsetHeight', { configurable: true, get() { return this.classList?.contains('ci-before-after-viewport') ? 400 : 0; } });
    try {
      const instance = new CIBeforeAfterCore(container, {
        beforeSrc: '/b.jpg', afterSrc: '/a.jpg', zoom: true, zoomMin: 2, initialPosition: 30, animate: false, lazyLoad: false,
      });
      expect(instance.getZoom()).toBe(2);
      const clip = container.querySelector('.ci-before-after-clip') as HTMLElement;
      // 30% of 600 = 180px on screen; zoomed ×2 around the centre (pan −300) → 240px of 600 = 40%
      expect(parseFloat(clip.style.clipPath.match(/inset\(0 0 0 ([\d.]+)%\)/)![1])).toBeCloseTo(40, 6);
      instance.destroy();
    } finally {
      Object.defineProperty(proto, 'offsetWidth', ow);
      Object.defineProperty(proto, 'offsetHeight', oh);
    }
  });

  it('raising zoomMin at runtime rests centred, like at start', () => {
    const viewport = document.createElement('div');
    container.appendChild(viewport);
    define(viewport, { offsetWidth: 600, offsetHeight: 400, offsetLeft: 0, offsetTop: 0 });
    const base = { beforeSrc: 'b', afterSrc: 'a', zoom: true, zoomMax: 8 };
    const zp = new ZoomPanController(viewport, container, resolveConfig(base));
    zp.updateConfig(resolveConfig({ ...base, zoomMin: 2 }));
    expect(zp.getZoom()).toBe(2);
    expect(zp.getPan()).toEqual({ x: -300, y: -200 });
    expect(zp.isAtReset()).toBe(true);
    zp.destroy();
  });

  it('the click that ends a pan does not move the divider in click mode', () => {
    const instance = new CIBeforeAfterCore(container, {
      beforeSrc: '/b.jpg', afterSrc: '/a.jpg', zoom: true, mode: 'click', initialPosition: 50, animate: false, lazyLoad: false,
    });
    layoutViewport();
    instance.setZoom(2);
    const img = container.querySelector('.ci-before-after-before') as HTMLElement;
    img.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 300, clientY: 200 }));
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 200, clientY: 200 }));
    window.dispatchEvent(new MouseEvent('mouseup', { clientX: 200, clientY: 200 }));
    img.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 200, clientY: 200 }));
    expect(instance.getPosition()).toBe(50);

    // A real click later still works
    return tick().then(() => {
      img.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 150, clientY: 200 }));
      expect(instance.getPosition()).toBeCloseTo(25, 6);
      instance.destroy();
    });
  });

  it('pan follows the pointer under a scaled ancestor (deltas in layout px)', () => {
    container.getBoundingClientRect = () => rect(300, 200); // rendered at scale 0.5
    const instance = new CIBeforeAfterCore(container, {
      beforeSrc: '/b.jpg', afterSrc: '/a.jpg', zoom: true, animate: false, lazyLoad: false,
    });
    layoutViewport();
    instance.setZoom(2);
    const zp = (instance as unknown as { zoomPan: ZoomPanController }).zoomPan;
    zp.setPan(-200, -100);
    const img = container.querySelector('.ci-before-after-before') as HTMLElement;
    img.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 150, clientY: 100 }));
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 140, clientY: 100 }));
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 100, clientY: 100 }));
    window.dispatchEvent(new MouseEvent('mouseup'));
    // 50 screen px dragged = 100 layout px of pan
    expect(zp.getPan().x).toBeCloseTo(-200 - 100, 6);
    instance.destroy();
  });
});

describe('object-position forms', () => {
  // cover 200×150 in a 1000×1000 box → photo 1333.3px wide, free = −333.3px
  const g = (objectPosition: string): AnchorGeometry => ({
    containerSize: 1000, viewportOffset: 0, imageOffset: 0, boxMain: 1000, boxCross: 1000,
    naturalMain: 200, naturalCross: 150, objectFit: 'cover', objectPosition, zoom: 1, pan: 0,
  });
  const size = 200 * (1000 / 150);
  const free = 1000 - size;
  const fractionFor = (start: number) => (500 - start) / size;

  it.each([
    ['calc(50% + -10px)', free * 0.5 - 10],
    ['+10px', 10],
    ['1e1px', 10],
    ['calc(10% - 1.5e1px)', free * 0.1 - 15],
    ['CALC(100% - 10px)', free - 10],
  ])('%s', (pos, start) => {
    expect(positionToImageFraction(50, g(pos))).toBeCloseTo(fractionFor(start), 6);
  });

  it('unknown values fall back to the centre', () => {
    expect(positionToImageFraction(50, g('constructor'))).toBeCloseTo(fractionFor(free / 2), 6);
    expect(positionToImageFraction(50, g('10em'))).toBeCloseTo(fractionFor(free / 2), 6);
  });
});
