import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CIBeforeAfterCore } from '../src/core/ci-before-after';

describe('Zoom & Pan', () => {
  let container: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  it('should return zoom level 1 by default', () => {
    const instance = new CIBeforeAfterCore(container, {
      beforeSrc: '/before.jpg',
      afterSrc: '/after.jpg',
    });

    expect(instance.getZoom()).toBe(1);
    instance.destroy();
  });

  it('should create zoom controls when zoom is enabled', () => {
    const instance = new CIBeforeAfterCore(container, {
      beforeSrc: '/before.jpg',
      afterSrc: '/after.jpg',
      zoom: true,
    });

    expect(container.querySelector('.ci-before-after-zoom-controls')).toBeTruthy();
    expect(container.querySelector('.ci-before-after-zoom-in')).toBeTruthy();
    expect(container.querySelector('.ci-before-after-zoom-out')).toBeTruthy();
    expect(container.querySelector('.ci-before-after-zoom-reset')).toBeTruthy();
    instance.destroy();
  });

  it('should not create zoom controls when zoom is disabled', () => {
    const instance = new CIBeforeAfterCore(container, {
      beforeSrc: '/before.jpg',
      afterSrc: '/after.jpg',
      zoom: false,
    });

    expect(container.querySelector('.ci-before-after-zoom-controls')).toBeFalsy();
    instance.destroy();
  });

  it('should create scroll hint when zoom and scrollHint enabled', () => {
    const instance = new CIBeforeAfterCore(container, {
      beforeSrc: '/before.jpg',
      afterSrc: '/after.jpg',
      zoom: true,
      scrollHint: true,
    });

    expect(container.querySelector('.ci-before-after-scroll-hint')).toBeTruthy();
    instance.destroy();
  });

  describe('controls do not trigger container gestures (issue #1)', () => {
    const rapidClick = (el: Element) => {
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2 }));
      el.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, detail: 2 }));
    };

    it('rapid clicks on "+" keep zooming in instead of toggling', () => {
      const instance = new CIBeforeAfterCore(container, {
        beforeSrc: '/before.jpg',
        afterSrc: '/after.jpg',
        zoom: true,
        zoomMax: 10,
      });
      const zoomIn = container.querySelector('.ci-before-after-zoom-in')!;

      rapidClick(zoomIn);

      expect(instance.getZoom()).toBeCloseTo(1.5 * 1.5);
      instance.destroy();
    });

    it('double-click on "-" does not toggle zoom', () => {
      const instance = new CIBeforeAfterCore(container, {
        beforeSrc: '/before.jpg',
        afterSrc: '/after.jpg',
        zoom: true,
      });
      const zoomOut = container.querySelector('.ci-before-after-zoom-out')!;

      rapidClick(zoomOut);

      expect(instance.getZoom()).toBe(1);
      instance.destroy();
    });

    it('clicking a zoom control in click mode does not move the handle', () => {
      const instance = new CIBeforeAfterCore(container, {
        beforeSrc: '/before.jpg',
        afterSrc: '/after.jpg',
        zoom: true,
        mode: 'click',
        initialPosition: 50,
      });
      container.getBoundingClientRect = () =>
        ({ left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
      const zoomIn = container.querySelector('.ci-before-after-zoom-in')!;

      zoomIn.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 0, clientY: 0 }));

      expect(instance.getPosition()).toBe(50);
      instance.destroy();
    });

    it('double-click on the image area still toggles zoom', () => {
      const instance = new CIBeforeAfterCore(container, {
        beforeSrc: '/before.jpg',
        afterSrc: '/after.jpg',
        zoom: true,
      });
      const viewport = container.querySelector('.ci-before-after-viewport')!;

      viewport.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));

      expect(instance.getZoom()).toBeGreaterThan(1);
      instance.destroy();
    });
  });

  describe('zoom controls disabled state at limits', () => {
    const create = (extra: Record<string, unknown> = {}) =>
      new CIBeforeAfterCore(container, {
        beforeSrc: '/before.jpg',
        afterSrc: '/after.jpg',
        zoom: true,
        ...extra,
      });
    const btn = (cls: string) => container.querySelector(`.ci-before-after-${cls}`)!;
    const isDisabled = (cls: string) => btn(cls).getAttribute('aria-disabled') === 'true';

    it('disables "-" at minimum zoom on init, "+" stays enabled', () => {
      const instance = create();
      expect(isDisabled('zoom-out')).toBe(true);
      expect(isDisabled('zoom-in')).toBe(false);
      instance.destroy();
    });

    it('disables "+" once max zoom is reached and enables "-"', () => {
      const instance = create({ zoomMax: 2 });
      (btn('zoom-in') as HTMLElement).click();
      (btn('zoom-in') as HTMLElement).click();
      expect(instance.getZoom()).toBe(2);
      expect(isDisabled('zoom-in')).toBe(true);
      expect(isDisabled('zoom-out')).toBe(false);
      instance.destroy();
    });

    it('re-enables buttons when zoom changes through other paths', () => {
      const instance = create({ zoomMax: 2 });
      instance.setZoom(2);
      expect(isDisabled('zoom-in')).toBe(true);
      instance.resetZoom();
      expect(isDisabled('zoom-in')).toBe(false);
      expect(isDisabled('zoom-out')).toBe(true);
      instance.destroy();
    });

    it('updates state when zoomMax changes via update()', () => {
      const instance = create({ zoomMax: 4 });
      instance.setZoom(2);
      expect(isDisabled('zoom-in')).toBe(false);
      instance.update({ zoomMax: 2 });
      expect(isDisabled('zoom-in')).toBe(true);
      instance.destroy();
    });

    it('disables reset when there is nothing to reset', () => {
      const instance = create({ zoomMax: 2 });
      expect(isDisabled('zoom-reset')).toBe(true);
      instance.setZoom(2);
      expect(isDisabled('zoom-reset')).toBe(false);
      instance.resetZoom();
      expect(isDisabled('zoom-reset')).toBe(true);
      instance.destroy();
    });

    it('keeps reset enabled at min zoom while the image is panned (zoomMin > 1)', () => {
      container.getBoundingClientRect = () =>
        ({ left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
      const instance = create({ zoomMin: 1.5, zoomMax: 3 });
      instance.setZoom(1.5);
      expect(isDisabled('zoom-reset')).toBe(true);

      // Pan with the mouse at min zoom
      const viewport = container.querySelector('.ci-before-after-viewport')!;
      viewport.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 200, clientY: 150 }));
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: 100, clientY: 100 }));
      window.dispatchEvent(new MouseEvent('mouseup', { clientX: 100, clientY: 100 }));

      expect(isDisabled('zoom-out')).toBe(true);
      expect(isDisabled('zoom-reset')).toBe(false);
      instance.destroy();
    });

    it('keeps state after zoom controls are re-created via update()', () => {
      const instance = create({ zoomControlsPosition: 'top-right' });
      instance.update({ zoomControlsPosition: 'bottom-left' });
      expect(isDisabled('zoom-out')).toBe(true);
      instance.destroy();
    });
  });

  describe('review fixes', () => {
    it('a disabled reset button does nothing (no onZoom, no transition)', () => {
      const onZoom = vi.fn();
      const instance = new CIBeforeAfterCore(container, {
        beforeSrc: '/before.jpg', afterSrc: '/after.jpg', zoom: true, onZoom,
      });
      const reset = container.querySelector('.ci-before-after-zoom-reset') as HTMLElement;
      const viewport = container.querySelector('.ci-before-after-viewport') as HTMLElement;
      expect(reset.getAttribute('aria-disabled')).toBe('true');

      reset.click();
      instance.resetZoom(); // API: nothing to reset either

      expect(onZoom).not.toHaveBeenCalled();
      expect(viewport.style.transition).toBe('');
      instance.destroy();
    });

    it('still zooms on dblclick when the host page wraps the slider in a <button>', () => {
      const wrapper = document.createElement('button');
      wrapper.appendChild(container);
      document.body.appendChild(wrapper);
      const instance = new CIBeforeAfterCore(container, {
        beforeSrc: '/before.jpg', afterSrc: '/after.jpg', zoom: true,
      });

      container.querySelector('.ci-before-after-viewport')!
        .dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));

      expect(instance.getZoom()).toBeGreaterThan(1);
      instance.destroy();
      wrapper.remove();
    });

    it('hover mode does not move the divider while pointing at a zoom button', async () => {
      container.getBoundingClientRect = () =>
        ({ left: 0, top: 0, width: 400, height: 300, right: 400, bottom: 300, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
      const instance = new CIBeforeAfterCore(container, {
        beforeSrc: '/before.jpg', afterSrc: '/after.jpg', zoom: true, mode: 'hover', initialPosition: 50,
      });

      container.querySelector('.ci-before-after-zoom-in')!
        .dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: 380, clientY: 280 }));
      await new Promise<void>((r) => requestAnimationFrame(() => r()));

      expect(instance.getPosition()).toBe(50);
      instance.destroy();
    });
  });
});
