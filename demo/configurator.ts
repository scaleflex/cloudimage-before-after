import CIBeforeAfter from '@cloudimage/before-after';
import type { CIBeforeAfterConfig, CIBeforeAfterInstance } from '@cloudimage/before-after';
import kitchenBefore from './images/kitchen-before.svg';
import kitchenAfter from './images/kitchen-after.svg';

declare const Prism: { highlightElement(el: Element): void } | undefined;

const BEFORE_SRC = kitchenBefore;
const AFTER_SRC = kitchenAfter;

interface ConfigState {
  mode: CIBeforeAfterConfig['mode'];
  orientation: CIBeforeAfterConfig['orientation'];
  theme: CIBeforeAfterConfig['theme'];
  handleStyle: CIBeforeAfterConfig['handleStyle'];
  labelPosition: CIBeforeAfterConfig['labelPosition'];
  zoomControlsPosition: CIBeforeAfterConfig['zoomControlsPosition'];
  initialPosition: number;
  zoom: boolean;
  labels: boolean;
  fullscreenButton: boolean;
  animate: boolean;
  animateFrom: number;
}

export function initConfigurator(): void {
  const controlsEl = document.getElementById('configurator-controls');
  const codeEl = document.getElementById('generated-code');
  const copyBtn = document.getElementById('copy-code-btn');

  if (!controlsEl || !codeEl || !copyBtn) return;

  const state: ConfigState = {
    mode: 'drag',
    orientation: 'horizontal',
    theme: 'light',
    handleStyle: 'arrows',
    labelPosition: 'top',
    zoomControlsPosition: 'bottom-right',
    initialPosition: 50,
    zoom: false,
    labels: true,
    fullscreenButton: true,
    animate: false,
    animateFrom: 0,
  };

  // Build controls UI
  controlsEl.innerHTML = `
    <div class="config-group">
      <div class="config-group-title">General</div>
      <div class="config-group-fields">
        ${select('Mode', 'mode', [['drag', 'Drag'], ['hover', 'Hover'], ['click', 'Click']])}
        ${select('Orientation', 'orientation', [['horizontal', 'Horizontal'], ['vertical', 'Vertical']])}
        ${select('Theme', 'theme', [['light', 'Light'], ['dark', 'Dark']])}
        ${range('Initial Position', 'initialPosition', 0, 100, state.initialPosition)}
      </div>
    </div>
    <hr class="config-sep" />
    <div class="config-group">
      <div class="config-group-title">Handle & Labels</div>
      <div class="config-group-fields">
        ${select('Handle Style', 'handleStyle', [['arrows', 'Arrows'], ['circle', 'Circle'], ['line', 'Line']])}
        ${select('Label Position', 'labelPosition', [['top', 'Top'], ['bottom', 'Bottom']])}
        ${toggle('Labels', 'labels', state.labels)}
      </div>
    </div>
    <hr class="config-sep" />
    <div class="config-group">
      <div class="config-group-title">Features</div>
      <div class="config-group-fields">
        <div class="feature feature--full">
          ${toggle('Fullscreen Button', 'fullscreenButton', state.fullscreenButton)}
        </div>
        <div class="feature">
          ${toggle('Entrance Animation', 'animate', state.animate)}
          ${animationRange(state.animateFrom, state.initialPosition, !state.animate)}
        </div>
        <div class="feature">
          ${toggle('Zoom', 'zoom', state.zoom)}
          ${select('Zoom Controls', 'zoomControlsPosition', [
            ['bottom-right', 'Bottom Right'], ['bottom-left', 'Bottom Left'],
            ['bottom-center', 'Bottom Center'], ['top-right', 'Top Right'],
            ['top-left', 'Top Left'], ['top-center', 'Top Center'],
          ], !state.zoom)}
        </div>
      </div>
    </div>
  `;

  // Moving the divider on the image updates "Initial Position" (and the code).
  // Only deliberate user moves count: update() re-emits the current position
  // (possibly a not-yet-played animation start), and in hover mode the divider
  // just follows the pointer.
  let applyingConfig = false;
  const syncInitialPosition = (position: number): void => {
    if (applyingConfig || state.mode === 'hover') return;
    const value = Math.round(position);
    if (value === state.initialPosition) return;
    state.initialPosition = value;
    const input = controlsEl.querySelector('input[data-key="initialPosition"]') as HTMLInputElement | null;
    if (input) {
      input.value = String(value);
      input.style.setProperty('--value', String(value));
      const label = input.closest('.control-group')?.querySelector('span');
      if (label) label.textContent = String(value);
    }
    updateAnimationEnd();
    updateCode();
  };

  // Show the animation end point (= Initial Position) on the "Animation" range
  function updateAnimationEnd(): void {
    const ctrl = controlsEl!.querySelector('[data-control="animateFrom"]') as HTMLElement | null;
    if (!ctrl) return;
    const track = ctrl.querySelector('.anim-range') as HTMLElement | null;
    track?.style.setProperty('--to', String(state.initialPosition));
    const desc = ctrl.querySelector('#anim-end-desc');
    if (desc) desc.textContent = endDescription(state.initialPosition);
  }

  // Create slider
  const instance: CIBeforeAfterInstance = new CIBeforeAfter('#configurator-slider', {
    beforeSrc: BEFORE_SRC,
    afterSrc: AFTER_SRC,
    ...buildConfig(state),
    onSlide: syncInitialPosition,
  });

  // Pin min-height to prevent layout shift
  const sliderEl = document.getElementById('configurator-slider');
  if (sliderEl) {
    requestAnimationFrame(() => {
      sliderEl.style.minHeight = `${sliderEl.offsetHeight}px`;
    });
  }

  function updateSlider(): void {
    applyingConfig = true;
    instance.update(buildConfig(state));
    applyingConfig = false;
    updateAnimationEnd();
    updateCode();
  }

  // update() replays the entrance animation only when `animate` is switched on,
  // so switch it off and on again. Re-creating the slider instead would rebuild
  // its DOM and reload the images, making the page jump.
  function replayAnimation(): void {
    applyingConfig = true;
    instance.update({ animate: false });
    instance.update(buildConfig(state));
    applyingConfig = false;
    updateCode();
  }

  function updateCode(): void {
    codeEl!.textContent = generateCode(state);
    if (typeof Prism !== 'undefined') Prism.highlightElement(codeEl!);
  }

  let prevMode = state.mode;

  // Bind events
  controlsEl.addEventListener('change', (e) => {
    const target = e.target as HTMLInputElement | HTMLSelectElement;
    const key = target.dataset.key as keyof ConfigState;
    if (!key) return;

    if (target.type === 'checkbox') {
      (state as Record<string, unknown>)[key] = (target as HTMLInputElement).checked;
    } else if (target.type === 'range') {
      (state as Record<string, unknown>)[key] = parseInt(target.value);
    } else {
      (state as Record<string, unknown>)[key] = target.value;
    }

    // Enable/disable zoom controls position when zoom is toggled
    if (key === 'zoom') {
      const zoomCtrl = controlsEl.querySelector('[data-control="zoomControlsPosition"]') as HTMLElement | null;
      const zoomSelect = zoomCtrl?.querySelector('select') as HTMLSelectElement | null;
      if (zoomCtrl) zoomCtrl.classList.toggle('control-group--disabled', !state.zoom);
      if (zoomSelect) zoomSelect.disabled = !state.zoom;
    }

    if (key === 'animate') {
      const fromCtrl = controlsEl.querySelector('[data-control="animateFrom"]') as HTMLElement | null;
      const fromInput = fromCtrl?.querySelector('input') as HTMLInputElement | null;
      if (fromCtrl) fromCtrl.classList.toggle('control-group--disabled', !state.animate);
      if (fromInput) fromInput.disabled = !state.animate;
    }

    if (key === 'animate' || key === 'animateFrom') {
      replayAnimation();
      return;
    }

    // Hover left the divider wherever the pointer went out: back to Initial Position
    if (key === 'mode' && prevMode === 'hover') {
      updateSlider();
      applyingConfig = true;
      instance.setPosition(state.initialPosition);
      applyingConfig = false;
      prevMode = state.mode;
      return;
    }
    prevMode = state.mode;

    // Other ranges were already applied on 'input'
    if (target.type === 'range') return;

    updateSlider();
  });

  controlsEl.addEventListener('input', (e) => {
    const target = e.target as HTMLInputElement;
    if (target.type === 'range') {
      target.style.setProperty('--value', target.value);
      const key = target.dataset.key as keyof ConfigState;
      if (key) {
        (state as Record<string, unknown>)[key] = parseInt(target.value);
        const label = target.closest('.control-group')?.querySelector('span');
        if (label) label.textContent = target.value;
        // Animation start replays on release ('change'), not on every drag tick
        if (key === 'animateFrom') {
          const track = target.closest('.anim-range') as HTMLElement | null;
          track?.style.setProperty('--from', target.value);
          return;
        }
        updateSlider();
        // After a drag the library's initialPosition can still be the old value, so
        // update() may see no change: move the divider explicitly
        if (key === 'initialPosition' && state.mode !== 'hover') {
          applyingConfig = true;
          instance.setPosition(state.initialPosition);
          applyingConfig = false;
        }
      }
    }
  });

  // Copy button
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(generateCode(state)).then(() => {
      copyBtn.classList.add('copied');
      setTimeout(() => { copyBtn.classList.remove('copied'); }, 2000);
    });
  });

  // Initial code render
  updateCode();
}

function buildConfig(state: ConfigState): Partial<CIBeforeAfterConfig> {
  return {
    mode: state.mode,
    orientation: state.orientation,
    theme: state.theme,
    handleStyle: state.handleStyle,
    labelPosition: state.labelPosition,
    zoomControlsPosition: state.zoomControlsPosition,
    initialPosition: state.initialPosition,
    zoom: state.zoom,
    labels: state.labels,
    fullscreenButton: state.fullscreenButton,
    animate: state.animate ? { from: state.animateFrom } : false,
  };
}

function generateCode(state: ConfigState): string {
  const opts: string[] = [
    `  beforeSrc: '/before.jpg',`,
    `  afterSrc: '/after.jpg',`,
  ];

  if (state.mode !== 'drag') opts.push(`  mode: '${state.mode}',`);
  if (state.orientation !== 'horizontal') opts.push(`  orientation: '${state.orientation}',`);
  if (state.initialPosition !== 50) opts.push(`  initialPosition: ${state.initialPosition},`);
  if (state.zoom) opts.push(`  zoom: true,`);
  if (state.theme !== 'light') opts.push(`  theme: '${state.theme}',`);
  if (state.handleStyle !== 'arrows') opts.push(`  handleStyle: '${state.handleStyle}',`);
  if (!state.labels) opts.push(`  labels: false,`);
  if (state.labelPosition !== 'top') opts.push(`  labelPosition: '${state.labelPosition}',`);
  if (!state.fullscreenButton) opts.push(`  fullscreenButton: false,`);
  if (state.animate) {
    opts.push(state.animateFrom !== 0 ? `  animate: { from: ${state.animateFrom} },` : `  animate: true,`);
  }
  if (state.zoom && state.zoomControlsPosition !== 'bottom-right') {
    opts.push(`  zoomControlsPosition: '${state.zoomControlsPosition}',`);
  }

  return `new CIBeforeAfter('#my-slider', {\n${opts.join('\n')}\n});`;
}

// Control builders
function select(label: string, key: string, options: string[][], disabled = false): string {
  const opts = options.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  return `<div class="control-group${disabled ? ' control-group--disabled' : ''}" data-control="${key}">
    <label for="cfg-${key}">${label}</label>
    <select id="cfg-${key}" data-key="${key}"${disabled ? ' disabled' : ''}>${opts}</select>
  </div>`;
}

function toggle(label: string, key: string, checked: boolean): string {
  return `<div class="control-group">
    <label class="toggle">
      <input type="checkbox" data-key="${key}" ${checked ? 'checked' : ''} />
      ${label}
    </label>
  </div>`;
}

// One track, two points: the blue thumb is the animation start (movable),
// the grey dot is the end — Initial Position, read-only here.
function animationRange(from: number, to: number, disabled: boolean): string {
  return `<div class="control-group${disabled ? ' control-group--disabled' : ''}" data-control="animateFrom">
    <label>Start: <span>${from}</span></label>
    <div class="anim-range" style="--from: ${from}; --to: ${to}">
      <div class="anim-range-fill"></div>
      <div class="anim-range-end"></div>
      <input type="range" data-key="animateFrom" min="0" max="100" value="${from}" aria-label="Animation start position" aria-describedby="anim-end-desc" title="Blue: animation start · Grey: Initial Position"${disabled ? ' disabled' : ''} />
    </div>
    <span id="anim-end-desc" class="sr-only">${endDescription(to)}</span>
  </div>`;
}

function endDescription(to: number): string {
  return `The animation ends at Initial Position ${to}`;
}

function range(label: string, key: string, min: number, max: number, value: number): string {
  return `<div class="control-group" data-control="${key}">
    <label for="cfg-${key}">${label}: <span>${value}</span></label>
    <input type="range" id="cfg-${key}" data-key="${key}" min="${min}" max="${max}" value="${value}" style="--value: ${value}" />
  </div>`;
}
