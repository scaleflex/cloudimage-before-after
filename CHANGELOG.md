# Changelog

## Unreleased

### Bug Fixes

- Rapid clicks on the zoom `+` button no longer zoom out: double-clicks on the zoom and fullscreen buttons are ignored by the container (#1)
- `mode: 'click'`: clicking a zoom button no longer moves the handle (#1)
- Zoom + fullscreen: images no longer disappear after zooming in fullscreen and exiting, and the zoomed area stays centred when entering fullscreen (#2)
- The divider stays on the same photo point when entering/exiting fullscreen (`object-fit` cover → contain); this does not fire `onSlide`
- CDN/UMD build: `window.CIBeforeAfter` is the class again, so the documented `CIBeforeAfter.autoInit()` works; `CIBeforeAfter.default` keeps working (#3)
- During zoom transitions the after-image no longer sticks out past the divider, and the zoom point no longer drifts mid-animation
- Hover mode: pointing at a zoom/fullscreen button no longer moves the divider
- Fullscreen with a photo that does not fill the screen (wide or portrait photos, portrait/mobile screens): the viewport is sized to the photo, zoom stays centred on the photo, wheel/pinch/double-click zoom around the pointed photo point, and panning no longer reaches the black bars; in vertical orientation the clip edge matches the divider (with zoom on or off)
- An explicit `data-ci-before-after-animate="false"` now wins over `animate-duration` / `animate-delay` / `animate-easing` / `animate-from` (a bare attribute or any other value does not)
- Zoom: a slider hidden with `display: none` keeps its zoom and pan; zoom works correctly under a scaled ancestor (e.g. a modal opening with `scale()`); `zoomMin > 1` starts at that level, centred; an `update()` that changes nothing (e.g. React re-render) no longer cuts a zoom animation short
- Clicks in the gaps between the zoom buttons no longer reach the photo (no slide, zoom toggle or pan)
- `mode: 'click'`: releasing a pan no longer moves the divider to the release point
- Fullscreen: a custom `aspectRatio` or host padding no longer puts bars inside the photo
- Fullscreen + zoom: the zoomed photo is clipped to its own box (new `.ci-before-after-frame` element around the viewport) instead of spilling into the black bars, so the divider no longer ends up on a photo point that is off-screen after exiting

### Features

- `animate.from` (0–100) and `data-ci-before-after-animate-from`: start position of the entrance animation (#4)
- `scrollHintText` and `data-ci-before-after-scroll-hint-text`: translatable scroll hint, `{modifier}` becomes ⌘ on Mac and Ctrl elsewhere (#5)
- Zoom `+` / `-` / reset buttons get `aria-disabled="true"` when they would do nothing

## v1.0.4

### Changes

- Package renamed from `js-cloudimage-before-after` to `@cloudimage/before-after`; dist files are now `before-after.*.js`, CDN URL is `https://cdn.cloudimage.io/before-after/<version>/before-after.min.js`

## v1.0.3

### Bug Fixes

- Fix fullscreen viewport height

## v1.0.2

### Bug Fixes

- Fix entrance animation consuming `onSlide` callback

## v1.0.0

Initial release.

- Interactive before/after image comparison slider
- Zoom support
- Configurable labels
- Fullscreen mode
- Smooth animations
- Keyboard and screen-reader accessibility (a11y)
- React component wrapper
- Vanilla JS API
