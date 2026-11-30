import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ZoomPanController } from '../src/zoom/zoom-pan';
import { measureViewportBox } from '../src/utils/viewport-box';
import { isControlTarget } from '../src/utils/events';
import { CIBeforeAfterCore } from '../src/core/ci-before-after';
import { resolveConfig } from '../src/core/config';

/**
 * In fullscreen the photo (viewport) is centred and can be shorter than the
 * container — wide photos on a landscape screen, most photos on a portrait /
 * mobile screen. Zoom must work in the viewport's own box, not the container's.
 * Layout measured in Chrome (684×939 window, 3:1 photo): viewport 684×228 at top 356.
 * Before the fix "+" zoomed towards a point below the photo (v = 1.02 instead of 0.5).
 */
const CONTAINER = { w: 684, h: 939 };
const VIEWPORT = { w: 684, h: 228, x: 0, y: 356 };

function define(el: object, props: Record<string, unknown>) {
  for (const [k, v] of Object.entries(props)) {
    Object.defineProperty(el, k, { configurable: true, get: () => v });
  }
}

function letterbox(container: HTMLElement, viewport: HTMLElement) {
  container.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: CONTAINER.w, height: CONTAINER.h, right: CONTAINER.w, bottom: CONTAINER.h, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
  define(container, { clientWidth: CONTAINER.w, clientHeight: CONTAINER.h, clientLeft: 0, clientTop: 0 });
  define(viewport, { offsetWidth: VIEWPORT.w, offsetHeight: VIEWPORT.h, offsetLeft: VIEWPORT.x, offsetTop: VIEWPORT.y, offsetParent: container });
}

/** Screen (container) position of a viewport-local point after the current transform. */
const toScreen = (zp: ZoomPanController, lx: number, ly: number) => {
  const { x, y } = zp.getPan();
  const z = zp.getZoom();
  return { x: VIEWPORT.x + x + z * lx, y: VIEWPORT.y + y + z * ly };
};

describe('zoom inside a letterboxed (fullscreen) viewport', () => {
  let container: HTMLElement;
  let viewport: HTMLElement;
  let roCallbacks: ResizeObserverCallback[];
  const OriginalRO = globalThis.ResizeObserver;
  /** What the browser does when the layout changes (e.g. entering fullscreen). */
  const fireResize = () => roCallbacks.forEach((cb) => cb([], {} as ResizeObserver));

  beforeEach(() => {
    roCallbacks = [];
    globalThis.ResizeObserver = class {
      constructor(cb: ResizeObserverCallback) { roCallbacks.push(cb); }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    container = document.createElement('div');
    viewport = document.createElement('div');
    container.appendChild(viewport);
    document.body.appendChild(container);
    letterbox(container, viewport);
  });
  afterEach(() => {
    globalThis.ResizeObserver = OriginalRO;
    container.remove();
  });

  const create = (onTransformChange?: () => void) =>
    new ZoomPanController(
      viewport, container, resolveConfig({ beforeSrc: 'b', afterSrc: 'a', zoom: true, zoomMax: 8 }),
      undefined, onTransformChange,
    );

  it('"+" keeps the centre of the photo in place', () => {
    const zp = create();
    zp.zoomIn();
    const centre = toScreen(zp, VIEWPORT.w / 2, VIEWPORT.h / 2);
    expect(centre.x).toBeCloseTo(VIEWPORT.x + VIEWPORT.w / 2, 6);
    expect(centre.y).toBeCloseTo(VIEWPORT.y + VIEWPORT.h / 2, 6);
    zp.destroy();
  });

  it('Ctrl+wheel keeps the photo point under the cursor in place', () => {
    const zp = create();
    const clientX = 200;
    const clientY = VIEWPORT.y + 60; // over the photo
    zp.handleWheel(new WheelEvent('wheel', { ctrlKey: true, deltaY: -100, clientX, clientY }));
    const p = toScreen(zp, clientX - VIEWPORT.x, clientY - VIEWPORT.y);
    expect(p.x).toBeCloseTo(clientX, 6);
    expect(p.y).toBeCloseTo(clientY, 6);
    zp.destroy();
  });

  it('pan is clamped to the photo, never showing the bars inside the viewport', () => {
    const zp = create();
    zp.setZoom(2, VIEWPORT.w / 2, VIEWPORT.h / 2);
    zp.pan(0, -10_000);
    expect(zp.getPan().y).toBeCloseTo(-VIEWPORT.h * (2 - 1), 6);
    zp.pan(0, 10_000);
    expect(zp.getPan().y).toBe(0);
    zp.destroy();
  });

  it('rescales pan with the viewport (not the container) when the layout changes', () => {
    const zp = create();
    zp.setZoom(2, VIEWPORT.w / 2, VIEWPORT.h / 2);
    const before = zp.getPan();
    // Exit fullscreen: viewport fills a 342×114 container (half the size)
    define(container, { clientWidth: 342, clientHeight: 114 });
    container.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 342, height: 114, right: 342, bottom: 114, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    define(viewport, { offsetWidth: 342, offsetHeight: 114, offsetLeft: 0, offsetTop: 0 });
    fireResize();
    expect(zp.getPan().x).toBeCloseTo(before.x / 2, 6);
    expect(zp.getPan().y).toBeCloseTo(before.y / 2, 6);
    zp.destroy();
  });

  it('re-syncs the clip when only the viewport offset changes', () => {
    const onChange = vi.fn();
    const zp = create(onChange);
    define(viewport, { offsetTop: 300 });
    fireResize();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(zp.getViewportBox().y).toBe(300);
    fireResize(); // nothing changed → no extra sync
    expect(onChange).toHaveBeenCalledTimes(1);
    zp.destroy();
  });

  it('re-syncs the clip when only the viewport size changes while unzoomed', () => {
    const onChange = vi.fn();
    const zp = create(onChange);
    define(viewport, { offsetHeight: 300 });
    fireResize();
    expect(onChange).toHaveBeenCalledTimes(1);
    zp.destroy();
  });

  it('measures with sub-pixel precision, taking the rendered transform out', () => {
    container.getBoundingClientRect = () =>
      ({ left: 10, top: 20, width: 684.6, height: 939.4, right: 694.6, bottom: 959.4, x: 10, y: 20, toJSON: () => ({}) }) as DOMRect;
    define(container, { offsetWidth: 0, offsetHeight: 0 });
    // Rendered at zoom 2, pan (-100, -50): rect = layout box scaled and shifted
    viewport.getBoundingClientRect = () =>
      ({ left: 10 - 100, top: 20 + 355.7 - 50, width: 684.6 * 2, height: 228.2 * 2, right: 0, bottom: 0, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    const box = measureViewportBox(viewport, container, { zoom: 2, panX: -100, panY: -50 });
    expect(box.width).toBeCloseTo(684.6, 6);
    expect(box.height).toBeCloseTo(228.2, 6);
    expect(box.x).toBeCloseTo(0, 6);
    expect(box.y).toBeCloseTo(355.7, 6);
    expect(box.containerHeight).toBeCloseTo(939.4, 6);
  });

  it('keeps the pan while the slider is hidden (display: none) and shown again', () => {
    const zp = create();
    zp.setZoom(2, VIEWPORT.w / 2, VIEWPORT.h / 2);
    zp.pan(-200, -100);
    const before = zp.getPan();

    define(viewport, { offsetWidth: 0, offsetHeight: 0, offsetLeft: 0, offsetTop: 0 });
    container.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    define(container, { clientWidth: 0, clientHeight: 0 });
    fireResize();
    expect(zp.getPan()).toEqual(before);

    letterbox(container, viewport);
    fireResize();
    expect(zp.getPan()).toEqual(before);
    zp.destroy();
  });

  it('works in layout px under a scaled ancestor (e.g. a modal opening at scale 0.5)', () => {
    // Layout 684×228 at top 356, rendered at half size
    container.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 342, height: 469.5, right: 342, bottom: 469.5, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    define(container, { offsetWidth: 684, offsetHeight: 939 });
    viewport.getBoundingClientRect = () =>
      ({ left: 0, top: 178, width: 342, height: 114, right: 342, bottom: 292, x: 0, y: 178, toJSON: () => ({}) }) as DOMRect;
    const box = measureViewportBox(viewport, container);
    expect(box.width).toBeCloseTo(684, 6);
    expect(box.height).toBeCloseTo(228, 6);
    expect(box.y).toBeCloseTo(356, 6);

    const zp = create();
    zp.setZoom(2, 342, 114);
    zp.pan(-10_000, 0);
    expect(zp.getPan().x).toBeCloseTo(-684, 6); // the whole zoomed photo is reachable
    // A screen point maps to layout px: (100, 178 + 50) on screen = (200, 100) in the photo
    expect(zp.toLocal(100, 228)).toEqual({ x: 200, y: 100 });
    zp.destroy();
  });

  it('the gap between zoom buttons counts as a control, not the photo', () => {
    const panel = document.createElement('div');
    panel.className = 'ci-before-after-zoom-controls';
    container.appendChild(panel);
    const e = new MouseEvent('dblclick', { bubbles: true });
    Object.defineProperty(e, 'target', { value: panel });
    expect(isControlTarget(e, container)).toBe(true);
  });

  it('zoomMin > 1 starts at the minimum, centred, and reset has nothing to do', () => {
    const zp = new ZoomPanController(viewport, container, resolveConfig({ beforeSrc: 'b', afterSrc: 'a', zoom: true, zoomMin: 2, zoomMax: 8 }));
    expect(zp.getZoom()).toBe(2);
    expect(zp.getPan()).toEqual({ x: -VIEWPORT.w / 2, y: -VIEWPORT.h / 2 });
    expect(zp.isAtReset()).toBe(true);
    zp.pan(-50, 0);
    expect(zp.isAtReset()).toBe(false);
    zp.resetZoom();
    expect(zp.getPan()).toEqual({ x: -VIEWPORT.w / 2, y: -VIEWPORT.h / 2 });
    zp.destroy();
  });

  it('an update() that changes nothing does not cut a running zoom transition short', () => {
    const config = resolveConfig({ beforeSrc: 'b', afterSrc: 'a', zoom: true, zoomMax: 8 });
    const zp = new ZoomPanController(viewport, container, config);
    zp.zoomIn();
    expect(viewport.style.transition).toContain('transform');
    zp.updateConfig({ ...config });
    expect(viewport.style.transition).toContain('transform');
    zp.destroy();
  });

  it('double-click zooms around the clicked photo point', () => {
    const instance = new CIBeforeAfterCore(container, { beforeSrc: '/b.jpg', afterSrc: '/a.jpg', zoom: true });
    const vp = container.querySelector('.ci-before-after-viewport') as HTMLElement;
    letterbox(container, vp);
    fireResize();

    const clientX = 300;
    const clientY = VIEWPORT.y + 50;
    vp.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX, clientY }));

    const m = vp.style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([\d.]+)\)/)!;
    const [px, py, z] = [Number(m[1]), Number(m[2]), Number(m[3])];
    expect(VIEWPORT.y + py + z * (clientY - VIEWPORT.y)).toBeCloseTo(clientY, 6);
    expect(VIEWPORT.x + px + z * (clientX - VIEWPORT.x)).toBeCloseTo(clientX, 6);
    instance.destroy();
  });

  it('vertical orientation: the clip edge matches the divider in a letterboxed viewport', () => {
    const instance = new CIBeforeAfterCore(container, {
      beforeSrc: '/b.jpg', afterSrc: '/a.jpg', zoom: true, orientation: 'vertical', initialPosition: 50,
    });
    const vp = container.querySelector('.ci-before-after-viewport') as HTMLElement;
    letterbox(container, vp);
    fireResize();
    instance.setPosition(45); // divider at 422.55px of the 939px container, inside the photo (356–584)

    const clip = container.querySelector('.ci-before-after-clip') as HTMLElement;
    const inset = parseFloat(clip.style.clipPath.match(/inset\(([\d.]+)% 0 0 0\)/)![1]);
    // clip edge (in the 228px photo, offset 356) must sit at the divider
    expect(VIEWPORT.y + (inset / 100) * VIEWPORT.h).toBeCloseTo(0.45 * CONTAINER.h, 6);
    instance.destroy();
  });

  it('vertical orientation without zoom: the clip edge still matches the divider', () => {
    const instance = new CIBeforeAfterCore(container, {
      beforeSrc: '/b.jpg', afterSrc: '/a.jpg', zoom: false, orientation: 'vertical', initialPosition: 50,
    });
    const vp = container.querySelector('.ci-before-after-viewport') as HTMLElement;
    letterbox(container, vp);
    fireResize();
    instance.setPosition(45);

    const clip = container.querySelector('.ci-before-after-clip') as HTMLElement;
    const inset = parseFloat(clip.style.clipPath.match(/inset\(([\d.]+)% 0 0 0\)/)![1]);
    expect(VIEWPORT.y + (inset / 100) * VIEWPORT.h).toBeCloseTo(0.45 * CONTAINER.h, 6);
    instance.destroy();
  });

  it('wraps the viewport in a frame that clips the zoomed photo to its box', () => {
    const instance = new CIBeforeAfterCore(container, { beforeSrc: '/b.jpg', afterSrc: '/a.jpg', zoom: true });
    const vp = container.querySelector('.ci-before-after-viewport') as HTMLElement;
    expect(vp.parentElement?.classList.contains('ci-before-after-frame')).toBe(true);
    expect(vp.parentElement?.parentElement).toBe(container);
    instance.destroy();
  });

  it('gives the viewport the photo ratio, so fullscreen can size it to the photo', async () => {
    const instance = new CIBeforeAfterCore(container, { beforeSrc: '/b.jpg', afterSrc: '/a.jpg', lazyLoad: false });
    await new Promise((r) => setTimeout(r, 10)); // images "load" (tests/setup.ts: 800×600)
    const frame = container.querySelector('.ci-before-after-frame') as HTMLElement;
    expect(frame.style.getPropertyValue('--ci-before-after-ratio')).toBe(String(800 / 600));
    instance.destroy();
  });
});
