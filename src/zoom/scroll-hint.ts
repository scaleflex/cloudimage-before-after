import { createElement } from '../utils/dom';

export class ScrollHint {
  private el: HTMLElement;
  private timeout: ReturnType<typeof setTimeout> | null = null;

  /** @param text Hint text; `{modifier}` is replaced with the Command key symbol on Mac and "Ctrl" elsewhere. */
  constructor(container: HTMLElement, text: string) {
    this.el = createElement('div', 'ci-before-after-scroll-hint', {
      'aria-hidden': 'true',
    });

    const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);
    this.el.textContent = text.split('{modifier}').join(isMac ? '\u2318' : 'Ctrl');

    container.appendChild(this.el);
  }

  show(): void {
    if (this.timeout) clearTimeout(this.timeout);

    this.el.classList.add('ci-before-after-scroll-hint--visible');

    this.timeout = setTimeout(() => {
      this.el.classList.remove('ci-before-after-scroll-hint--visible');
      this.timeout = null;
    }, 1500);
  }

  destroy(): void {
    if (this.timeout) clearTimeout(this.timeout);
    this.el.remove();
  }
}
