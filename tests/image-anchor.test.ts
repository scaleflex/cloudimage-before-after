import { describe, it, expect } from 'vitest';
import {
  positionToImageFraction,
  imageFractionToPosition,
  splitObjectPosition,
  type AnchorGeometry,
} from '../src/utils/image-anchor';

// Numbers measured in Chrome on the demo hero slider (4:3 photo, 2026-11-27):
// normal  — container 940×529, image box 940×705, object-fit: cover
// fullscr — container 1690×939, image box 1690×939, object-fit: contain
const normal: AnchorGeometry = {
  containerSize: 940, viewportOffset: 0, imageOffset: 0,
  boxMain: 940, boxCross: 705, naturalMain: 200, naturalCross: 150,
  objectFit: 'cover', objectPosition: '50%', zoom: 1, pan: 0,
};
const fullscreen: AnchorGeometry = {
  containerSize: 1690, viewportOffset: 0, imageOffset: 0,
  boxMain: 1690, boxCross: 939, naturalMain: 200, naturalCross: 150,
  objectFit: 'contain', objectPosition: '50%', zoom: 1, pan: 0,
};

describe('image anchor geometry', () => {
  it('photo filling the width: position maps 1:1 to the photo', () => {
    expect(positionToImageFraction(35, normal)).toBeCloseTo(0.35);
  });

  it('contain with side bars: same photo point lands at a different % of the screen', () => {
    // photo is 1252px wide, centered → 219px bars on each side
    const pos = imageFractionToPosition(0.35, fullscreen);
    expect(pos).toBeCloseTo(((219 + 0.35 * 1252) / 1690) * 100, 0);
    expect(positionToImageFraction(pos, fullscreen)).toBeCloseTo(0.35);
  });

  it('center stays center for a centered photo', () => {
    expect(imageFractionToPosition(positionToImageFraction(50, normal), fullscreen)).toBeCloseTo(50);
  });

  it('accounts for zoom and pan', () => {
    const zoomed = { ...normal, zoom: 2, pan: -470 }; // zoomed 2× around the center
    expect(positionToImageFraction(50, zoomed)).toBeCloseTo(0.5);
    expect(positionToImageFraction(0, zoomed)).toBeCloseTo(0.25);
    expect(imageFractionToPosition(0.25, zoomed)).toBeCloseTo(0);
  });

  it('accounts for cover cropping across the axis', () => {
    // 4:3 photo in a tall box → cropped left/right
    const tall = { ...normal, containerSize: 600, boxMain: 600, boxCross: 900 };
    // photo width = 150*... = 200 * (900/150) = 1200, start = -300
    expect(positionToImageFraction(50, tall)).toBeCloseTo(0.5);
    expect(positionToImageFraction(0, tall)).toBeCloseTo(0.25);
  });

  it('honours object-position', () => {
    const left = { ...fullscreen, objectPosition: 'left' };
    expect(positionToImageFraction(0, left)).toBeCloseTo(0);
    const px = { ...fullscreen, objectPosition: '100px' };
    expect(positionToImageFraction((100 / 1690) * 100, px)).toBeCloseTo(0);
  });

  it('fill stretches the photo over the box', () => {
    const fill = { ...fullscreen, objectFit: 'fill' };
    expect(positionToImageFraction(35, fill)).toBeCloseTo(0.35);
  });

  it('round-trips for every fit', () => {
    for (const objectFit of ['contain', 'cover', 'fill', 'none', 'scale-down']) {
      const g = { ...fullscreen, objectFit, zoom: 1.7, pan: -300 };
      expect(imageFractionToPosition(positionToImageFraction(42, g), g)).toBeCloseTo(42);
    }
  });

  it('splits a computed object-position with calc() into two components', () => {
    expect(splitObjectPosition('calc(100% - 10px) 0%')).toEqual(['calc(100% - 10px)', '0%']);
    expect(splitObjectPosition('50% 50%')).toEqual(['50%', '50%']);
    expect(splitObjectPosition('')).toEqual(['50%', '50%']);
  });

  it('resolves calc(P% - Npx) object-position (e.g. `right 10px`)', () => {
    // cover, 200×150 photo in a 940×1000 box → photo 1333.3px wide, 393.3px free (negative)
    const g: AnchorGeometry = {
      ...normal, boxCross: 1000, objectPosition: 'calc(100% - 10px)',
    };
    const size = 200 * (1000 / 150);
    const start = (940 - size) * 1 - 10;
    expect(positionToImageFraction(50, g)).toBeCloseTo((470 - start) / size, 6);
  });
});
