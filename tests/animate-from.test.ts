import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CIBeforeAfterCore } from '../src/core/ci-before-after';
import { resolveConfig, parseDataAttributes } from '../src/core/config';

/** Issue #4: configurable entrance animation start position (`animate.from`). */
describe('animate.from', () => {
  const base = { beforeSrc: '/before.jpg', afterSrc: '/after.jpg' };

  describe('config', () => {
    it('defaults to 0', () => {
      expect(resolveConfig({ ...base, animate: true }).animateFrom).toBe(0);
      expect(resolveConfig({ ...base, animate: { duration: 500 } }).animateFrom).toBe(0);
    });

    it('accepts a value and clamps it to 0–100', () => {
      expect(resolveConfig({ ...base, animate: { from: 100 } }).animateFrom).toBe(100);
      expect(resolveConfig({ ...base, animate: { from: 150 } }).animateFrom).toBe(100);
      expect(resolveConfig({ ...base, animate: { from: -10 } }).animateFrom).toBe(0);
      expect(resolveConfig({ ...base, animate: { from: NaN } }).animateFrom).toBe(0);
    });

    it('parses data-ci-before-after-animate-from', () => {
      const el = document.createElement('div');
      el.setAttribute('data-ci-before-after-before-src', '/before.jpg');
      el.setAttribute('data-ci-before-after-after-src', '/after.jpg');
      el.setAttribute('data-ci-before-after-animate-from', '100');

      const config = parseDataAttributes(el);
      expect(config.animate).toEqual(expect.objectContaining({ from: 100 }));
      expect(resolveConfig(config).animateEnabled).toBe(true);
    });

    it('a bare data-ci-before-after-animate (or "1") does not cancel the sub-attributes', () => {
      for (const value of ['', '1', 'TRUE']) {
        const el = document.createElement('div');
        el.setAttribute('data-ci-before-after-before-src', '/before.jpg');
        el.setAttribute('data-ci-before-after-after-src', '/after.jpg');
        el.setAttribute('data-ci-before-after-animate', value);
        el.setAttribute('data-ci-before-after-animate-duration', '500');
        expect(resolveConfig(parseDataAttributes(el)).animateEnabled).toBe(true);
      }
    });

    it('an explicit data-ci-before-after-animate="false" wins over animate-from', () => {
      const el = document.createElement('div');
      el.setAttribute('data-ci-before-after-before-src', '/before.jpg');
      el.setAttribute('data-ci-before-after-after-src', '/after.jpg');
      el.setAttribute('data-ci-before-after-animate', 'false');
      el.setAttribute('data-ci-before-after-animate-from', '100');

      expect(resolveConfig(parseDataAttributes(el)).animateEnabled).toBe(false);
    });
  });

  describe('slider', () => {
    let container: HTMLElement;
    beforeEach(() => {
      container = document.createElement('div');
      document.body.appendChild(container);
    });
    afterEach(() => container.remove());

    it('starts the animation from the left edge by default', () => {
      const instance = new CIBeforeAfterCore(container, { ...base, animate: true });
      expect(instance.getPosition()).toBe(0);
      instance.destroy();
    });

    it('starts the animation from the given position', () => {
      const instance = new CIBeforeAfterCore(container, { ...base, animate: { from: 100 } });
      expect(instance.getPosition()).toBe(100);
      instance.destroy();
    });

    it('animates from the start position to initialPosition when it comes into view', () => {
      vi.useFakeTimers();
      const observers: { triggerIntersection(v: boolean): void }[] = [];
      const OriginalIO = globalThis.IntersectionObserver;
      globalThis.IntersectionObserver = class extends (OriginalIO as unknown as { new (cb: IntersectionObserverCallback): object }) {
        constructor(cb: IntersectionObserverCallback) {
          super(cb);
          observers.push(this as unknown as { triggerIntersection(v: boolean): void });
        }
      } as unknown as typeof IntersectionObserver;
      try {
        const instance = new CIBeforeAfterCore(container, {
          ...base, initialPosition: 30, animate: { from: 100, duration: 500 },
        });
        expect(instance.getPosition()).toBe(100);

        // Entrance animation and lazy loading each have an observer
        observers.forEach((o) => o.triggerIntersection(true));
        vi.advanceTimersByTime(600);

        expect(instance.getPosition()).toBe(30);
        instance.destroy();
      } finally {
        globalThis.IntersectionObserver = OriginalIO;
        vi.useRealTimers();
      }
    });

    it('animateOnce: false replays from the start position each time it comes into view', () => {
      vi.useFakeTimers();
      const observers: { triggerIntersection(v: boolean): void }[] = [];
      const OriginalIO = globalThis.IntersectionObserver;
      globalThis.IntersectionObserver = class extends (OriginalIO as unknown as { new (cb: IntersectionObserverCallback): object }) {
        constructor(cb: IntersectionObserverCallback) {
          super(cb);
          observers.push(this as unknown as { triggerIntersection(v: boolean): void });
        }
      } as unknown as typeof IntersectionObserver;
      try {
        const onSlide = vi.fn();
        const instance = new CIBeforeAfterCore(container, {
          ...base, initialPosition: 30, onSlide, animateOnce: false,
          animate: { from: 100, duration: 500, delay: 0 },
        });
        observers.forEach((o) => o.triggerIntersection(true));
        vi.advanceTimersByTime(600);
        expect(instance.getPosition()).toBe(30);

        observers.forEach((o) => o.triggerIntersection(true)); // scrolled back into view
        expect(instance.getPosition()).toBe(100);
        vi.advanceTimersByTime(600);
        expect(instance.getPosition()).toBe(30);
        expect(onSlide).not.toHaveBeenCalled();
        instance.destroy();
      } finally {
        globalThis.IntersectionObserver = OriginalIO;
        vi.useRealTimers();
      }
    });
  });
});
