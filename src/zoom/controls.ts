import type { ZoomControlsPosition } from '../core/types';
import { createElement } from '../utils/dom';
import { EventManager } from '../utils/events';

const PLUS_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>';
const MINUS_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/></svg>';
const RESET_ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>';

export interface ZoomControlsCallbacks {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

export interface ZoomControlsResult {
  element: HTMLElement;
  events: EventManager;
  /** Sync the disabled state of the buttons with the current zoom/pan state. */
  updateState: (state: ZoomControlsState) => void;
}

export interface ZoomControlsState {
  level: number;
  min: number;
  max: number;
  /** Zoom level that "reset" goes to. */
  resetLevel: number;
  isPanned: boolean;
}

// Tolerance for float drift from repeated multiply/divide by the zoom step.
const LIMIT_EPSILON = 1e-6;

// aria-disabled instead of the native `disabled` attribute: a natively disabled
// button drops keyboard focus, so pressing Enter on "+" until the limit would
// throw focus back to <body>.
/** aria-disabled does not block clicks by itself */
function ifEnabled(button: HTMLElement, action: () => void): () => void {
  return () => {
    if (button.getAttribute('aria-disabled') !== 'true') action();
  };
}

function setDisabled(button: HTMLElement, disabled: boolean): void {
  const value = String(disabled);
  // Called on every pan frame — skip redundant DOM writes
  if (button.getAttribute('aria-disabled') !== value) {
    button.setAttribute('aria-disabled', value);
  }
}

export function createZoomControls(
  position: ZoomControlsPosition,
  callbacks: ZoomControlsCallbacks,
): ZoomControlsResult {
  const events = new EventManager();
  const wrapper = createElement('div', `ci-before-after-zoom-controls ci-before-after-zoom-controls--${position}`);

  const zoomInBtn = createElement('button', 'ci-before-after-zoom-in', {
    type: 'button',
    'aria-label': 'Zoom in',
  });
  zoomInBtn.innerHTML = PLUS_ICON;
  events.on(zoomInBtn, 'click', ifEnabled(zoomInBtn, callbacks.onZoomIn));

  const zoomOutBtn = createElement('button', 'ci-before-after-zoom-out', {
    type: 'button',
    'aria-label': 'Zoom out',
  });
  zoomOutBtn.innerHTML = MINUS_ICON;
  events.on(zoomOutBtn, 'click', ifEnabled(zoomOutBtn, callbacks.onZoomOut));

  const resetBtn = createElement('button', 'ci-before-after-zoom-reset', {
    type: 'button',
    'aria-label': 'Reset zoom',
  });
  resetBtn.innerHTML = RESET_ICON;
  events.on(resetBtn, 'click', ifEnabled(resetBtn, callbacks.onReset));

  wrapper.append(zoomInBtn, zoomOutBtn, resetBtn);

  const updateState = ({ level, min, max, resetLevel, isPanned }: ZoomControlsState): void => {
    setDisabled(zoomInBtn, level >= max - LIMIT_EPSILON);
    setDisabled(zoomOutBtn, level <= min + LIMIT_EPSILON);
    // Reset is a no-op when already at the reset level with no pan offset
    setDisabled(resetBtn, Math.abs(level - resetLevel) < LIMIT_EPSILON && !isPanned);
  };

  return { element: wrapper, events, updateState };
}
