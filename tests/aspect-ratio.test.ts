import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { CIBeforeAfterCore } from '../src/core/ci-before-after';

/** setup.ts loads every image as 800×600 (4:3). */
describe('aspectRatio', () => {
  let host: HTMLElement;
  const wrapperRatio = () => (host.querySelector('.ci-before-after-wrapper') as HTMLElement).style.aspectRatio;
  const loaded = () => new Promise((r) => setTimeout(r, 10));
  const base = { beforeSrc: '/b.jpg', afterSrc: '/a.jpg', animate: false, lazyLoad: false };

  beforeEach(() => {
    host = document.createElement('div');
    document.body.appendChild(host);
  });
  afterEach(() => host.remove());

  it('without it, the ratio comes from the before image', async () => {
    const instance = new CIBeforeAfterCore(host, base);
    await loaded();
    expect(wrapperRatio()).toBe('800 / 600');
    instance.destroy();
  });

  it('a configured ratio is kept after the images load', async () => {
    const instance = new CIBeforeAfterCore(host, { ...base, aspectRatio: '16 / 9' });
    await loaded();
    expect(wrapperRatio()).toBe('16 / 9');
    instance.destroy();
  });

  it('removing it via update() goes back to the image ratio', async () => {
    const instance = new CIBeforeAfterCore(host, { ...base, aspectRatio: '16 / 9' });
    await loaded();
    instance.update({ aspectRatio: undefined });
    expect(wrapperRatio()).toBe('800 / 600');
    instance.update({ aspectRatio: '1 / 1' });
    expect(wrapperRatio()).toBe('1 / 1');
    instance.destroy();
  });

  it('a new before image without a size drops the old photo ratio from the frame', async () => {
    const instance = new CIBeforeAfterCore(host, base);
    await loaded();
    const frame = host.querySelector('.ci-before-after-frame') as HTMLElement;
    expect(frame.classList.contains('ci-before-after-frame--has-ratio')).toBe(true);

    const before = host.querySelector('.ci-before-after-before img, img') as HTMLImageElement;
    const imgs = host.querySelectorAll('img');
    imgs.forEach((img) => Object.defineProperty(img, 'naturalWidth', { get: () => 0, configurable: true }));
    instance.update({ beforeSrc: '/broken.jpg' });
    await loaded();
    expect(before).toBeTruthy();
    expect(frame.classList.contains('ci-before-after-frame--has-ratio')).toBe(false);
    expect(frame.style.getPropertyValue('--ci-before-after-ratio')).toBe('');
    instance.destroy();
  });
});
