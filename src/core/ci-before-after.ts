import type {
  CIBeforeAfterConfig,
  CIBeforeAfterInstance,
  CIBeforeAfterElements,
  ResolvedConfig,
  SliderState,
} from './types';
import { resolveConfig } from './config';
import { createElement, resolveElement, getFullscreenElement } from '../utils/dom';
import { EventManager } from '../utils/events';
import { buildCloudimageUrl } from '../utils/cloudimage';
import { updateClipPath, updateHandlePosition, clampPosition, type ClipZoomInfo } from '../slider/slider';
import {
  measureViewportBox,
  measureLayoutSize,
  boxFillsContainer,
  sameBox,
  sameSize,
  isEmptyBox,
  type ViewportBox,
} from '../utils/viewport-box';
import { createHandle } from '../slider/handle';
import { SliderGestures } from '../slider/gestures';
import { ZoomPanController } from '../zoom/zoom-pan';
import { ZoomGestures } from '../zoom/gestures';
import { createZoomControls, type ZoomControlsResult } from '../zoom/controls';
import { ScrollHint } from '../zoom/scroll-hint';
import { createLabels, updateLabelVisibility } from '../labels/labels';
import { FullscreenManager } from '../fullscreen/fullscreen';
import { EntranceAnimation } from '../animation/entrance';
import { KeyboardHandler } from '../a11y/keyboard';
import { updateAriaValue, setContainerAria } from '../a11y/aria';
import {
  positionToImageFraction,
  imageFractionToPosition,
  isUsableGeometry,
  splitObjectPosition,
  type AnchorGeometry,
} from '../utils/image-anchor';

export class CIBeforeAfterCore implements CIBeforeAfterInstance {
  private config: ResolvedConfig;
  private userConfig: CIBeforeAfterConfig;
  private state: SliderState;
  private elements!: CIBeforeAfterElements;
  private events = new EventManager();
  private imageEvents = new EventManager();
  private sliderGestures: SliderGestures | null = null;
  private zoomPan: ZoomPanController | null = null;
  private zoomGestures: ZoomGestures | null = null;
  private scrollHint: ScrollHint | null = null;
  private fullscreenManager: FullscreenManager | null = null;
  private entranceAnimation: EntranceAnimation | null = null;
  private keyboardHandler: KeyboardHandler | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private zoomControlsEl: HTMLElement | null = null;
  private zoomControlsEvents: import('../utils/events').EventManager | null = null;
  private zoomControlsUpdateState: ZoomControlsResult['updateState'] | null = null;
  private lazyLoadObserver: IntersectionObserver | null = null;
  private resizeDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private animTransitionTimer: ReturnType<typeof setTimeout> | null = null;
  private suppressCallbacks = false;
  /** Photo fraction (0–1) under the divider, kept to restore it after a fullscreen switch. */
  private imageAnchor: number | null = null;
  private restoringAnchor = false;
  private anchorRestoreFrame: number | null = null;
  /**
   * Layout part of the anchor geometry. Measuring forces layout, so it is cached
   * and refreshed only when the layout changes (resize, fullscreen, images,
   * update()); capturing the anchor itself is then cheap enough for every move.
   */
  private anchorLayout: AnchorLayout | null = null;
  /** Until then, resizes are the tail of a fullscreen switch (e.g. Safari's animation): restore, don't re-capture. */
  private anchorSettleUntil = 0;
  /**
   * The last restore had to clamp the position to 0/100, so the divider is not on
   * the anchor point: keep the anchor until the user moves the divider (or zoom),
   * instead of re-capturing it from the clamped position on re-renders/resizes.
   */
  private anchorPinned = false;
  private anchorResizeObserver: ResizeObserver | null = null;
  private viewportBoxObserver: ResizeObserver | null = null;
  private staticViewportBox: ViewportBox | null = null;
  /** Untransformed size of the clip (photo box); cached, kept fresh by observeViewportBox(). */
  private clipSize: { width: number; height: number } | null = null;

  constructor(
    target: HTMLElement | string,
    userConfig: CIBeforeAfterConfig,
  ) {
    const container = resolveElement(target);
    this.userConfig = { ...userConfig };
    this.config = resolveConfig(userConfig);

    this.state = {
      position: this.config.initialPosition,
      isDragging: false,
      zoomLevel: 1,
      panX: 0,
      panY: 0,
      isReady: false,
      isFullscreen: false,
    };

    this.buildDOM(container);
    this.initModules();
    this.loadImages();
  }

  // --- Public API ---

  getElements() {
    return {
      container: this.elements.container,
      viewport: this.elements.viewport,
      beforeImage: this.elements.beforeImage,
      afterImage: this.elements.afterImage,
      handle: this.elements.handle,
    };
  }

  setPosition(percent: number): void {
    const clamped = clampPosition(percent);
    this.updatePosition(clamped);
  }

  getPosition(): number {
    return this.state.position;
  }

  setZoom(level: number): void {
    this.zoomPan?.setZoom(level);
  }

  getZoom(): number {
    return this.zoomPan?.getZoom() ?? 1;
  }

  resetZoom(): void {
    this.zoomPan?.resetZoom();
  }

  enterFullscreen(): void {
    this.fullscreenManager?.enter().catch(() => {});
  }

  exitFullscreen(): void {
    this.fullscreenManager?.exit().catch(() => {});
  }

  isFullscreen(): boolean {
    return this.fullscreenManager?.getIsFullscreen() ?? false;
  }

  update(newConfig: Partial<CIBeforeAfterConfig>): void {
    // BUG-01: Merge over stored user config, not just beforeSrc/afterSrc
    this.userConfig = { ...this.userConfig, ...newConfig };
    const oldConfig = this.config;
    this.config = resolveConfig(this.userConfig);
    this.anchorLayout = null; // sources, aspect ratio or orientation may change the layout

    // Update images if src changed — reset loading state and re-register handlers
    const beforeSrcChanged = this.config.beforeSrc !== oldConfig.beforeSrc;
    const afterSrcChanged = this.config.afterSrc !== oldConfig.afterSrc;

    // Detect cloudimage config changes
    const cloudimageChanged = !shallowEqual(this.config.cloudimage, oldConfig.cloudimage);

    if (beforeSrcChanged || afterSrcChanged || cloudimageChanged) {
      // Disconnect stale lazy-load observer that captured old src values
      if (this.lazyLoadObserver) {
        this.lazyLoadObserver.disconnect();
        this.lazyLoadObserver = null;
      }

      // Reset loading state for new images
      this.state.isReady = false;
      this.elements.container.classList.add('ci-before-after-loading');
      this.zoomPan?.setContentTracking(false); // the photo box size means nothing until the new images load

      if (beforeSrcChanged || cloudimageChanged) {
        this.elements.beforeImage.src = this.resolveImageSrc(this.config.beforeSrc);
      }
      if (afterSrcChanged || cloudimageChanged) {
        this.elements.afterImage.src = this.resolveImageSrc(this.config.afterSrc);
      }

      this.registerImageLoadHandlers(beforeSrcChanged || cloudimageChanged, afterSrcChanged || cloudimageChanged);

      // Toggle ResizeObserver for cloudimage
      if (this.config.cloudimage && !oldConfig.cloudimage) {
        this.initResizeObserver();
      } else if (!this.config.cloudimage && oldConfig.cloudimage) {
        this.resizeObserver?.disconnect();
        this.resizeObserver = null;
      }
    }

    // Update alt attributes
    if (this.config.beforeAlt !== oldConfig.beforeAlt) {
      this.elements.beforeImage.setAttribute('alt', this.config.beforeAlt);
    }
    if (this.config.afterAlt !== oldConfig.afterAlt) {
      this.elements.afterImage.setAttribute('alt', this.config.afterAlt);
    }

    // Update aspect ratio
    if (this.config.aspectRatio !== oldConfig.aspectRatio) {
      this.applyAspectRatio();
    }

    // Update theme
    this.elements.container.classList.toggle('ci-before-after-theme-dark', this.config.theme === 'dark');

    // Update orientation classes
    this.elements.container.classList.toggle('ci-before-after-container--horizontal', this.config.orientation === 'horizontal');
    this.elements.container.classList.toggle('ci-before-after-container--vertical', this.config.orientation === 'vertical');

    // Update mode classes
    this.elements.container.classList.toggle('ci-before-after-container--hover-mode', this.config.mode === 'hover');
    this.elements.container.classList.toggle('ci-before-after-container--click-mode', this.config.mode === 'click');

    // Update zoom-related will-change class (QUAL-07)
    this.elements.viewport.classList.toggle('ci-before-after-viewport--zoomable', this.config.zoom);

    // Rebuild handle if style or orientation changed
    if (this.config.handleStyle !== oldConfig.handleStyle || this.config.orientation !== oldConfig.orientation) {
      this.rebuildHandle();
    }

    // Update slider gestures if mode or orientation changed (BUG-07)
    if (this.config.mode !== oldConfig.mode) {
      this.sliderGestures?.updateMode(this.config.mode);
    }
    if (this.config.orientation !== oldConfig.orientation) {
      this.sliderGestures?.updateOrientation(this.config.orientation);
    }

    // Update labels only when label config changed
    if (
      this.config.labelsEnabled !== oldConfig.labelsEnabled ||
      this.config.labelBefore !== oldConfig.labelBefore ||
      this.config.labelAfter !== oldConfig.labelAfter ||
      this.config.labelPosition !== oldConfig.labelPosition ||
      this.config.orientation !== oldConfig.orientation
    ) {
      this.rebuildLabels();
    }

    // Update zoom
    if (this.config.zoom !== oldConfig.zoom) {
      this.rebuildZoom();
    } else if (this.zoomPan) {
      this.zoomPan.updateConfig(this.config);

      // Handle scrollHint change independently of zoom toggle
      if (
        this.config.scrollHint !== oldConfig.scrollHint ||
        this.config.scrollHintText !== oldConfig.scrollHintText
      ) {
        this.scrollHint?.destroy();
        this.scrollHint = null;
        if (this.config.scrollHint) {
          this.scrollHint = new ScrollHint(this.elements.container, this.config.scrollHintText);
        }
      }

      // Handle zoomControls or zoomControlsPosition change
      if (
        this.config.zoomControls !== oldConfig.zoomControls ||
        this.config.zoomControlsPosition !== oldConfig.zoomControlsPosition
      ) {
        this.zoomControlsEvents?.destroy();
        this.zoomControlsEvents = null;
        this.zoomControlsUpdateState = null;
        this.zoomControlsEl?.remove();
        this.zoomControlsEl = null;
        this.elements.container.classList.remove('ci-before-after-container--zoom-top-right');
        this.elements.container.classList.remove('ci-before-after-container--zoom-top');
        this.elements.container.classList.remove('ci-before-after-container--zoom-left');

        if (this.config.zoomControls) {
          this.mountZoomControls();
        }
      }

      // zoomMin/zoomMax may have changed without the zoom level itself changing
      this.syncZoomControlsState();
    }

    // Update initial position
    if (this.config.initialPosition !== oldConfig.initialPosition) {
      this.updatePosition(this.config.initialPosition);
    }

    // Update fullscreen
    if (this.config.fullscreenButton !== oldConfig.fullscreenButton) {
      this.rebuildFullscreen();
    }

    // Update entrance animation
    if (this.config.animateEnabled !== oldConfig.animateEnabled) {
      this.entranceAnimation?.destroy();
      this.entranceAnimation = null;
      if (this.config.animateEnabled) {
        this.initEntranceAnimation();
      }
    }

    // Update keyboard handler
    this.keyboardHandler?.updateConfig(
      this.config.orientation,
      this.config.keyboardStep,
      this.config.keyboardLargeStep,
      this.config.zoom,
    );

    // Re-render with the new config. Not a move: it must not cancel a pending
    // fullscreen restore (e.g. update() called from onFullscreenChange / React)
    if (this.config.orientation !== oldConfig.orientation) this.anchorPinned = false; // anchor is per axis
    // Same position: no onSlide (React wrappers call update() on every render)
    const suppressed = this.suppressCallbacks;
    this.suppressCallbacks = true;
    this.updatePosition(this.state.position, false);
    this.suppressCallbacks = suppressed;
  }

  destroy(): void {
    this.sliderGestures?.destroy();
    this.zoomGestures?.destroy();
    this.zoomPan?.destroy();
    this.zoomPan = null;
    this.scrollHint?.destroy();
    this.fullscreenManager?.destroy();
    this.entranceAnimation?.destroy();
    this.keyboardHandler?.destroy();
    this.events.destroy();
    this.imageEvents.destroy();
    this.resizeObserver?.disconnect();
    this.lazyLoadObserver?.disconnect();
    this.lazyLoadObserver = null;
    this.zoomControlsEvents?.destroy();
    this.zoomControlsEvents = null;
    this.zoomControlsUpdateState = null;
    this.zoomControlsEl?.remove();
    if (this.resizeDebounceTimer) clearTimeout(this.resizeDebounceTimer);
    if (this.animTransitionTimer) clearTimeout(this.animTransitionTimer);
    if (this.anchorRestoreFrame !== null) cancelAnimationFrame(this.anchorRestoreFrame);
    this.anchorResizeObserver?.disconnect();
    this.viewportBoxObserver?.disconnect();
    this.viewportBoxObserver = null;

    // SEC-03: Clear container instead of restoring unsanitized HTML
    this.elements.container.innerHTML = '';
    this.elements.container.removeAttribute('role');
    this.elements.container.removeAttribute('aria-label');
    this.elements.container.className = this.elements.container.className
      .split(' ')
      .filter((c) => !c.startsWith('ci-before-after'))
      .join(' ');
  }

  // --- Private Methods ---

  private buildDOM(container: HTMLElement): void {
    container.innerHTML = '';

    // Container setup
    const orientClass = `ci-before-after-container--${this.config.orientation}`;
    container.classList.add('ci-before-after-container', orientClass);

    if (this.config.mode === 'hover') container.classList.add('ci-before-after-container--hover-mode');
    if (this.config.mode === 'click') container.classList.add('ci-before-after-container--click-mode');
    if (this.config.theme === 'dark') container.classList.add('ci-before-after-theme-dark');

    container.classList.add('ci-before-after-loading');

    setContainerAria(container);

    // Frame: the photo's box, clips the zoomed viewport to it. In fullscreen the
    // photo is letterboxed; without the frame a zoomed photo would spill into the
    // bars, showing points that are off-screen outside fullscreen
    const frame = createElement('div', 'ci-before-after-frame');

    // Viewport (receives zoom/pan transforms)
    const viewport = createElement('div', 'ci-before-after-viewport');
    // QUAL-07: Only set will-change when zoom is enabled
    if (this.config.zoom) viewport.classList.add('ci-before-after-viewport--zoomable');

    // Wrapper (contains images)
    const wrapper = createElement('div', 'ci-before-after-wrapper');
    if (this.config.aspectRatio) {
      wrapper.style.aspectRatio = this.config.aspectRatio;
    }

    // Before image (SPEC-01: add role="img")
    const beforeImage = createElement('img', 'ci-before-after-image ci-before-after-before', {
      alt: this.config.beforeAlt,
      draggable: 'false',
      role: 'img',
    });

    // Clip wrapper for after image
    const clip = createElement('div', 'ci-before-after-clip');
    updateClipPath(clip, this.state.position, this.config.orientation);

    // After image (SPEC-01: add role="img")
    const afterImage = createElement('img', 'ci-before-after-image ci-before-after-after', {
      alt: this.config.afterAlt,
      draggable: 'false',
      role: 'img',
    });

    clip.appendChild(afterImage);
    wrapper.append(beforeImage, clip);
    viewport.appendChild(wrapper);
    frame.appendChild(viewport);
    container.appendChild(frame);

    // Handle (outside viewport for fixed positioning during zoom)
    const handle = createHandle(this.config.handleStyle, this.config.orientation, this.state.position);
    container.appendChild(handle);

    const handleGrip = handle.querySelector('.ci-before-after-handle-grip') as HTMLElement;

    // Labels
    let labelBefore: HTMLElement | null = null;
    let labelAfter: HTMLElement | null = null;

    if (this.config.labelsEnabled) {
      const labels = createLabels(
        this.config.labelBefore,
        this.config.labelAfter,
        this.config.labelPosition,
        this.config.orientation,
      );
      labelBefore = labels.before;
      labelAfter = labels.after;
      container.append(labelBefore, labelAfter);
    }

    this.elements = {
      container,
      viewport,
      wrapper,
      beforeImage,
      afterImage,
      clip,
      handle,
      handleGrip,
      labelBefore,
      labelAfter,
    };
  }

  private initModules(): void {
    // Slider gestures
    this.sliderGestures = new SliderGestures(
      this.elements.container,
      this.elements.handle,
      this.config.mode,
      this.config.orientation,
      {
        onPositionChange: (pos) => this.updatePosition(pos),
        onDragStart: () => this.onDragStart(),
        onDragEnd: () => this.onDragEnd(),
      },
    );

    // Keyboard navigation
    this.keyboardHandler = new KeyboardHandler(
      this.elements.handle,
      this.config.orientation,
      this.config.keyboardStep,
      this.config.keyboardLargeStep,
      this.config.zoom,
      {
        onPositionChange: (pos) => this.updatePosition(pos),
        getPosition: () => this.state.position,
        onZoomIn: () => this.zoomPan?.zoomIn(),
        onZoomOut: () => this.zoomPan?.zoomOut(),
        onZoomReset: () => this.zoomPan?.resetZoom(),
      },
    );

    // Zoom
    if (this.config.zoom) {
      this.initZoom();
    }

    // Fullscreen
    if (this.config.fullscreenButton) {
      this.elements.container.classList.add('ci-before-after-container--has-fullscreen');
      this.fullscreenManager = this.createFullscreenManager();
    }

    // Entrance animation
    if (this.config.animateEnabled) {
      this.initEntranceAnimation();
    }

    // ResizeObserver for cloudimage (QUAL-06: debounced)
    if (this.config.cloudimage) {
      this.initResizeObserver();
    }

    this.observeViewportBox();
  }

  private initZoom(): void {
    this.zoomPan = new ZoomPanController(
      this.elements.viewport,
      this.elements.container,
      this.config,
      (level) => {
        this.state.zoomLevel = level;
        this.syncClip();
        this.syncZoomControlsState();
        safeCall(this.config.onZoom, level);
      },
      (reason) => {
        this.syncClip();
        // Pan changes alone affect whether reset does anything
        this.syncZoomControlsState();
        // A resize-driven pan rescale is a layout change (measure it fresh, and
        // respect a pending restore); a user pan/zoom moves the photo under the divider
        if (reason === 'resize') this.handleAnchorResize();
        else this.captureImageAnchor();
      },
      () => this.syncClip(),
      this.elements.clip, // the photo box: can be taller than a fixed-height container
    );
    this.zoomPan.setContentTracking(this.state.isReady); // otherwise from onImagesReady()
    // zoomMin > 1 starts zoomed: the constructor's transform ran before this.zoomPan was set
    this.state.zoomLevel = this.zoomPan.getZoom();
    this.syncClip();

    // Scroll hint
    if (this.config.scrollHint) {
      this.scrollHint = new ScrollHint(this.elements.container, this.config.scrollHintText);
    }

    // Zoom gestures
    this.zoomGestures = new ZoomGestures(
      this.elements.container,
      this.elements.handle,
      this.zoomPan,
      () => this.scrollHint?.show(),
    );

    // Zoom controls
    if (this.config.zoomControls) {
      this.mountZoomControls();
    }
  }

  private mountZoomControls(): void {
    const controls = createZoomControls(
      this.config.zoomControlsPosition,
      {
        onZoomIn: () => this.zoomPan?.zoomIn(),
        onZoomOut: () => this.zoomPan?.zoomOut(),
        onReset: () => this.zoomPan?.resetZoom(),
      },
    );
    this.zoomControlsEl = controls.element;
    this.zoomControlsEvents = controls.events;
    this.zoomControlsUpdateState = controls.updateState;
    this.elements.container.appendChild(this.zoomControlsEl);

    this.applyZoomPositionClasses();
    this.syncZoomControlsState();
  }

  private syncZoomControlsState(): void {
    if (!this.zoomControlsUpdateState || !this.zoomPan) return;
    this.zoomControlsUpdateState({
      level: this.zoomPan.getZoom(),
      min: this.config.zoomMin,
      max: this.config.zoomMax,
      resetLevel: this.zoomPan.getResetLevel(),
      // At zoomMin > 1 the resting pan is centred, not 0
      isPanned: !this.zoomPan.isAtReset(),
    });
  }

  private applyZoomPositionClasses(): void {
    const pos = this.config.zoomControlsPosition;
    this.elements.container.classList.toggle('ci-before-after-container--zoom-top-right', pos === 'top-right');
    this.elements.container.classList.toggle('ci-before-after-container--zoom-top', pos.startsWith('top-'));
    this.elements.container.classList.toggle('ci-before-after-container--zoom-left', pos.endsWith('-left'));
  }

  /** Start position of the entrance animation (animate.from, default: left/top edge), no onSlide. */
  private moveToAnimateFrom(): void {
    // Clear any pending animation transition timer from a previous animation
    if (this.animTransitionTimer) {
      clearTimeout(this.animTransitionTimer);
      this.animTransitionTimer = null;
      this.elements.handle.style.transition = '';
      this.elements.clip.style.transition = '';
    }
    this.suppressCallbacks = true;
    this.updatePosition(this.config.animateFrom);
    this.suppressCallbacks = false;
  }

  private initEntranceAnimation(): void {
    this.moveToAnimateFrom();

    this.entranceAnimation = new EntranceAnimation(
      this.elements.container,
      this.config.animateDuration,
      this.config.animateDelay,
      this.config.animateEasing,
      this.config.animateOnce,
      (skipTransition: boolean) => {
        if (!skipTransition) {
          // Animate to initial position with CSS transitions
          this.elements.handle.style.transition =
            `left ${this.config.animateDuration}ms ${this.config.animateEasing}, top ${this.config.animateDuration}ms ${this.config.animateEasing}`;
          this.elements.clip.style.transition =
            `clip-path ${this.config.animateDuration}ms ${this.config.animateEasing}`;
        }

        // Suppress callbacks during animation — the entrance animation
        // moving to initialPosition is not a user interaction.
        this.suppressCallbacks = true;
        this.updatePosition(this.config.initialPosition);
        this.suppressCallbacks = false;

        if (!skipTransition) {
          this.animTransitionTimer = setTimeout(() => {
            this.animTransitionTimer = null;
            this.elements.handle.style.transition = '';
            this.elements.clip.style.transition = '';
          }, this.config.animateDuration);
        }
      },
      () => this.moveToAnimateFrom(),
    );
  }

  private loadImages(): void {
    const beforeSrc = this.resolveImageSrc(this.config.beforeSrc);
    const afterSrc = this.resolveImageSrc(this.config.afterSrc);

    if (this.config.lazyLoad && typeof IntersectionObserver !== 'undefined') {
      // BUG-06: Store observer for cleanup in destroy()
      this.lazyLoadObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              this.elements.beforeImage.src = beforeSrc;
              this.elements.afterImage.src = afterSrc;
              this.lazyLoadObserver?.disconnect();
              this.lazyLoadObserver = null;
            }
          }
        },
        { threshold: 0 },
      );
      this.lazyLoadObserver.observe(this.elements.container);
    } else {
      this.elements.beforeImage.src = beforeSrc;
      this.elements.afterImage.src = afterSrc;
    }

    this.registerImageLoadHandlers(true, true);
  }

  /**
   * Register load/error handlers for images. Cleans up previous handlers first.
   * When only one image changed, the unchanged image is treated as already loaded.
   */
  private registerImageLoadHandlers(beforeChanged: boolean, afterChanged: boolean): void {
    // Clean up previous image event handlers
    this.imageEvents.destroy();

    let beforeLoaded = !beforeChanged;
    let afterLoaded = !afterChanged;

    const checkReady = () => {
      if (beforeLoaded && afterLoaded) {
        this.onImagesReady();
      }
    };

    const onBeforeLoad = () => {
      if (!beforeLoaded) {
        beforeLoaded = true;
        checkReady();
      }
    };
    const onAfterLoad = () => {
      if (!afterLoaded) {
        afterLoaded = true;
        checkReady();
      }
    };

    const onBeforeError = () => {
      console.warn(`CIBeforeAfter: Failed to load image "${this.elements.beforeImage.src}"`);
      if (!beforeLoaded) {
        beforeLoaded = true;
        checkReady();
      }
    };
    const onAfterError = () => {
      console.warn(`CIBeforeAfter: Failed to load image "${this.elements.afterImage.src}"`);
      if (!afterLoaded) {
        afterLoaded = true;
        checkReady();
      }
    };

    this.imageEvents.on(this.elements.beforeImage, 'load', onBeforeLoad);
    this.imageEvents.on(this.elements.afterImage, 'load', onAfterLoad);
    this.imageEvents.on(this.elements.beforeImage, 'error', onBeforeError);
    this.imageEvents.on(this.elements.afterImage, 'error', onAfterError);

    // Handle already cached images
    if (this.elements.beforeImage.complete && this.elements.beforeImage.src) onBeforeLoad();
    if (this.elements.afterImage.complete && this.elements.afterImage.src) onAfterLoad();
  }

  private onImagesReady(): void {
    if (this.state.isReady) return;
    this.state.isReady = true;

    this.applyAspectRatio();
    const { naturalWidth, naturalHeight } = this.elements.beforeImage;
    // Fullscreen sizes the viewport to the photo (no bars inside the image), see index.css.
    // A new photo without a size (failed to load) must not keep the previous one's ratio
    const frame = this.elements.viewport.parentElement as HTMLElement;
    if (naturalWidth && naturalHeight) {
      frame.style.setProperty('--ci-before-after-ratio', String(naturalWidth / naturalHeight));
      frame.classList.add('ci-before-after-frame--has-ratio');
    } else {
      frame.style.removeProperty('--ci-before-after-ratio');
      frame.classList.remove('ci-before-after-frame--has-ratio');
    }

    this.elements.container.classList.remove('ci-before-after-loading');
    this.anchorLayout = null; // natural size and aspect ratio are known now
    this.clipSize = null;
    this.zoomPan?.setContentTracking(true);
    this.captureImageAnchor();
    safeCall(this.config.onReady);
  }

  /** A configured aspectRatio wins; without one, the before image's own ratio once it has loaded. */
  private applyAspectRatio(): void {
    const { naturalWidth, naturalHeight } = this.elements.beforeImage;
    const natural = this.state.isReady && naturalWidth && naturalHeight ? `${naturalWidth} / ${naturalHeight}` : '';
    this.elements.wrapper.style.aspectRatio = this.config.aspectRatio || natural;
  }

  /**
   * Viewport box when zoom is off (ZoomPanController tracks it otherwise).
   * Fullscreen can letterbox the photo, so the divider (a % of the container)
   * and the clip (a % of the viewport) need it too. Cached; kept fresh by
   * observeViewportBox().
   */
  private getStaticViewportBox(): ViewportBox {
    if (!this.staticViewportBox) {
      this.staticViewportBox = measureViewportBox(this.elements.viewport, this.elements.container);
    }
    return this.staticViewportBox;
  }

  private observeViewportBox(): void {
    if (typeof ResizeObserver === 'undefined') return;
    this.viewportBoxObserver = new ResizeObserver(() => {
      // The photo box can change on its own (image load in a fixed-height container)
      const clip = this.measureClipSize();
      const clipChanged = clip.width > 0 && clip.height > 0 && !(this.clipSize && sameSize(clip, this.clipSize));
      if (clipChanged) this.clipSize = clip;

      if (this.zoomPan) {
        this.staticViewportBox = null; // ZoomPanController owns the box; re-measure if zoom is turned off
        if (clipChanged) this.syncClip();
        return;
      }
      const box = measureViewportBox(this.elements.viewport, this.elements.container);
      // Hidden: keep the last real box
      const boxChanged = !isEmptyBox(box) && !(this.staticViewportBox && sameBox(box, this.staticViewportBox));
      if (boxChanged) this.staticViewportBox = box;
      if (boxChanged || clipChanged) this.syncClip();
    });
    this.viewportBoxObserver.observe(this.elements.container);
    this.viewportBoxObserver.observe(this.elements.viewport);
    this.viewportBoxObserver.observe(this.elements.clip);
  }

  private measureClipSize(): { width: number; height: number } {
    const zoom = this.zoomPan?.getRenderedTransform().zoom ?? 1;
    return measureLayoutSize(this.elements.clip, this.elements.container, zoom);
  }

  /** Cached photo box size; null while it has no layout (falls back to the viewport). */
  private getClipSize(): { width: number; height: number } | null {
    if (!this.clipSize) {
      const size = this.measureClipSize();
      if (size.width > 0 && size.height > 0) this.clipSize = size;
    }
    return this.clipSize;
  }

  private getClipZoomInfo(): ClipZoomInfo | undefined {
    // Rendered (not target) transform, so the clip edge stays on the divider
    // while a zoom transition animates
    const { zoom, panX, panY } = this.zoomPan?.getRenderedTransform() ?? { zoom: 1, panX: 0, panY: 0 };
    const box = this.zoomPan?.getViewportBox() ?? this.getStaticViewportBox();
    const clip = this.getClipSize();
    const horizontal = this.config.orientation === 'horizontal';
    const clipFillsViewport = !clip
      || Math.abs((horizontal ? clip.width - box.width : clip.height - box.height)) < 0.5;
    if (zoom <= 1 && panX === 0 && panY === 0 && boxFillsContainer(box) && clipFillsViewport) return undefined;
    return {
      clipWidth: clip?.width,
      clipHeight: clip?.height,
      level: zoom,
      panX,
      panY,
      containerWidth: box.containerWidth,
      containerHeight: box.containerHeight,
      viewportWidth: box.width,
      viewportHeight: box.height,
      viewportX: box.x,
      viewportY: box.y,
    };
  }

  private syncClip(): void {
    updateClipPath(this.elements.clip, this.state.position, this.config.orientation, this.getClipZoomInfo());
  }

  /**
   * @param isMove false for re-renders and restores: they neither cancel a pending
   *   fullscreen restore nor replace an anchor kept after a clamped restore.
   */
  private updatePosition(position: number, isMove = true): void {
    this.state.position = clampPosition(position);
    updateClipPath(this.elements.clip, this.state.position, this.config.orientation, this.getClipZoomInfo());
    updateHandlePosition(this.elements.handle, this.state.position, this.config.orientation);
    updateAriaValue(this.elements.handle, this.state.position);
    updateLabelVisibility(
      this.elements.labelBefore,
      this.elements.labelAfter,
      this.state.position,
      this.config.orientation,
    );
    // A move by the user or the API during a pending fullscreen restore wins over it
    if (isMove && this.restoringAnchor && !this.suppressCallbacks) this.cancelAnchorRestore();
    this.captureImageAnchor(!isMove);
    // BUG-10: Only fire callback when not suppressed (e.g. during init/animation setup)
    if (!this.suppressCallbacks) {
      safeCall(this.config.onSlide, this.state.position);
    }
  }

  private onDragStart(): void {
    if (this.restoringAnchor) this.cancelAnchorRestore(); // grabbing the handle wins over the restore
    this.state.isDragging = true;
    this.elements.container.classList.add('ci-before-after-container--dragging');
  }

  private onDragEnd(): void {
    this.state.isDragging = false;
    this.elements.container.classList.remove('ci-before-after-container--dragging');
  }

  private resolveImageSrc(src: string): string {
    if (this.config.cloudimage) {
      const width = this.elements.container.getBoundingClientRect().width || 800;
      return buildCloudimageUrl(src, width, this.config.cloudimage);
    }
    return src;
  }

  private rebuildHandle(): void {
    const hadFocus = document.activeElement === this.elements.handle;
    this.elements.handle.remove();
    const handle = createHandle(this.config.handleStyle, this.config.orientation, this.state.position);
    this.elements.container.appendChild(handle);
    this.elements.handle = handle;
    this.elements.handleGrip = handle.querySelector('.ci-before-after-handle-grip') as HTMLElement;

    // Rebind modules that depend on handle
    this.sliderGestures?.destroy();
    this.sliderGestures = new SliderGestures(
      this.elements.container,
      this.elements.handle,
      this.config.mode,
      this.config.orientation,
      {
        onPositionChange: (pos) => this.updatePosition(pos),
        onDragStart: () => this.onDragStart(),
        onDragEnd: () => this.onDragEnd(),
      },
    );

    this.keyboardHandler?.destroy();
    this.keyboardHandler = new KeyboardHandler(
      this.elements.handle,
      this.config.orientation,
      this.config.keyboardStep,
      this.config.keyboardLargeStep,
      this.config.zoom,
      {
        onPositionChange: (pos) => this.updatePosition(pos),
        getPosition: () => this.state.position,
        onZoomIn: () => this.zoomPan?.zoomIn(),
        onZoomOut: () => this.zoomPan?.zoomOut(),
        onZoomReset: () => this.zoomPan?.resetZoom(),
      },
    );

    if (this.zoomGestures && this.zoomPan) {
      this.zoomGestures.destroy();
      this.zoomGestures = new ZoomGestures(
        this.elements.container,
        this.elements.handle,
        this.zoomPan,
        () => this.scrollHint?.show(),
      );
    }

    // Restore keyboard focus if it was on the old handle
    if (hadFocus) {
      this.elements.handle.focus();
    }
  }

  private rebuildLabels(): void {
    this.elements.labelBefore?.remove();
    this.elements.labelAfter?.remove();
    this.elements.labelBefore = null;
    this.elements.labelAfter = null;

    if (this.config.labelsEnabled) {
      const labels = createLabels(
        this.config.labelBefore,
        this.config.labelAfter,
        this.config.labelPosition,
        this.config.orientation,
      );
      this.elements.labelBefore = labels.before;
      this.elements.labelAfter = labels.after;
      this.elements.container.append(labels.before, labels.after);
      updateLabelVisibility(labels.before, labels.after, this.state.position, this.config.orientation);
    }
  }

  private rebuildZoom(): void {
    this.zoomGestures?.destroy();
    this.zoomGestures = null;
    this.scrollHint?.destroy();
    this.scrollHint = null;
    this.zoomControlsEvents?.destroy();
    this.zoomControlsEvents = null;
    this.zoomControlsUpdateState = null;
    this.zoomControlsEl?.remove();
    this.zoomControlsEl = null;
    this.zoomPan?.destroy();
    this.zoomPan = null;
    this.staticViewportBox = null; // re-measured on demand while zoom is off
    this.elements.container.classList.remove('ci-before-after-container--zoom-top-right');
    this.elements.container.classList.remove('ci-before-after-container--zoom-top');
    this.elements.container.classList.remove('ci-before-after-container--zoom-left');

    if (this.config.zoom) {
      this.initZoom();
    }
  }

  private rebuildFullscreen(): void {
    // A restore scheduled by a switch just before must not move the divider afterwards
    this.cancelAnchorRestore();
    this.fullscreenManager?.destroy();
    this.fullscreenManager = null;
    this.anchorResizeObserver?.disconnect();
    this.anchorResizeObserver = null;
    this.elements.container.classList.remove('ci-before-after-container--has-fullscreen');

    if (this.config.fullscreenButton) {
      this.elements.container.classList.add('ci-before-after-container--has-fullscreen');
      this.fullscreenManager = this.createFullscreenManager();
    }
  }

  private createFullscreenManager(): FullscreenManager {
    this.observeAnchorResize();
    return new FullscreenManager(
      this.elements.container,
      (isFullscreen) => {
        this.state.isFullscreen = isFullscreen;
        this.scheduleAnchorRestore();
        safeCall(this.config.onFullscreenChange, isFullscreen);
      },
    );
  }

  /**
   * Responsive resizes outside fullscreen also move the photo under the divider
   * (object-fit: cover), so re-capture the anchor after them. Resizes caused by
   * a fullscreen switch restore the anchor instead.
   */
  private observeAnchorResize(): void {
    if (this.anchorResizeObserver || typeof ResizeObserver === 'undefined') return;
    this.anchorResizeObserver = new ResizeObserver(() => this.handleAnchorResize());
    this.anchorResizeObserver.observe(this.elements.container);
  }

  /** Layout changed (container resize, or zoom rescaling its pan on resize). */
  private handleAnchorResize(): void {
    if (!this.config.fullscreenButton) return;
    if (this.restoringAnchor) return; // the pending restore measures the new layout
    // Fullscreen state already switched but fullscreenchange not handled yet
    // (event order differs between browsers): leave it to the restore
    if ((getFullscreenElement() === this.elements.container) !== this.state.isFullscreen) return;
    this.anchorLayout = null;
    if (now() < this.anchorSettleUntil) {
      this.scheduleAnchorRestore(); // skipped at restore time if the handle is held
      return;
    }
    this.captureImageAnchor(true);
  }

  /**
   * Fullscreen changes the container size and object-fit (cover → contain),
   * so the photo moves under the divider. Put the divider back on the same
   * photo point once the new layout — and the zoom pan adjustment, which runs
   * in a ResizeObserver — has settled: two frames after the change.
   */
  private scheduleAnchorRestore(): void {
    if (!this.config.fullscreenButton) return; // fullscreen turned off via update(): keep the position
    if (this.imageAnchor === null || typeof requestAnimationFrame === 'undefined') return;
    if (this.anchorRestoreFrame !== null) cancelAnimationFrame(this.anchorRestoreFrame);
    this.restoringAnchor = true;
    this.anchorRestoreFrame = requestAnimationFrame(() => {
      this.anchorRestoreFrame = requestAnimationFrame(() => {
        this.anchorRestoreFrame = null;
        this.restoringAnchor = false;
        this.anchorLayout = null;
        // The handle is held (grabbed during a trailing resize): the user's position wins
        if (this.state.isDragging) return;
        const anchor = this.imageAnchor;
        const geometry = this.anchorGeometry();
        if (anchor === null || !geometry) return;
        const position = imageFractionToPosition(anchor, geometry);
        // Clamped to 0/100 → a different photo point: keep the original anchor for the next switch
        this.anchorPinned = position < 0 || position > 100;
        // Same photo point in a new layout is not a user slide: no onSlide
        this.suppressCallbacks = true;
        this.updatePosition(position, false);
        this.suppressCallbacks = false;
        this.anchorSettleUntil = now() + ANCHOR_SETTLE_MS;
      });
    });
  }

  private cancelAnchorRestore(): void {
    if (this.anchorRestoreFrame !== null) cancelAnimationFrame(this.anchorRestoreFrame);
    this.anchorRestoreFrame = null;
    this.restoringAnchor = false;
    this.anchorLayout = null; // measured before the switch
  }

  /** @param passive re-render / resize, not a move: skipped while the anchor is pinned */
  private captureImageAnchor(passive = false): void {
    if (this.restoringAnchor || !this.config.fullscreenButton) return;
    if (passive && this.anchorPinned) return;
    if (!passive) this.anchorPinned = false;
    const geometry = this.anchorGeometry();
    if (geometry) {
      this.imageAnchor = positionToImageFraction(this.state.position, geometry);
    }
  }

  /** Cached layout + current orientation, zoom and pan: no layout reads once cached. */
  private anchorGeometry(): AnchorGeometry | null {
    const layout = this.anchorLayout ?? (this.anchorLayout = this.measureAnchorLayout());
    const h = this.config.orientation === 'horizontal';
    const pan = this.zoomPan?.getPan() ?? { x: 0, y: 0 };
    const geometry: AnchorGeometry = {
      containerSize: h ? layout.containerWidth : layout.containerHeight,
      viewportOffset: h ? layout.viewportX : layout.viewportY,
      imageOffset: h ? layout.imageX : layout.imageY,
      boxMain: h ? layout.boxWidth : layout.boxHeight,
      boxCross: h ? layout.boxHeight : layout.boxWidth,
      naturalMain: h ? layout.naturalWidth : layout.naturalHeight,
      naturalCross: h ? layout.naturalHeight : layout.naturalWidth,
      objectFit: layout.objectFit,
      objectPosition: h ? layout.positionX : layout.positionY,
      zoom: this.zoomPan?.getZoom() ?? 1,
      pan: h ? pan.x : pan.y,
    };
    return isUsableGeometry(geometry) ? geometry : null;
  }

  private measureAnchorLayout(): AnchorLayout {
    const { container, viewport, beforeImage } = this.elements;
    const style = getComputedStyle(beforeImage);
    const [positionX, positionY] = splitObjectPosition(style.objectPosition);
    return {
      containerWidth: container.clientWidth,
      containerHeight: container.clientHeight,
      viewportX: offsetWithin(viewport, container, true),
      viewportY: offsetWithin(viewport, container, false),
      imageX: offsetWithin(beforeImage, viewport, true),
      imageY: offsetWithin(beforeImage, viewport, false),
      boxWidth: beforeImage.offsetWidth,
      boxHeight: beforeImage.offsetHeight,
      naturalWidth: beforeImage.naturalWidth,
      naturalHeight: beforeImage.naturalHeight,
      objectFit: style.objectFit || 'fill',
      positionX,
      positionY,
    };
  }

  private initResizeObserver(): void {
    if (typeof ResizeObserver === 'undefined') return;

    this.resizeObserver = new ResizeObserver(() => {
      // QUAL-06: Debounce cloudimage resize requests
      if (this.resizeDebounceTimer) clearTimeout(this.resizeDebounceTimer);
      this.resizeDebounceTimer = setTimeout(() => {
        if (this.config.cloudimage) {
          const newBeforeSrc = this.resolveImageSrc(this.config.beforeSrc);
          const newAfterSrc = this.resolveImageSrc(this.config.afterSrc);
          // Only set src when URL actually changed to avoid unnecessary network requests
          if (this.elements.beforeImage.src !== newBeforeSrc) {
            this.elements.beforeImage.src = newBeforeSrc;
          }
          if (this.elements.afterImage.src !== newAfterSrc) {
            this.elements.afterImage.src = newAfterSrc;
          }
        }
        this.resizeDebounceTimer = null;
      }, 200);
    });

    this.resizeObserver.observe(this.elements.container);
  }
}

function safeCall<T extends unknown[]>(fn: ((...args: T) => void) | undefined, ...args: T): void {
  if (!fn) return;
  try {
    fn(...args);
  } catch (err) {
    console.error('CIBeforeAfter: callback error:', err);
  }
}

function shallowEqual<T extends object>(a: T | undefined, b: T | undefined): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const keysA = Object.keys(a) as (keyof T)[];
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

/** How long resizes after a fullscreen restore still count as part of the switch. */
const ANCHOR_SETTLE_MS = 500;

const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Untransformed layout values the image anchor needs, for both axes. */
interface AnchorLayout {
  containerWidth: number;
  containerHeight: number;
  viewportX: number;
  viewportY: number;
  imageX: number;
  imageY: number;
  boxWidth: number;
  boxHeight: number;
  naturalWidth: number;
  naturalHeight: number;
  objectFit: string;
  positionX: string;
  positionY: string;
}

/** Untransformed offset of `el` inside `ancestor`, summed along the offsetParent chain. */
function offsetWithin(el: HTMLElement, ancestor: HTMLElement, horizontal: boolean): number {
  let offset = 0;
  let node: HTMLElement | null = el;
  while (node && node !== ancestor) {
    offset += horizontal ? node.offsetLeft : node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return offset;
}
