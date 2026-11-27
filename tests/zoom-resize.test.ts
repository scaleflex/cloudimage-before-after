import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ZoomPanController } from '../src/zoom/zoom-pan';
import { resolveConfig } from '../src/core/config';

/**
 * Issue #2: zoom + fullscreen. Entering/exiting fullscreen resizes the
 * container; the pan offset (in px) must follow the new size so the same
 * part of the image stays in view.
 */
describe('ZoomPanController on container resize (issue #2)', () => {
  let container: HTMLElement;
  let viewport: HTMLElement;
  let roCallback: ResizeObserverCallback | null;
  const OriginalRO = globalThis.ResizeObserver;

  const setRect = (width: number, height: number) => {
    container.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width, height, right: width, bottom: height, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
  };

  const resize = (width: number, height: number) => {
    setRect(width, height);
    roCallback!(
      [{ contentRect: { width, height } } as ResizeObserverEntry],
      {} as ResizeObserver,
    );
  };

  /** Fraction (0..1) of the image width/height at the center of the visible area. */
  const visibleCenter = (zp: ZoomPanController, width: number, height: number) => {
    const { x, y } = zp.getPan();
    const z = zp.getZoom();
    return { x: (width / 2 - x) / z / width, y: (height / 2 - y) / z / height };
  };

  beforeEach(() => {
    roCallback = null;
    globalThis.ResizeObserver = class {
      constructor(cb: ResizeObserverCallback) { roCallback = cb; }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;

    container = document.createElement('div');
    viewport = document.createElement('div');
    container.appendChild(viewport);
    document.body.appendChild(container);
  });

  afterEach(() => {
    globalThis.ResizeObserver = OriginalRO;
    container.remove();
  });

  const create = () =>
    new ZoomPanController(
      viewport,
      container,
      resolveConfig({ beforeSrc: '/b.jpg', afterSrc: '/a.jpg', zoom: true, zoomMax: 4 }),
    );

  it('keeps pan within bounds after exiting fullscreen (images stay visible)', () => {
    setRect(1920, 1080);
    const zp = create();
    zp.setZoom(4, 960, 540);

    resize(800, 450);

    const { x, y } = zp.getPan();
    expect(x).toBeGreaterThanOrEqual(-800 * 3);
    expect(y).toBeGreaterThanOrEqual(-450 * 3);
    expect(viewport.style.transform).toBe(`translate(${x}px, ${y}px) scale(4)`);
    zp.destroy();
  });

  it('keeps the zoomed point centered when entering fullscreen', () => {
    setRect(800, 450);
    const zp = create();
    zp.setZoom(4, 400, 225);
    const before = visibleCenter(zp, 800, 450);

    resize(1920, 1080);

    const after = visibleCenter(zp, 1920, 1080);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
    zp.destroy();
  });

  it('keeps the zoomed point centered when exiting fullscreen', () => {
    setRect(1920, 1080);
    const zp = create();
    zp.setZoom(3, 600, 300); // off-center zoom
    const before = visibleCenter(zp, 1920, 1080);

    resize(800, 450);

    const after = visibleCenter(zp, 800, 450);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
    zp.destroy();
  });
});
