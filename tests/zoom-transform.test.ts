import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ZoomPanController } from '../src/zoom/zoom-pan';
import { resolveConfig } from '../src/core/config';

/**
 * Browsers animate a transform list function-by-function, each linearly
 * (CSS Transforms: interpolation of matching function lists). With
 * `scale(z) translate(x/z)` the product z·(x/z) is not linear, so the zoom
 * point drifts mid-transition and slides back (measured in Chrome: 16.7px per
 * "+" click). `translate(x) scale(z)` keeps it fixed on every frame.
 */
type Fn = { name: string; args: number[] };
const parse = (t: string): Fn[] =>
  [...t.matchAll(/(\w+)\(([^)]*)\)/g)].map((m) => ({ name: m[1], args: m[2].split(',').map((v) => parseFloat(v)) }));

/** Screen x of local point u after applying the (interpolated) transform list, origin 0 0. */
function apply(fns: Fn[], u: number): number {
  // Transform functions apply right-to-left to the point
  return [...fns].reverse().reduce((x, f) => {
    if (f.name === 'scale') return x * f.args[0];
    if (f.name === 'translate') return x + f.args[0];
    throw new Error(`unexpected ${f.name}`);
  }, u);
}

function interpolate(from: Fn[], to: Fn[], t: number): Fn[] {
  expect(from.map((f) => f.name)).toEqual(to.map((f) => f.name));
  return from.map((f, i) => ({ name: f.name, args: f.args.map((a, j) => a + (to[i].args[j] - a) * t) }));
}

describe('zoom transition keeps the zoom point fixed', () => {
  let container: HTMLElement;
  let viewport: HTMLElement;

  beforeEach(() => {
    container = document.createElement('div');
    viewport = document.createElement('div');
    container.appendChild(viewport);
    container.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 800, height: 450, right: 800, bottom: 450, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    document.body.appendChild(container);
  });
  afterEach(() => container.remove());

  it.each([
    ['from 1× around the centre', 1, 400],
    ['from 1.5× around an off-centre point', 1.5, 250],
  ])('%s', (_label, startZoom, centerX) => {
    const zp = new ZoomPanController(viewport, container, resolveConfig({ beforeSrc: 'b', afterSrc: 'a', zoom: true, zoomMax: 8 }));
    if (startZoom !== 1) zp.setZoom(startZoom, 400, 225);
    const before = viewport.style.transform;
    const local = (centerX - zp.getPan().x) / zp.getZoom(); // image point under the zoom centre

    zp.setZoom(zp.getZoom() * 1.5, centerX, 225);
    const to = parse(viewport.style.transform);
    // From `none` the browser interpolates from the identity of each target function
    const from = before
      ? parse(before)
      : to.map((f) => ({ name: f.name, args: f.args.map(() => (f.name === 'scale' ? 1 : 0)) }));

    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      expect(apply(interpolate(from, to, t), local)).toBeCloseTo(centerX, 6);
    }
    zp.destroy();
  });
});
