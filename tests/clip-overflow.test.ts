import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { CIBeforeAfterCore } from '../src/core/ci-before-after';
import type { CIBeforeAfterConfig } from '../src/core/types';
import type { ZoomPanController } from '../src/zoom/zoom-pan';

/**
 * A container with a fixed height that is shorter than the photo (e.g. the demo
 * hero: 940×529 box, 800×600 photo → the photo box is 940×705 and its bottom is
 * cropped). The clip lives in the photo box, the divider in the container, so the
 * clip % must be taken of the photo box. Measured in Chrome/Firefox/WebKit before
 * the fix: in vertical mode the clip edge was 70.4px below the divider at 40%.
 */
const C = { w: 940, h: 529 };
const PHOTO = { w: 940, h: 705 };

const define = (el: object, props: Record<string, unknown>) => {
  for (const [k, v] of Object.entries(props)) {
    Object.defineProperty(el, k, { configurable: true, get: () => v });
  }
};
const rect = (w: number, h: number, left = 0, top = 0) =>
  ({ left, top, width: w, height: h, right: left + w, bottom: top + h, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
const tick = (ms = 5) => new Promise((r) => setTimeout(r, ms));
const clipTop = (el: HTMLElement) => parseFloat(el.style.clipPath.match(/inset\(([\d.]+)% 0 0 0\)/)![1]);

describe('clip edge when the photo box overflows a fixed-height container', () => {
  let host: HTMLElement;
  let roCallbacks: ResizeObserverCallback[];
  const OriginalRO = globalThis.ResizeObserver;
  const fireRO = () => roCallbacks.forEach((cb) => cb([], {} as ResizeObserver));

  beforeEach(() => {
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
    host.remove();
  });

  /** Lay out: container and viewport C, photo box (clip) PHOTO, rendered at `zoom` shifted by `panY`. */
  const layout = (zoom = 1, photo = PHOTO, panY = 0) => {
    host.getBoundingClientRect = () => rect(C.w, C.h);
    define(host, { clientWidth: C.w, clientHeight: C.h, offsetWidth: C.w, offsetHeight: C.h, clientLeft: 0, clientTop: 0 });
    const viewport = host.querySelector('.ci-before-after-viewport') as HTMLElement;
    viewport.getBoundingClientRect = () => rect(C.w * zoom, C.h * zoom, 0, panY);
    define(viewport, { offsetWidth: C.w, offsetHeight: C.h, offsetLeft: 0, offsetTop: 0, offsetParent: host });
    const clip = host.querySelector('.ci-before-after-clip') as HTMLElement;
    clip.getBoundingClientRect = () => rect(photo.w * zoom, photo.h * zoom, 0, panY);
    define(clip, { offsetWidth: photo.w, offsetHeight: photo.h });
    return clip;
  };

  const create = (extra: Partial<CIBeforeAfterConfig> = {}) =>
    new CIBeforeAfterCore(host, {
      beforeSrc: '/b.jpg', afterSrc: '/a.jpg', orientation: 'vertical', animate: false, lazyLoad: false,
      fullscreenButton: false, ...extra,
    });

  it('vertical, zoom off: the clip edge is on the divider', async () => {
    const instance = create();
    const clip = layout();
    fireRO();
    await tick();
    instance.setPosition(40);
    // divider at 40% of 529 = 211.6px → 30.01% of the 705px photo box
    expect(clipTop(clip)).toBeCloseTo((0.4 * C.h / PHOTO.h) * 100, 4);
    instance.destroy();
  });

  it('vertical, zoomed and panned: the clip edge is on the divider', async () => {
    const instance = create({ zoom: true });
    const clip = layout();
    fireRO();
    await tick();
    instance.setZoom(2);
    const zp = (instance as unknown as { zoomPan: ZoomPanController }).zoomPan;
    zp.setPan(0, -200);
    layout(2, PHOTO, -200);
    fireRO();
    instance.setPosition(40);
    // screen 211.6px → untransformed (211.6 + 200) / 2 = 205.8px of the 705px box
    expect(clipTop(clip)).toBeCloseTo(((0.4 * C.h + 200) / 2 / PHOTO.h) * 100, 4);
    instance.destroy();
  });

  it('follows the photo box when it changes size (e.g. the image loads)', async () => {
    const instance = create();
    const clip = layout(1, { w: C.w, h: C.h });
    fireRO();
    await tick();
    instance.setPosition(40);
    expect(clipTop(clip)).toBeCloseTo(40, 4);
    layout();
    fireRO();
    expect(clipTop(clip)).toBeCloseTo((0.4 * C.h / PHOTO.h) * 100, 4);
    instance.destroy();
  });

  it('horizontal is unaffected (the photo box is as wide as the container)', async () => {
    const instance = create({ orientation: 'horizontal' });
    const clip = layout();
    fireRO();
    await tick();
    instance.setPosition(40);
    expect(parseFloat(clip.style.clipPath.match(/inset\(0 0 0 ([\d.]+)%\)/)![1])).toBeCloseTo(40, 4);
    instance.destroy();
  });
});
