import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CIBeforeAfterCore } from '../src/core/ci-before-after';
import { parseDataAttributes } from '../src/core/config';

/** Issue #5: the "Ctrl + scroll or pinch to zoom" hint must be translatable. */
describe('scrollHintText', () => {
  let container: HTMLElement;
  const base = { beforeSrc: '/before.jpg', afterSrc: '/after.jpg', zoom: true };
  const hintText = () => container.querySelector('.ci-before-after-scroll-hint')?.textContent;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    container.remove();
  });

  it('keeps the English default', () => {
    const instance = new CIBeforeAfterCore(container, base);
    expect(hintText()).toBe('Ctrl + scroll or pinch to zoom');
    instance.destroy();
  });

  it('falls back to the default for an empty text', () => {
    const instance = new CIBeforeAfterCore(container, { ...base, scrollHintText: '' });
    expect(hintText()).toBe('Ctrl + scroll or pinch to zoom');
    instance.destroy();
  });

  it('falls back to the default for a non-string text (untyped UMD callers)', () => {
    const instance = new CIBeforeAfterCore(container, { ...base, scrollHintText: 123 as unknown as string });
    expect(hintText()).toBe('Ctrl + scroll or pinch to zoom');
    instance.destroy();
  });

  it('uses a custom text', () => {
    const instance = new CIBeforeAfterCore(container, { ...base, scrollHintText: 'Strg + Scrollen zum Zoomen' });
    expect(hintText()).toBe('Strg + Scrollen zum Zoomen');
    instance.destroy();
  });

  it('replaces {modifier} with Ctrl, or ⌘ on Mac', () => {
    const instance = new CIBeforeAfterCore(container, { ...base, scrollHintText: '{modifier} + molette pour zoomer' });
    expect(hintText()).toBe('Ctrl + molette pour zoomer');
    instance.destroy();

    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)');
    const mac = new CIBeforeAfterCore(container, { ...base, scrollHintText: '{modifier} + molette pour zoomer' });
    expect(hintText()).toBe('\u2318 + molette pour zoomer');
    mac.destroy();
  });

  it('updates the text via update()', () => {
    const instance = new CIBeforeAfterCore(container, base);
    instance.update({ scrollHintText: 'Ctrl + przewiń, aby powiększyć' });
    expect(hintText()).toBe('Ctrl + przewiń, aby powiększyć');
    expect(container.querySelectorAll('.ci-before-after-scroll-hint')).toHaveLength(1);
    instance.destroy();
  });

  it('parses data-ci-before-after-scroll-hint-text', () => {
    const el = document.createElement('div');
    el.setAttribute('data-ci-before-after-before-src', '/before.jpg');
    el.setAttribute('data-ci-before-after-after-src', '/after.jpg');
    el.setAttribute('data-ci-before-after-scroll-hint-text', '{modifier} + rueda para ampliar');
    expect(parseDataAttributes(el).scrollHintText).toBe('{modifier} + rueda para ampliar');
  });
});
