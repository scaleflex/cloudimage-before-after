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

  /**
   * Fixed-height host box (demo hero: 940×529, 16:9) with a taller 4:3 photo
   * (940×705, bottom cropped) ↔ fullscreen 1111×833 where the photo fills the
   * viewport. Pan must follow the photo, not the box: measured in Chrome, Firefox
   * and WebKit before the fix, the centre moved from y 0.222 to 0.167 on exit.
   */
  it('keeps the zoomed photo point centred when the photo box is taller than the viewport', () => {
    const photo = document.createElement('div');
    viewport.appendChild(photo);
    const rect = (w: number, h: number, left = 0, top = 0) =>
      ({ left, top, width: w, height: h, right: left + w, bottom: top + h, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
    // Rendered rects at the current transform (translate(pan) scale(zoom), origin 0 0)
    const lay = (vw: number, vh: number, pw: number, ph: number) => {
      setRect(vw, vh);
      viewport.getBoundingClientRect = () => {
        const { x, y } = zp.getPan();
        return rect(vw * zp.getZoom(), vh * zp.getZoom(), x, y);
      };
      photo.getBoundingClientRect = () => {
        const { x, y } = zp.getPan();
        return rect(pw * zp.getZoom(), ph * zp.getZoom(), x, y);
      };
    };
    /** Photo fraction at the centre of the visible (viewport) area. */
    const centre = (vw: number, vh: number, pw: number, ph: number) => {
      const { x, y } = zp.getPan();
      const z = zp.getZoom();
      return { x: (vw / 2 - x) / z / pw, y: (vh / 2 - y) / z / ph };
    };

    let zp!: ZoomPanController;
    setRect(1111, 833);
    zp = new ZoomPanController(
      viewport, container,
      resolveConfig({ beforeSrc: '/b.jpg', afterSrc: '/a.jpg', zoom: true, zoomMax: 4 }),
      undefined, undefined, undefined, photo,
    );
    lay(1111, 833, 1111, 833);
    zp.setContentTracking(true); // images loaded
    roCallback!([], {} as ResizeObserver);
    zp.setZoom(2.25, 300, 500);
    const inFs = centre(1111, 833, 1111, 833);

    lay(940, 529, 940, 705); // exit fullscreen
    roCallback!([], {} as ResizeObserver);
    const normal = centre(940, 529, 940, 705);
    expect(normal.x).toBeCloseTo(inFs.x, 6);
    expect(normal.y).toBeCloseTo(inFs.y, 6);

    lay(1111, 833, 1111, 833); // enter again
    roCallback!([], {} as ResizeObserver);
    const back = centre(1111, 833, 1111, 833);
    expect(back.x).toBeCloseTo(inFs.x, 6);
    expect(back.y).toBeCloseTo(inFs.y, 6);
    zp.destroy();
  });

  /**
   * Measured in Chromium before the fix: the loading placeholder (min-height 200px)
   * was taken as the photo box, so the load mapped the view 200 → 705 and dropped
   * it to the bottom (pan y -264.5 → -529).
   */
  it('zoomMin > 1: the images loading keep the resting view', () => {
    const photo = document.createElement('div');
    viewport.appendChild(photo);
    let photoHeight = 200; // loading placeholder (min-height)
    photo.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 940 * 2, height: photoHeight * 2, right: 0, bottom: 0, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    setRect(940, 529);
    const zp = new ZoomPanController(
      viewport, container,
      resolveConfig({ beforeSrc: '/b.jpg', afterSrc: '/a.jpg', zoom: true, zoomMin: 2, zoomMax: 4 }),
      undefined, undefined, undefined, photo,
    );
    roCallback!([], {} as ResizeObserver);
    expect(zp.isAtReset()).toBe(true);
    const before = zp.getPan();

    photoHeight = 705; // the before image loaded first: taller than the fixed-height box
    roCallback!([], {} as ResizeObserver);
    zp.setContentTracking(true); // both loaded
    roCallback!([], {} as ResizeObserver);

    expect(zp.getPan()).toEqual(before);
    expect(zp.isAtReset()).toBe(true);
    zp.destroy();
  });

  it('turning content tracking on settles a viewport resize that came with the load', () => {
    const photo = document.createElement('div');
    viewport.appendChild(photo);
    let h = 200; // container without a fixed height: it grows with the photo
    photo.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 940 * 2, height: h * 2, right: 0, bottom: 0, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    setRect(940, h);
    const zp = new ZoomPanController(
      viewport, container,
      resolveConfig({ beforeSrc: '/b.jpg', afterSrc: '/a.jpg', zoom: true, zoomMin: 2, zoomMax: 4 }),
      undefined, undefined, undefined, photo,
    );
    roCallback!([], {} as ResizeObserver);

    h = 705;
    setRect(940, h);
    zp.setContentTracking(true); // onImagesReady runs before the ResizeObserver
    roCallback!([], {} as ResizeObserver);

    expect(zp.isAtReset()).toBe(true); // centred in the new 940×705 box
    zp.destroy();
  });

  /**
   * Review 2026-11-30: a 16:9 box (800×450) with a 4:3 photo (800×600), zoomMin 2 at
   * rest. Keeping the photo point at the centre put the fullscreen view at
   * panY -270 instead of the centred -540, with reset active.
   */
  it('zoomMin > 1 at rest stays centred (reset inactive) across fullscreen with a cropped photo', () => {
    const photo = document.createElement('div');
    viewport.appendChild(photo);
    let ph = 600;
    let pw = 800;
    photo.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: pw * zp.getZoom(), height: ph * zp.getZoom(), right: 0, bottom: 0, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    setRect(800, 450);
    // eslint-disable-next-line prefer-const
    let zp: ZoomPanController = new ZoomPanController(
      viewport, container,
      resolveConfig({ beforeSrc: '/b.jpg', afterSrc: '/a.jpg', zoom: true, zoomMin: 2, zoomMax: 4 }),
      undefined, undefined, undefined, photo,
    );
    zp.setContentTracking(true);
    roCallback!([], {} as ResizeObserver);
    expect(zp.isAtReset()).toBe(true);

    pw = 1440; ph = 1080; // fullscreen: viewport sized to the photo
    resize(1440, 1080);
    expect(zp.isAtReset()).toBe(true);
    expect(zp.getPan()).toEqual({ x: -720, y: -540 });

    pw = 800; ph = 600; // back
    resize(800, 450);
    expect(zp.isAtReset()).toBe(true);
    zp.destroy();
  });

  it('ignores a non-finite zoom level', () => {
    setRect(800, 600);
    const zp = create();
    zp.setZoom(2, 400, 300);
    zp.setZoom(NaN);
    zp.setZoom(Infinity);
    expect(zp.getZoom()).toBe(2);
    expect(viewport.style.transform).not.toContain('NaN');
    zp.destroy();
  });

  it('a sub-pixel change of the box does not touch the pan', () => {
    setRect(800, 600);
    const zp = create();
    zp.setZoom(2, 200, 150);
    const pan = zp.getPan();
    const reasons: string[] = [];
    // re-create with a listener: count resize-driven transforms
    zp.destroy();
    const zp2 = new ZoomPanController(
      viewport, container,
      resolveConfig({ beforeSrc: '/b.jpg', afterSrc: '/a.jpg', zoom: true, zoomMax: 4 }),
      undefined, (r) => reasons.push(r),
    );
    zp2.setZoom(2, 200, 150);
    reasons.length = 0;
    resize(800.2, 599.9); // rect / zoom noise
    expect(zp2.getPan()).toEqual(pan);
    expect(reasons).toEqual([]);
    zp2.destroy();
  });

  it('snaps a level within float noise of zoomMin to it, so it counts as reset', () => {
    setRect(800, 600);
    const zp = create();
    zp.setZoom(2);
    zp.setZoom(1 + 1e-9, 400, 300); // e.g. after a run of ×1.1 / ×0.9 wheel steps
    expect(zp.getZoom()).toBe(1);
    expect(zp.isAtReset()).toBe(true);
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
