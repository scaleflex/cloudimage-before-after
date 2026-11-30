const ke = ["drag", "hover", "click"], Le = ["horizontal", "vertical"], Ae = ["light", "dark"], Ee = ["arrows", "circle", "line"], Se = ["top", "bottom"], Te = [
  "top-left",
  "top-center",
  "top-right",
  "bottom-left",
  "bottom-center",
  "bottom-right"
], m = {
  beforeAlt: "Before",
  afterAlt: "After",
  mode: "drag",
  orientation: "horizontal",
  initialPosition: 50,
  zoom: !1,
  zoomMax: 4,
  zoomMin: 1,
  theme: "light",
  handleStyle: "arrows",
  labelPosition: "top",
  animateFrom: 0,
  animateOnce: !0,
  fullscreenButton: !0,
  lazyLoad: !0,
  zoomControls: !0,
  zoomControlsPosition: "bottom-right",
  scrollHint: !0,
  scrollHintText: "{modifier} + scroll or pinch to zoom",
  keyboardStep: 1,
  keyboardLargeStep: 10
};
function re(o) {
  const e = o.labels;
  let t = !0, i = "Before", n = "After";
  e === !1 ? t = !1 : typeof e == "object" && (i = e.before ?? "Before", n = e.after ?? "After");
  const s = o.animate;
  let r = !1, a = 800, l = 0, c = "ease-out", f = m.animateFrom;
  s === !0 ? r = !0 : typeof s == "object" && (r = !0, a = Math.max(0, s.duration ?? 800), l = Math.max(0, s.delay ?? 0), c = s.easing ?? "ease-out", s.from !== void 0 && Number.isFinite(s.from) && (f = ae(s.from)));
  const h = o.zoom ?? m.zoom;
  return {
    beforeSrc: o.beforeSrc,
    afterSrc: o.afterSrc,
    beforeAlt: o.beforeAlt ?? m.beforeAlt,
    afterAlt: o.afterAlt ?? m.afterAlt,
    mode: y(o.mode, ke, m.mode, "mode"),
    orientation: y(o.orientation, Le, m.orientation, "orientation"),
    initialPosition: ae(o.initialPosition ?? m.initialPosition),
    zoom: h,
    zoomMax: Math.max(1, o.zoomMax ?? m.zoomMax),
    zoomMin: Math.max(1, Math.min(o.zoomMin ?? m.zoomMin, o.zoomMax ?? m.zoomMax)),
    theme: y(o.theme, Ae, m.theme, "theme"),
    handleStyle: y(o.handleStyle, Ee, m.handleStyle, "handleStyle"),
    labelsEnabled: t,
    labelBefore: i,
    labelAfter: n,
    labelPosition: y(o.labelPosition, Se, m.labelPosition, "labelPosition"),
    animateEnabled: r,
    animateDuration: a,
    animateDelay: l,
    animateEasing: c,
    animateFrom: f,
    animateOnce: o.animateOnce ?? m.animateOnce,
    fullscreenButton: o.fullscreenButton ?? m.fullscreenButton,
    lazyLoad: o.lazyLoad ?? m.lazyLoad,
    zoomControls: o.zoomControls ?? (h ? m.zoomControls : !1),
    zoomControlsPosition: y(o.zoomControlsPosition, Te, m.zoomControlsPosition, "zoomControlsPosition"),
    scrollHint: o.scrollHint ?? (h ? m.scrollHint : !1),
    // Untyped (UMD / data attribute) callers can pass anything: only a non-empty string
    scrollHintText: typeof o.scrollHintText == "string" && o.scrollHintText ? o.scrollHintText : m.scrollHintText,
    keyboardStep: Math.max(0.5, o.keyboardStep ?? m.keyboardStep),
    keyboardLargeStep: Math.max(1, o.keyboardLargeStep ?? m.keyboardLargeStep),
    onSlide: o.onSlide,
    onZoom: o.onZoom,
    onFullscreenChange: o.onFullscreenChange,
    onReady: o.onReady,
    aspectRatio: o.aspectRatio,
    cloudimage: o.cloudimage
  };
}
function z(o, e, t) {
  if (e.includes(o)) return o;
  console.warn(`CIBeforeAfter: Invalid ${t} "${o}". Allowed: ${e.join(", ")}`);
}
function y(o, e, t, i) {
  return o === void 0 ? t : e.includes(o) ? o : (console.warn(`CIBeforeAfter: Invalid ${i} "${o}". Allowed: ${e.join(", ")}. Using default "${t}".`), t);
}
function Fe(o) {
  const e = (k) => o.getAttribute(`data-ci-before-after-${k}`), t = (k) => {
    const L = e(k);
    if (L !== null)
      return L === "true";
  }, i = (k) => {
    const L = e(k);
    if (L === null) return;
    const se = parseFloat(L);
    return isNaN(se) ? void 0 : se;
  }, n = e("before-src"), s = e("after-src");
  if (!n || !s)
    throw new Error("CIBeforeAfter: data-ci-before-after-before-src and data-ci-before-after-after-src are required");
  const r = {
    beforeSrc: n,
    afterSrc: s
  }, a = e("before-alt");
  a !== null && (r.beforeAlt = a);
  const l = e("after-alt");
  l !== null && (r.afterAlt = l);
  const c = e("mode");
  c && (r.mode = z(c, ke, "mode"));
  const f = e("orientation");
  f && (r.orientation = z(f, Le, "orientation"));
  const h = i("initial-position");
  h !== void 0 && (r.initialPosition = h);
  const d = t("zoom");
  d !== void 0 && (r.zoom = d);
  const b = i("zoom-max");
  b !== void 0 && (r.zoomMax = b);
  const p = i("zoom-min");
  p !== void 0 && (r.zoomMin = p);
  const g = e("theme");
  g && (r.theme = z(g, Ae, "theme"));
  const x = e("handle-style");
  x && (r.handleStyle = z(x, Ee, "handleStyle"));
  const C = t("labels"), P = e("label-before"), X = e("label-after");
  C === !1 ? r.labels = !1 : P !== null || X !== null ? r.labels = {
    before: P ?? void 0,
    after: X ?? void 0
  } : C === !0 && (r.labels = !0);
  const $ = e("label-position");
  $ && (r.labelPosition = z($, Se, "labelPosition"));
  const N = t("animate"), j = i("animate-duration"), V = i("animate-delay"), M = e("animate-easing"), _ = i("animate-from");
  e("animate") === "false" ? r.animate = !1 : j !== void 0 || V !== void 0 || _ !== void 0 || M != null ? r.animate = {
    duration: j,
    delay: V,
    easing: M ?? void 0,
    from: _
  } : N !== void 0 && (r.animate = N);
  const U = t("animate-once");
  U !== void 0 && (r.animateOnce = U);
  const G = t("fullscreen-button");
  G !== void 0 && (r.fullscreenButton = G);
  const q = t("lazy-load");
  q !== void 0 && (r.lazyLoad = q);
  const K = t("zoom-controls");
  K !== void 0 && (r.zoomControls = K);
  const J = e("zoom-controls-position");
  J && (r.zoomControlsPosition = z(J, Te, "zoomControlsPosition"));
  const Q = t("scroll-hint");
  Q !== void 0 && (r.scrollHint = Q);
  const ee = e("scroll-hint-text");
  ee && (r.scrollHintText = ee);
  const te = i("keyboard-step");
  te !== void 0 && (r.keyboardStep = te);
  const ie = i("keyboard-large-step");
  ie !== void 0 && (r.keyboardLargeStep = ie);
  const oe = e("aspect-ratio");
  oe !== null && (r.aspectRatio = oe);
  const ne = e("ci-token");
  return ne && (r.cloudimage = {
    token: ne,
    apiVersion: e("ci-api-version") ?? void 0,
    domain: e("ci-domain") ?? void 0,
    limitFactor: i("ci-limit-factor"),
    params: e("ci-params") ?? void 0
  }), r;
}
function ae(o) {
  return isFinite(o) ? Math.max(0, Math.min(100, o)) : 50;
}
const le = "ci-before-after-styles";
function ce(o) {
  if (!W() || document.getElementById(le)) return;
  const e = document.createElement("style");
  e.id = le, e.textContent = o, document.head.appendChild(e);
}
function u(o, e, t) {
  const i = document.createElement(o);
  if (e && (i.className = e), t)
    for (const [n, s] of Object.entries(t))
      i.setAttribute(n, s);
  return i;
}
function Be(o) {
  if (typeof o == "string") {
    const e = document.querySelector(o);
    if (!e)
      throw new Error(`CIBeforeAfter: Element not found for selector "${o}"`);
    return e;
  }
  return o;
}
function W() {
  return typeof window < "u" && typeof document < "u";
}
function O() {
  if (!W()) return !1;
  const o = document;
  return !!(o.fullscreenEnabled || o.webkitFullscreenEnabled);
}
function De(o) {
  const e = o;
  return e.requestFullscreen ? e.requestFullscreen() : e.webkitRequestFullscreen ? e.webkitRequestFullscreen() : Promise.reject(new Error("Fullscreen API not supported"));
}
function he() {
  const o = document;
  return o.exitFullscreen ? o.exitFullscreen() : o.webkitExitFullscreen ? o.webkitExitFullscreen() : Promise.reject(new Error("Fullscreen API not supported"));
}
function Z() {
  const o = document;
  return o.fullscreenElement || o.webkitFullscreenElement || null;
}
class w {
  constructor() {
    this.cleanups = [];
  }
  on(e, t, i, n) {
    e.addEventListener(t, i, n), this.cleanups.push(() => e.removeEventListener(t, i, n));
  }
  onPassive(e, t, i) {
    this.on(e, t, i, { passive: !0 });
  }
  onNonPassive(e, t, i) {
    this.on(e, t, i, { passive: !1 });
  }
  destroy() {
    for (const e of this.cleanups)
      e();
    this.cleanups = [];
  }
}
function Ze(o, e) {
  var n;
  let t, i;
  if ("touches" in o) {
    const s = o.touches[0] || ((n = o.changedTouches) == null ? void 0 : n[0]);
    if (!s) return { x: 0, y: 0 };
    t = s.clientX, i = s.clientY;
  } else
    t = o.clientX, i = o.clientY;
  return {
    x: t - e.left,
    y: i - e.top
  };
}
function E(o, e, t) {
  const { x: i, y: n } = Ze(o, e), s = t === "horizontal" ? e.width : e.height;
  return s === 0 ? 50 : Math.max(0, Math.min(100, (t === "horizontal" ? i : n) / s * 100));
}
function A(o, e) {
  const t = o.target;
  if (!(t instanceof Element)) return !1;
  const i = t.closest("button, .ci-before-after-zoom-controls");
  return i !== null && i !== e && e.contains(i);
}
const Ye = /^[a-zA-Z0-9_-]+$/, We = /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, Xe = /^v\d+$/;
function $e(o) {
  if (!Ye.test(o.token))
    throw new Error(`CIBeforeAfter: Invalid cloudimage token "${o.token}". Must match [a-zA-Z0-9_-]+`);
  if (o.domain && !We.test(o.domain))
    throw new Error(`CIBeforeAfter: Invalid cloudimage domain "${o.domain}".`);
  if (o.apiVersion && !Xe.test(o.apiVersion))
    throw new Error(`CIBeforeAfter: Invalid cloudimage apiVersion "${o.apiVersion}". Must be "v" followed by digits.`);
}
function Ne(o, e, t) {
  $e(t);
  const {
    token: i,
    apiVersion: n = "v7",
    domain: s = "cloudimg.io",
    limitFactor: r = 100,
    params: a = "",
    devicePixelRatioList: l = [1, 1.5, 2]
  } = t, c = typeof window < "u" && window.devicePixelRatio || 1, h = (l.length > 0 ? l : [1]).reduce(
    (C, P) => Math.abs(P - c) < Math.abs(C - c) ? P : C
  ), d = r > 0 ? r : 100, b = e * h, p = Math.ceil(b / d) * d, g = `https://${i}.${s}/${n}`, x = a ? `?${a}&w=${p}` : `?w=${p}`;
  return o.startsWith("http://") || o.startsWith("https://") ? `${g}/${o}${x}` : `${g}/${o}${x}`;
}
function H(o, e, t, i) {
  let n = e;
  if (i) {
    const r = t === "horizontal", a = r ? i.containerWidth : i.containerHeight, l = (r ? i.viewportWidth : i.viewportHeight) ?? a, c = (r ? i.viewportX : i.viewportY) ?? 0, f = r ? i.panX : i.panY, h = (r ? i.clipWidth : i.clipHeight) || l;
    h > 0 && (n = (e / 100 * a - c - f) / (i.level * h) * 100, n = Math.max(0, Math.min(100, n)));
  }
  const s = t === "horizontal" ? `inset(0 0 0 ${n}%)` : `inset(${n}% 0 0 0)`;
  o.style.clipPath = s, o.style.setProperty("-webkit-clip-path", s);
}
function je(o, e, t) {
  t === "horizontal" ? (o.style.left = `${e}%`, o.style.top = "") : (o.style.top = `${e}%`, o.style.left = "");
}
function fe(o) {
  return isFinite(o) ? Math.max(0, Math.min(100, o)) : 50;
}
const Ve = { zoom: 1, panX: 0, panY: 0 }, v = 0.5;
function R(o, e = o.getBoundingClientRect()) {
  const t = o.offsetWidth > 0 && e.width > 0 ? e.width / o.offsetWidth : 1, i = o.offsetHeight > 0 && e.height > 0 ? e.height / o.offsetHeight : 1;
  return { x: Math.abs(t - 1) < 0.01 ? 1 : t, y: Math.abs(i - 1) < 0.01 ? 1 : i };
}
function Y(o, e, t = Ve) {
  const i = e.getBoundingClientRect(), n = R(e, i), s = e.offsetWidth ? e.offsetWidth - e.clientWidth : 0, r = e.offsetHeight ? e.offsetHeight - e.clientHeight : 0, a = i.width / n.x - s || e.clientWidth, l = i.height / n.y - r || e.clientHeight, c = e.clientLeft || 0, f = e.clientTop || 0, h = o.getBoundingClientRect();
  if (h.width > 0 && h.height > 0 && t.zoom > 0)
    return {
      width: h.width / n.x / t.zoom,
      height: h.height / n.y / t.zoom,
      x: (h.left - i.left) / n.x - c - t.panX,
      y: (h.top - i.top) / n.y - f - t.panY,
      containerWidth: a,
      containerHeight: l
    };
  if (o.offsetWidth > 0 && o.offsetHeight > 0) {
    let d = 0, b = 0;
    for (let p = o; p && p !== e; p = p.offsetParent)
      d += p.offsetLeft, b += p.offsetTop;
    return {
      width: o.offsetWidth,
      height: o.offsetHeight,
      x: d,
      y: b,
      containerWidth: a,
      containerHeight: l
    };
  }
  return { width: a, height: l, x: 0, y: 0, containerWidth: a, containerHeight: l };
}
function Ie(o, e, t = 1) {
  const i = o.getBoundingClientRect();
  if (i.width > 0 && i.height > 0 && t > 0) {
    const n = R(e);
    return { width: i.width / n.x / t, height: i.height / n.y / t };
  }
  return { width: o.offsetWidth, height: o.offsetHeight };
}
function Re(o, e) {
  return Math.abs(o.width - e.width) < v && Math.abs(o.height - e.height) < v;
}
function I(o) {
  return !(o.width > 0 && o.height > 0);
}
function _e(o) {
  return Math.abs(o.x) < v && Math.abs(o.y) < v && Math.abs(o.width - o.containerWidth) < v && Math.abs(o.height - o.containerHeight) < v;
}
function Me(o, e) {
  const t = (i, n) => Math.abs(i - n) < v;
  return t(o.width, e.width) && t(o.height, e.height) && t(o.x, e.x) && t(o.y, e.y) && t(o.containerWidth, e.containerWidth) && t(o.containerHeight, e.containerHeight);
}
const Ue = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>', Ge = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>', qe = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>', Ke = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>', Je = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 8 22 12 18 16"/><polyline points="6 8 2 12 6 16"/><line x1="2" x2="22" y1="12" y2="12"/></svg>', Qe = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="8 18 12 22 16 18"/><polyline points="8 6 12 2 16 6"/><line x1="12" x2="12" y1="2" y2="22"/></svg>';
function de(o, e, t) {
  const i = u("div", `ci-before-after-handle ci-before-after-handle--${o}`, {
    role: "slider",
    "aria-valuenow": String(Math.round(t)),
    "aria-valuemin": "0",
    "aria-valuemax": "100",
    "aria-label": "Image comparison slider. Use arrow keys to adjust the before and after split position.",
    "aria-orientation": e,
    tabindex: "0"
  });
  switch (e === "horizontal" ? i.style.left = `${t}%` : i.style.top = `${t}%`, o) {
    case "arrows":
      et(i, e);
      break;
    case "circle":
      tt(i, e);
      break;
    case "line":
      it(i);
      break;
  }
  return i;
}
function et(o, e) {
  const t = u("div", "ci-before-after-handle-line"), i = u("div", "ci-before-after-handle-grip"), n = u("div", "ci-before-after-handle-line");
  e === "horizontal" ? i.innerHTML = Ue + Ge : i.innerHTML = qe + Ke, o.append(t, i, n);
}
function tt(o, e) {
  const t = u("div", "ci-before-after-handle-grip");
  e === "horizontal" ? t.innerHTML = Je : t.innerHTML = Qe, o.append(t);
}
function it(o) {
  const e = u("div", "ci-before-after-handle-line"), t = u("div", "ci-before-after-handle-grip ci-before-after-handle-grip--pill"), i = u("div", "ci-before-after-handle-line");
  o.append(e, t, i);
}
class me {
  constructor(e, t, i, n, s) {
    this.container = e, this.handle = t, this.mode = i, this.orientation = n, this.callbacks = s, this.events = new w(), this.containerRect = null, this.rafId = null, this.pendingPosition = null, this.abortController = null, this.bind();
  }
  bind() {
    switch (this.mode) {
      case "drag":
        this.bindDrag();
        break;
      case "hover":
        this.bindHover();
        break;
      case "click":
        this.bindClick();
        break;
    }
  }
  bindDrag() {
    this.events.on(this.handle, "mousedown", (e) => {
      e.preventDefault(), this.startDrag();
    }), this.events.on(this.handle, "touchstart", (e) => {
      e.preventDefault(), this.handle.focus(), this.startTouchDrag();
    }, { passive: !1 });
  }
  startDrag() {
    this.cleanupWindowListeners(), this.abortController = new AbortController();
    const e = this.abortController.signal;
    this.containerRect = this.container.getBoundingClientRect(), this.callbacks.onDragStart();
    const t = (n) => {
      if (!this.containerRect) return;
      const s = E(n, this.containerRect, this.orientation);
      this.schedulePositionUpdate(s);
    }, i = () => {
      this.flushPositionUpdate(), this.callbacks.onDragEnd(), this.containerRect = null, this.cleanupWindowListeners();
    };
    window.addEventListener("mousemove", t, { signal: e }), window.addEventListener("mouseup", i, { signal: e });
  }
  startTouchDrag() {
    this.cleanupWindowListeners(), this.abortController = new AbortController();
    const e = this.abortController.signal;
    this.containerRect = this.container.getBoundingClientRect(), this.callbacks.onDragStart();
    const t = (n) => {
      if (!this.containerRect || n.touches.length !== 1) return;
      n.preventDefault();
      const s = E(n, this.containerRect, this.orientation);
      this.schedulePositionUpdate(s);
    }, i = () => {
      this.flushPositionUpdate(), this.callbacks.onDragEnd(), this.containerRect = null, this.cleanupWindowListeners();
    };
    window.addEventListener("touchmove", t, { passive: !1, signal: e }), window.addEventListener("touchend", i, { signal: e }), window.addEventListener("touchcancel", i, { signal: e });
  }
  schedulePositionUpdate(e) {
    this.pendingPosition = e, this.rafId === null && (this.rafId = requestAnimationFrame(() => {
      this.rafId = null, this.pendingPosition !== null && (this.callbacks.onPositionChange(this.pendingPosition), this.pendingPosition = null);
    }));
  }
  flushPositionUpdate() {
    this.rafId !== null && (cancelAnimationFrame(this.rafId), this.rafId = null), this.pendingPosition !== null && (this.callbacks.onPositionChange(this.pendingPosition), this.pendingPosition = null);
  }
  cleanupWindowListeners() {
    this.abortController && (this.abortController.abort(), this.abortController = null);
  }
  bindHover() {
    this.events.on(this.container, "mousemove", (e) => {
      if (A(e, this.container)) return;
      const t = this.container.getBoundingClientRect(), i = E(e, t, this.orientation);
      this.schedulePositionUpdate(i);
    });
  }
  bindClick() {
    this.events.on(this.container, "click", (e) => {
      if (this.handle.contains(e.target) || A(e, this.container)) return;
      const t = this.container.getBoundingClientRect(), i = E(e, t, this.orientation);
      this.callbacks.onPositionChange(i);
    });
  }
  updateMode(e) {
    this.events.destroy(), this.cleanupWindowListeners(), this.flushPositionUpdate(), this.mode = e, this.bind();
  }
  updateOrientation(e) {
    this.orientation = e;
  }
  destroy() {
    this.cleanupWindowListeners(), this.rafId !== null && (cancelAnimationFrame(this.rafId), this.rafId = null), this.pendingPosition = null, this.events.destroy(), this.containerRect = null;
  }
}
const ue = 300, be = 1e-6;
class ot {
  /**
   * @param onTransformFrame Called on every animation frame while a zoom
   *   transition runs (and once when it ends), so dependants like the clip
   *   edge can follow the rendered transform via getRenderedTransform().
   * @param content The photo box inside the viewport. It can be taller than the
   *   viewport (a fixed-height host box crops the photo); resizes keep the photo
   *   point in view by its size once setContentTracking(true) is called (images
   *   loaded). Until then, and without it, the viewport is used.
   */
  constructor(e, t, i, n, s, r, a) {
    this.viewport = e, this.container = t, this.config = i, this.onZoomChange = n, this.content = a, this.zoomLevel = 1, this.panX = 0, this.panY = 0, this.box = { width: 0, height: 0, x: 0, y: 0, containerWidth: 0, containerHeight: 0 }, this.contentSize = null, this.contentTracked = !1, this.transitioning = !1, this.transitionEndCleanup = null, this.resizeObserver = null, this.frameId = null, this.onTransformChange = s, this.onTransformFrame = r, this.box = this.measureBox(), this.contentSize = this.measureContent(), this.observeResize(), this.getResetLevel() > 1 && (this.zoomLevel = this.getResetLevel(), this.centrePan(), this.applyTransform(!1));
  }
  observeResize() {
    typeof ResizeObserver > "u" || (this.resizeObserver = new ResizeObserver(() => this.handleResize(this.measureBox())), this.resizeObserver.observe(this.container), this.resizeObserver.observe(this.viewport), this.content && this.resizeObserver.observe(this.content));
  }
  /** Layout reads — only on resize, never per frame. */
  measureBox() {
    return Y(this.viewport, this.container, this.getRenderedTransform());
  }
  /** Client (viewport-of-the-page) coordinates → viewport-local, untransformed coordinates. */
  toLocal(e, t) {
    const i = this.container.getBoundingClientRect(), n = R(this.container, i);
    return {
      x: (e - i.left) / n.x - (this.container.clientLeft || 0) - this.box.x,
      y: (t - i.top) / n.y - (this.container.clientTop || 0) - this.box.y
    };
  }
  getViewportBox() {
    return this.box;
  }
  /**
   * Map resizes by the photo box only once the images have loaded. While loading it
   * has a placeholder height (min-height) or only the before image's, so mapping the
   * view by it would move the view when the photo arrives.
   */
  setContentTracking(e) {
    e !== this.contentTracked && (e ? (this.handleResize(this.measureBox()), this.contentTracked = !0, this.contentSize = this.measureContent()) : (this.contentTracked = !1, this.contentSize = null));
  }
  /**
   * Untransformed size of the photo box, or null when it is not tracked (no content
   * element, images not loaded) or has no layout.
   */
  measureContent() {
    if (!this.content || !this.contentTracked) return null;
    const e = Ie(this.content, this.container, this.getRenderedTransform().zoom);
    return e.width > 0 && e.height > 0 ? e : null;
  }
  /**
   * Pan is stored in px, so on resize (e.g. entering/exiting fullscreen) it is
   * recomputed to keep the same photo point at the centre of the visible area,
   * then re-clamped and re-applied. Without this the old offset can push the
   * image out of the smaller container, or off-center in the larger one.
   */
  handleResize(e) {
    var l;
    if (I(e)) return;
    const t = !I(this.box) && this.isAtReset(), i = this.box, n = this.contentSize, s = this.measureContent();
    this.box = e, this.contentSize = s;
    const r = n && s ? { from: n, to: s } : null, a = !r || Re(r.from, r.to);
    if (!(Me(e, i) && a)) {
      if (e.width === i.width && e.height === i.height && a || this.zoomLevel <= 1 && !this.isPanned()) {
        (l = this.onTransformChange) == null || l.call(this, "resize");
        return;
      }
      if (I(i) || t)
        this.centrePan();
      else {
        const { from: c, to: f } = r ?? { from: i, to: e }, h = this.zoomLevel, d = (i.width / 2 - this.panX) / (h * c.width), b = (i.height / 2 - this.panY) / (h * c.height);
        this.panX = e.width / 2 - d * h * f.width, this.panY = e.height / 2 - b * h * f.height;
      }
      this.clampPan(), this.applyTransform(!1, "resize");
    }
  }
  getZoom() {
    return this.zoomLevel;
  }
  /**
   * The transform the browser is rendering right now: mid-transition this
   * differs from getZoom()/getPan(), which are the targets. The viewport
   * transform `translate(x, y) scale(z)` computes to matrix(z, 0, 0, z, x, y).
   */
  getRenderedTransform() {
    const e = { zoom: this.zoomLevel, panX: this.panX, panY: this.panY };
    if (!this.transitioning || typeof getComputedStyle > "u") return e;
    const t = getComputedStyle(this.viewport).transform.match(/^matrix\(([^)]+)\)$/);
    if (!t) return e;
    const [i, , , , n, s] = t[1].split(",").map(Number);
    return [i, n, s].every(Number.isFinite) && i > 0 ? { zoom: i, panX: n, panY: s } : e;
  }
  setZoom(e, t, i) {
    var l;
    if (!Number.isFinite(e)) return;
    const { zoomMin: n, zoomMax: s } = this.config;
    let r = Math.max(n, Math.min(s, e));
    if (Math.abs(r - n) < be ? r = n : Math.abs(r - s) < be && (r = s), r === this.zoomLevel) return;
    const a = this.zoomLevel;
    this.zoomLevel = r, t !== void 0 && i !== void 0 && (this.panX = t - (t - this.panX) * (r / a), this.panY = i - (i - this.panY) * (r / a)), this.clampPan(), this.applyTransform(!0), (l = this.onZoomChange) == null || l.call(this, this.zoomLevel);
  }
  zoomIn() {
    this.setZoom(this.zoomLevel * 1.5, this.box.width / 2, this.box.height / 2);
  }
  zoomOut() {
    this.setZoom(this.zoomLevel / 1.5, this.box.width / 2, this.box.height / 2);
  }
  /** Zoom level that resetZoom() returns to. */
  getResetLevel() {
    return Math.max(1, this.config.zoomMin);
  }
  isPanned() {
    return this.panX !== 0 || this.panY !== 0;
  }
  /** True when at the reset level and in its resting pan (centred, or none at 1x). */
  isAtReset() {
    if (this.zoomLevel !== this.getResetLevel()) return !1;
    const e = this.centredPanFor(this.zoomLevel);
    return Math.abs(this.panX - e.x) < 0.5 && Math.abs(this.panY - e.y) < 0.5;
  }
  resetZoom() {
    var t;
    if (this.isAtReset()) return;
    const e = this.zoomLevel !== this.getResetLevel();
    this.zoomLevel = this.getResetLevel(), this.centrePan(), this.applyTransform(!0), e && ((t = this.onZoomChange) == null || t.call(this, this.zoomLevel));
  }
  /** Pan that keeps the photo centred at `level` (0 at 1x). */
  centredPanFor(e) {
    return { x: this.box.width * (1 - e) / 2, y: this.box.height * (1 - e) / 2 };
  }
  centrePan() {
    const e = this.centredPanFor(this.zoomLevel);
    this.panX = e.x, this.panY = e.y, this.clampPan();
  }
  getPan() {
    return { x: this.panX, y: this.panY };
  }
  setPan(e, t) {
    this.panX = e, this.panY = t, this.clampPan(), this.applyTransform(!1);
  }
  pan(e, t) {
    this.zoomLevel <= 1 || (this.panX += e, this.panY += t, this.clampPan(), this.applyTransform(!1));
  }
  handleWheel(e) {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const { x: t, y: i } = this.toLocal(e.clientX, e.clientY), n = e.deltaY > 0 ? 0.9 : 1.1;
    this.setZoom(this.zoomLevel * n, t, i);
  }
  toggleZoom(e, t) {
    const i = this.getResetLevel();
    this.zoomLevel > i ? this.resetZoom() : this.setZoom(Math.max(2, i * 1.5), e, t);
  }
  updateConfig(e) {
    var r;
    this.config = e;
    const { zoomLevel: t, panX: i, panY: n } = this, s = Math.max(e.zoomMin, Math.min(e.zoomMax, this.zoomLevel));
    if (s !== this.zoomLevel) {
      const a = s > this.zoomLevel && s === this.getResetLevel();
      this.zoomLevel = s, a && this.centrePan(), (r = this.onZoomChange) == null || r.call(this, this.zoomLevel);
    }
    this.clampPan(), !(this.zoomLevel === t && this.panX === i && this.panY === n) && this.applyTransform(!1);
  }
  clampPan() {
    if (this.zoomLevel <= 1) {
      this.panX = 0, this.panY = 0;
      return;
    }
    const e = this.box.width * (this.zoomLevel - 1), t = this.box.height * (this.zoomLevel - 1);
    this.panX = Math.max(-e, Math.min(0, this.panX)), this.panY = Math.max(-t, Math.min(0, this.panY));
  }
  applyTransform(e, t = "transform") {
    var i;
    if (this.transitionEndCleanup && (this.transitionEndCleanup(), this.transitionEndCleanup = null), e) {
      this.viewport.style.transition = `transform ${ue}ms ease`, this.transitioning = !0;
      const n = (s) => {
        s.target === this.viewport && (this.viewport.style.transition = "", this.transitioning = !1, this.transitionEndCleanup = null, this.viewport.removeEventListener("transitionend", n), this.stopFrames());
      };
      this.viewport.addEventListener("transitionend", n), this.transitionEndCleanup = () => {
        this.viewport.removeEventListener("transitionend", n), this.viewport.style.transition = "", this.transitioning = !1, this.stopFrames(!1);
      }, this.startFrames();
    } else this.transitioning || (this.viewport.style.transition = "");
    this.viewport.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoomLevel})`, (i = this.onTransformChange) == null || i.call(this, t);
  }
  /** Follow the running transition frame by frame (see onTransformFrame). */
  startFrames() {
    if (!this.onTransformFrame || typeof requestAnimationFrame > "u") return;
    this.stopFrames(!1);
    const e = performance.now(), t = () => {
      var i;
      if (!this.transitioning || performance.now() - e > ue + 100) {
        this.transitionEndCleanup && (this.transitionEndCleanup(), this.transitionEndCleanup = null), this.transitioning = !1, this.stopFrames();
        return;
      }
      (i = this.onTransformFrame) == null || i.call(this), this.frameId = requestAnimationFrame(t);
    };
    this.frameId = requestAnimationFrame(t);
  }
  /** @param finalSync re-sync once with the target transform */
  stopFrames(e = !0) {
    var t;
    this.frameId !== null && (cancelAnimationFrame(this.frameId), this.frameId = null), e && ((t = this.onTransformFrame) == null || t.call(this));
  }
  destroy() {
    var e;
    this.stopFrames(!1), this.transitionEndCleanup && (this.transitionEndCleanup(), this.transitionEndCleanup = null), this.viewport.style.transform = "", this.viewport.style.transition = "", (e = this.resizeObserver) == null || e.disconnect(), this.resizeObserver = null;
  }
}
const nt = 3;
class pe {
  constructor(e, t, i, n) {
    this.container = e, this.handle = t, this.zoomPan = i, this.scrollHintCallback = n, this.events = new w(), this.isPanning = !1, this.lastPanX = 0, this.lastPanY = 0, this.initialPinchDistance = 0, this.initialPinchZoom = 1, this.abortController = null, this.bind();
  }
  bind() {
    this.events.onNonPassive(this.container, "wheel", (e) => {
      var t;
      e.ctrlKey || e.metaKey ? this.zoomPan.handleWheel(e) : this.zoomPan.getZoom() > this.zoomPan.getResetLevel() || (t = this.scrollHintCallback) == null || t.call(this);
    }), this.events.on(this.container, "dblclick", (e) => {
      if (this.handle.contains(e.target) || A(e, this.container)) return;
      const t = this.zoomPan.toLocal(e.clientX, e.clientY);
      this.zoomPan.toggleZoom(t.x, t.y);
    }), this.events.on(this.container, "mousedown", (e) => {
      this.handle.contains(e.target) || A(e, this.container) || this.zoomPan.getZoom() <= 1 || (e.preventDefault(), this.startPan(e.clientX, e.clientY));
    }), this.events.on(this.container, "touchstart", (e) => {
      this.handle.contains(e.target) || A(e, this.container) || (e.touches.length === 2 ? (e.preventDefault(), this.startPinch(e)) : e.touches.length === 1 && this.zoomPan.getZoom() > 1 && (e.preventDefault(), this.startTouchPan(e)));
    }, { passive: !1 }), typeof window < "u" && "GestureEvent" in window && (this.events.onNonPassive(this.container, "gesturestart", (e) => {
      e.preventDefault(), this.initialPinchZoom = this.zoomPan.getZoom();
    }), this.events.onNonPassive(this.container, "gesturechange", (e) => {
      e.preventDefault();
      const t = e, i = this.zoomPan.toLocal(t.clientX, t.clientY);
      this.zoomPan.setZoom(this.initialPinchZoom * t.scale, i.x, i.y);
    }));
  }
  /** Pointer deltas are screen px; pan is layout px (differs under a scaled ancestor). */
  panBy(e, t) {
    const i = R(this.container);
    this.zoomPan.pan(e / i.x, t / i.y);
  }
  swallowNextClick() {
    const e = (t) => t.stopPropagation();
    this.container.addEventListener("click", e, { capture: !0, once: !0 }), setTimeout(() => this.container.removeEventListener("click", e, { capture: !0 }), 0);
  }
  startPan(e, t) {
    this.cleanupWindowListeners(), this.abortController = new AbortController();
    const i = this.abortController.signal;
    this.isPanning = !1, this.lastPanX = e, this.lastPanY = t;
    const n = e, s = t, r = (l) => {
      const c = l.clientX - this.lastPanX, f = l.clientY - this.lastPanY;
      if (!this.isPanning) {
        const h = l.clientX - n, d = l.clientY - s;
        if (Math.hypot(h, d) < nt) return;
        this.isPanning = !0, this.container.style.cursor = "grabbing";
      }
      this.lastPanX = l.clientX, this.lastPanY = l.clientY, this.panBy(c, f);
    }, a = () => {
      this.isPanning && this.swallowNextClick(), this.isPanning = !1, this.container.style.cursor = "", this.cleanupWindowListeners();
    };
    window.addEventListener("mousemove", r, { signal: i }), window.addEventListener("mouseup", a, { signal: i });
  }
  startTouchPan(e) {
    this.cleanupWindowListeners(), this.abortController = new AbortController();
    const t = this.abortController.signal, i = e.touches[0];
    this.lastPanX = i.clientX, this.lastPanY = i.clientY;
    const n = (r) => {
      if (r.touches.length !== 1) return;
      r.preventDefault();
      const a = r.touches[0], l = a.clientX - this.lastPanX, c = a.clientY - this.lastPanY;
      this.lastPanX = a.clientX, this.lastPanY = a.clientY, this.panBy(l, c);
    }, s = () => {
      this.cleanupWindowListeners();
    };
    window.addEventListener("touchmove", n, { passive: !1, signal: t }), window.addEventListener("touchend", s, { signal: t }), window.addEventListener("touchcancel", s, { signal: t });
  }
  startPinch(e) {
    if (e.touches.length < 2) return;
    this.cleanupWindowListeners(), this.abortController = new AbortController();
    const t = this.abortController.signal, [i, n] = [e.touches[0], e.touches[1]];
    this.initialPinchDistance = Math.hypot(n.clientX - i.clientX, n.clientY - i.clientY), this.initialPinchDistance === 0 && (this.initialPinchDistance = 1), this.initialPinchZoom = this.zoomPan.getZoom();
    const { x: s, y: r } = this.zoomPan.toLocal(
      (i.clientX + n.clientX) / 2,
      (i.clientY + n.clientY) / 2
    ), a = (c) => {
      if (c.touches.length !== 2) return;
      c.preventDefault();
      const [f, h] = [c.touches[0], c.touches[1]], b = Math.hypot(h.clientX - f.clientX, h.clientY - f.clientY) / this.initialPinchDistance;
      this.zoomPan.setZoom(this.initialPinchZoom * b, s, r);
    }, l = () => {
      this.cleanupWindowListeners();
    };
    window.addEventListener("touchmove", a, { passive: !1, signal: t }), window.addEventListener("touchend", l, { signal: t }), window.addEventListener("touchcancel", l, { signal: t });
  }
  cleanupWindowListeners() {
    this.abortController && (this.abortController.abort(), this.abortController = null);
  }
  destroy() {
    this.cleanupWindowListeners(), this.events.destroy();
  }
}
const st = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>', rt = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/></svg>', at = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>', F = 1e-6;
function B(o, e) {
  return () => {
    o.getAttribute("aria-disabled") !== "true" && e();
  };
}
function D(o, e) {
  const t = String(e);
  o.getAttribute("aria-disabled") !== t && o.setAttribute("aria-disabled", t);
}
function lt(o, e) {
  const t = new w(), i = u("div", `ci-before-after-zoom-controls ci-before-after-zoom-controls--${o}`), n = u("button", "ci-before-after-zoom-in", {
    type: "button",
    "aria-label": "Zoom in"
  });
  n.innerHTML = st, t.on(n, "click", B(n, e.onZoomIn));
  const s = u("button", "ci-before-after-zoom-out", {
    type: "button",
    "aria-label": "Zoom out"
  });
  s.innerHTML = rt, t.on(s, "click", B(s, e.onZoomOut));
  const r = u("button", "ci-before-after-zoom-reset", {
    type: "button",
    "aria-label": "Reset zoom"
  });
  return r.innerHTML = at, t.on(r, "click", B(r, e.onReset)), i.append(n, s, r), { element: i, events: t, updateState: ({ level: l, min: c, max: f, resetLevel: h, isPanned: d }) => {
    D(n, l >= f - F), D(s, l <= c + F), D(r, Math.abs(l - h) < F && !d);
  } };
}
class ge {
  /** @param text Hint text; `{modifier}` is replaced with the Command key symbol on Mac and "Ctrl" elsewhere. */
  constructor(e, t) {
    this.timeout = null, this.el = u("div", "ci-before-after-scroll-hint", {
      "aria-hidden": "true"
    });
    const i = typeof navigator < "u" && /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);
    this.el.textContent = t.split("{modifier}").join(i ? "⌘" : "Ctrl"), e.appendChild(this.el);
  }
  show() {
    this.timeout && clearTimeout(this.timeout), this.el.classList.add("ci-before-after-scroll-hint--visible"), this.timeout = setTimeout(() => {
      this.el.classList.remove("ci-before-after-scroll-hint--visible"), this.timeout = null;
    }, 1500);
  }
  destroy() {
    this.timeout && clearTimeout(this.timeout), this.el.remove();
  }
}
function ve(o, e, t, i) {
  const n = `ci-before-after-label--${t}`, s = u(
    "div",
    `ci-before-after-label ci-before-after-label-before ${n}`,
    { "aria-hidden": "true" }
  );
  s.textContent = o;
  const r = u(
    "div",
    `ci-before-after-label ci-before-after-label-after ${n}`,
    { "aria-hidden": "true" }
  );
  return r.textContent = e, { before: s, after: r };
}
function we(o, e, t, i) {
  if (!o || !e) return;
  const n = 15;
  t < n ? o.classList.add("ci-before-after-label--hidden") : o.classList.remove("ci-before-after-label--hidden"), t > 100 - n ? e.classList.add("ci-before-after-label--hidden") : e.classList.remove("ci-before-after-label--hidden");
}
const ze = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" x2="14" y1="3" y2="10"/><line x1="3" x2="10" y1="21" y2="14"/></svg>', ct = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" x2="21" y1="10" y2="3"/><line x1="3" x2="10" y1="21" y2="14"/></svg>';
class ht {
  constructor(e, t) {
    this.container = e, this.onFullscreenChange = t, this.button = null, this.events = new w(), this.isActive = !1, O() && (this.createButton(), this.bindEvents());
  }
  createButton() {
    this.button = u("button", "ci-before-after-fullscreen-btn", {
      type: "button",
      "aria-label": "Enter fullscreen",
      "aria-pressed": "false"
    }), this.button.innerHTML = ze, this.events.on(this.button, "click", () => {
      this.toggle().catch(() => {
      });
    }), this.container.appendChild(this.button);
  }
  bindEvents() {
    this.events.on(document, "fullscreenchange", () => this.handleChange()), this.events.on(document, "webkitfullscreenchange", () => this.handleChange());
  }
  handleChange() {
    var i;
    const e = Z(), t = this.isActive;
    this.isActive = e === this.container, t !== this.isActive && (this.container.classList.toggle("ci-before-after-container--fullscreen", this.isActive), this.button && (this.button.innerHTML = this.isActive ? ct : ze, this.button.setAttribute("aria-label", this.isActive ? "Exit fullscreen" : "Enter fullscreen"), this.button.setAttribute("aria-pressed", String(this.isActive))), (i = this.onFullscreenChange) == null || i.call(this, this.isActive));
  }
  async enter() {
    O() && await De(this.container);
  }
  async exit() {
    O() && Z() === this.container && await he();
  }
  async toggle() {
    this.isActive ? await this.exit() : await this.enter();
  }
  getIsFullscreen() {
    return this.isActive;
  }
  destroy() {
    var t, i;
    const e = this.isActive;
    this.events.destroy(), e && (this.isActive = !1, (t = this.onFullscreenChange) == null || t.call(this, !1), he().catch(() => {
    })), this.container.classList.remove("ci-before-after-container--fullscreen"), (i = this.button) == null || i.remove();
  }
}
class ft {
  constructor(e, t, i, n, s, r, a) {
    this.container = e, this.duration = t, this.delay = i, this.easing = n, this.animateOnce = s, this.onAnimate = r, this.onReplay = a, this.observer = null, this.hasPlayed = !1, this.isAnimating = !1, this.delayTimer = null, this.durationTimer = null, this.observe();
  }
  observe() {
    typeof IntersectionObserver > "u" || (this.observer = new IntersectionObserver(
      (e) => {
        for (const t of e)
          if (t.isIntersecting) {
            if (this.animateOnce && this.hasPlayed || this.isAnimating) continue;
            this.play();
          }
      },
      { threshold: 0.3 }
    ), this.observer.observe(this.container));
  }
  play() {
    var e, t, i;
    if (this.hasPlayed && ((e = this.onReplay) == null || e.call(this)), this.hasPlayed = !0, this.isAnimating = !0, typeof window < "u" && ((t = window.matchMedia) != null && t.call(window, "(prefers-reduced-motion: reduce)").matches)) {
      this.onAnimate(!0), this.isAnimating = !1, this.animateOnce && ((i = this.observer) == null || i.disconnect());
      return;
    }
    this.container.classList.add("ci-before-after-animate-entrance"), this.container.style.setProperty("--ci-before-after-animate-duration", `${this.duration}ms`), this.container.style.setProperty("--ci-before-after-animate-easing", this.easing), this.delayTimer = setTimeout(() => {
      this.delayTimer = null, this.onAnimate(!1), this.durationTimer = setTimeout(() => {
        var n;
        this.durationTimer = null, this.container.classList.remove("ci-before-after-animate-entrance"), this.isAnimating = !1, this.animateOnce && ((n = this.observer) == null || n.disconnect());
      }, this.duration);
    }, this.delay);
  }
  getHasPlayed() {
    return this.hasPlayed;
  }
  destroy() {
    var e;
    this.delayTimer && clearTimeout(this.delayTimer), this.durationTimer && clearTimeout(this.durationTimer), this.delayTimer = null, this.durationTimer = null, this.isAnimating = !1, this.container.classList.remove("ci-before-after-animate-entrance"), this.container.style.removeProperty("--ci-before-after-animate-duration"), this.container.style.removeProperty("--ci-before-after-animate-easing"), (e = this.observer) == null || e.disconnect(), this.observer = null;
  }
}
class ye {
  constructor(e, t, i, n, s, r) {
    this.handle = e, this.orientation = t, this.step = i, this.largeStep = n, this.zoomEnabled = s, this.callbacks = r, this.events = new w(), this.bind();
  }
  bind() {
    this.events.on(this.handle, "keydown", (e) => {
      this.handleKeyDown(e);
    });
  }
  handleKeyDown(e) {
    var s, r, a, l, c, f;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const t = this.callbacks.getPosition(), i = e.shiftKey ? this.largeStep : this.step;
    let n = null;
    if (this.orientation === "horizontal")
      switch (e.key) {
        case "ArrowLeft":
          n = t - i;
          break;
        case "ArrowRight":
          n = t + i;
          break;
      }
    else
      switch (e.key) {
        case "ArrowUp":
          n = t - i;
          break;
        case "ArrowDown":
          n = t + i;
          break;
      }
    switch (e.key) {
      case "Home":
        n = 0;
        break;
      case "End":
        n = 100;
        break;
    }
    if (n !== null) {
      e.preventDefault(), n = Math.max(0, Math.min(100, n)), this.callbacks.onPositionChange(n);
      return;
    }
    if (this.zoomEnabled)
      switch (e.key) {
        case "+":
        case "=":
          e.preventDefault(), (r = (s = this.callbacks).onZoomIn) == null || r.call(s);
          break;
        case "-":
          e.preventDefault(), (l = (a = this.callbacks).onZoomOut) == null || l.call(a);
          break;
        case "0":
          e.preventDefault(), (f = (c = this.callbacks).onZoomReset) == null || f.call(c);
          break;
      }
  }
  updateConfig(e, t, i, n) {
    this.orientation = e, this.step = t, this.largeStep = i, this.zoomEnabled = n;
  }
  destroy() {
    this.events.destroy();
  }
}
function dt(o, e) {
  o.setAttribute("aria-valuenow", String(Math.round(e)));
}
function mt(o) {
  o.setAttribute("role", "group"), o.setAttribute("aria-label", "Before and after image comparison");
}
const xe = {
  left: 0,
  top: 0,
  center: 0.5,
  right: 1,
  bottom: 1
};
function Oe(o) {
  const { boxMain: e, boxCross: t, naturalMain: i, naturalCross: n } = o;
  let s;
  switch (o.objectFit) {
    case "contain":
      s = i * Math.min(e / i, t / n);
      break;
    case "cover":
      s = i * Math.max(e / i, t / n);
      break;
    case "none":
      s = i;
      break;
    case "scale-down":
      s = i * Math.min(1, e / i, t / n);
      break;
    default:
      return { start: 0, size: e };
  }
  const r = e - s, a = ut(o.objectPosition.trim(), r);
  return { start: Number.isFinite(a) ? a : r / 2, size: s };
}
function ut(o, e) {
  if (Object.prototype.hasOwnProperty.call(xe, o)) return e * xe[o];
  const t = o.match(/^calc\((.*)\)$/i), i = (t ? t[1] : o).replace(/\s+/g, "").replace(/\+-|-\+/g, "-").replace(/--/g, "+"), n = i.match(/[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(?:%|px)/gi);
  return !n || n.join("") !== i ? NaN : n.reduce((s, r) => s + (r.endsWith("%") ? e * (parseFloat(r) / 100) : parseFloat(r)), 0);
}
function bt(o) {
  const e = [];
  let t = 0, i = "";
  for (const s of (o || "").trim())
    s === "(" && t++, s === ")" && t--, /\s/.test(s) && t === 0 ? (i && e.push(i), i = "") : i += s;
  i && e.push(i);
  const n = e[0] ?? "50%";
  return [n, e[1] ?? n];
}
function pt(o) {
  return o.containerSize > 0 && o.boxMain > 0 && o.boxCross > 0 && o.naturalMain > 0 && o.naturalCross > 0 && o.zoom > 0;
}
function gt(o, e) {
  const { start: t, size: i } = Oe(e);
  return ((o / 100 * e.containerSize - e.viewportOffset - e.pan) / e.zoom - e.imageOffset - t) / i;
}
function vt(o, e) {
  const { start: t, size: i } = Oe(e), n = e.imageOffset + t + o * i;
  return (e.viewportOffset + e.pan + e.zoom * n) / e.containerSize * 100;
}
class wt {
  constructor(e, t) {
    this.events = new w(), this.imageEvents = new w(), this.sliderGestures = null, this.zoomPan = null, this.zoomGestures = null, this.scrollHint = null, this.fullscreenManager = null, this.entranceAnimation = null, this.keyboardHandler = null, this.resizeObserver = null, this.zoomControlsEl = null, this.zoomControlsEvents = null, this.zoomControlsUpdateState = null, this.lazyLoadObserver = null, this.resizeDebounceTimer = null, this.animTransitionTimer = null, this.suppressCallbacks = !1, this.imageAnchor = null, this.restoringAnchor = !1, this.anchorRestoreFrame = null, this.anchorLayout = null, this.anchorSettleUntil = 0, this.anchorPinned = !1, this.anchorResizeObserver = null, this.viewportBoxObserver = null, this.staticViewportBox = null, this.clipSize = null;
    const i = Be(e);
    this.userConfig = { ...t }, this.config = re(t), this.state = {
      position: this.config.initialPosition,
      isDragging: !1,
      zoomLevel: 1,
      panX: 0,
      panY: 0,
      isReady: !1,
      isFullscreen: !1
    }, this.buildDOM(i), this.initModules(), this.loadImages();
  }
  // --- Public API ---
  getElements() {
    return {
      container: this.elements.container,
      viewport: this.elements.viewport,
      beforeImage: this.elements.beforeImage,
      afterImage: this.elements.afterImage,
      handle: this.elements.handle
    };
  }
  setPosition(e) {
    const t = fe(e);
    this.updatePosition(t);
  }
  getPosition() {
    return this.state.position;
  }
  setZoom(e) {
    var t;
    (t = this.zoomPan) == null || t.setZoom(e);
  }
  getZoom() {
    var e;
    return ((e = this.zoomPan) == null ? void 0 : e.getZoom()) ?? 1;
  }
  resetZoom() {
    var e;
    (e = this.zoomPan) == null || e.resetZoom();
  }
  enterFullscreen() {
    var e;
    (e = this.fullscreenManager) == null || e.enter().catch(() => {
    });
  }
  exitFullscreen() {
    var e;
    (e = this.fullscreenManager) == null || e.exit().catch(() => {
    });
  }
  isFullscreen() {
    var e;
    return ((e = this.fullscreenManager) == null ? void 0 : e.getIsFullscreen()) ?? !1;
  }
  update(e) {
    var a, l, c, f, h, d, b, p, g;
    this.userConfig = { ...this.userConfig, ...e };
    const t = this.config;
    this.config = re(this.userConfig), this.anchorLayout = null;
    const i = this.config.beforeSrc !== t.beforeSrc, n = this.config.afterSrc !== t.afterSrc, s = !zt(this.config.cloudimage, t.cloudimage);
    (i || n || s) && (this.lazyLoadObserver && (this.lazyLoadObserver.disconnect(), this.lazyLoadObserver = null), this.state.isReady = !1, this.elements.container.classList.add("ci-before-after-loading"), (a = this.zoomPan) == null || a.setContentTracking(!1), (i || s) && (this.elements.beforeImage.src = this.resolveImageSrc(this.config.beforeSrc)), (n || s) && (this.elements.afterImage.src = this.resolveImageSrc(this.config.afterSrc)), this.registerImageLoadHandlers(i || s, n || s), this.config.cloudimage && !t.cloudimage ? this.initResizeObserver() : !this.config.cloudimage && t.cloudimage && ((l = this.resizeObserver) == null || l.disconnect(), this.resizeObserver = null)), this.config.beforeAlt !== t.beforeAlt && this.elements.beforeImage.setAttribute("alt", this.config.beforeAlt), this.config.afterAlt !== t.afterAlt && this.elements.afterImage.setAttribute("alt", this.config.afterAlt), this.config.aspectRatio !== t.aspectRatio && this.applyAspectRatio(), this.elements.container.classList.toggle("ci-before-after-theme-dark", this.config.theme === "dark"), this.elements.container.classList.toggle("ci-before-after-container--horizontal", this.config.orientation === "horizontal"), this.elements.container.classList.toggle("ci-before-after-container--vertical", this.config.orientation === "vertical"), this.elements.container.classList.toggle("ci-before-after-container--hover-mode", this.config.mode === "hover"), this.elements.container.classList.toggle("ci-before-after-container--click-mode", this.config.mode === "click"), this.elements.viewport.classList.toggle("ci-before-after-viewport--zoomable", this.config.zoom), (this.config.handleStyle !== t.handleStyle || this.config.orientation !== t.orientation) && this.rebuildHandle(), this.config.mode !== t.mode && ((c = this.sliderGestures) == null || c.updateMode(this.config.mode)), this.config.orientation !== t.orientation && ((f = this.sliderGestures) == null || f.updateOrientation(this.config.orientation)), (this.config.labelsEnabled !== t.labelsEnabled || this.config.labelBefore !== t.labelBefore || this.config.labelAfter !== t.labelAfter || this.config.labelPosition !== t.labelPosition || this.config.orientation !== t.orientation) && this.rebuildLabels(), this.config.zoom !== t.zoom ? this.rebuildZoom() : this.zoomPan && (this.zoomPan.updateConfig(this.config), (this.config.scrollHint !== t.scrollHint || this.config.scrollHintText !== t.scrollHintText) && ((h = this.scrollHint) == null || h.destroy(), this.scrollHint = null, this.config.scrollHint && (this.scrollHint = new ge(this.elements.container, this.config.scrollHintText))), (this.config.zoomControls !== t.zoomControls || this.config.zoomControlsPosition !== t.zoomControlsPosition) && ((d = this.zoomControlsEvents) == null || d.destroy(), this.zoomControlsEvents = null, this.zoomControlsUpdateState = null, (b = this.zoomControlsEl) == null || b.remove(), this.zoomControlsEl = null, this.elements.container.classList.remove("ci-before-after-container--zoom-top-right"), this.elements.container.classList.remove("ci-before-after-container--zoom-top"), this.elements.container.classList.remove("ci-before-after-container--zoom-left"), this.config.zoomControls && this.mountZoomControls()), this.syncZoomControlsState()), this.config.initialPosition !== t.initialPosition && this.updatePosition(this.config.initialPosition), this.config.fullscreenButton !== t.fullscreenButton && this.rebuildFullscreen(), this.config.animateEnabled !== t.animateEnabled && ((p = this.entranceAnimation) == null || p.destroy(), this.entranceAnimation = null, this.config.animateEnabled && this.initEntranceAnimation()), (g = this.keyboardHandler) == null || g.updateConfig(
      this.config.orientation,
      this.config.keyboardStep,
      this.config.keyboardLargeStep,
      this.config.zoom
    ), this.config.orientation !== t.orientation && (this.anchorPinned = !1);
    const r = this.suppressCallbacks;
    this.suppressCallbacks = !0, this.updatePosition(this.state.position, !1), this.suppressCallbacks = r;
  }
  destroy() {
    var e, t, i, n, s, r, a, l, c, f, h, d, b;
    (e = this.sliderGestures) == null || e.destroy(), (t = this.zoomGestures) == null || t.destroy(), (i = this.zoomPan) == null || i.destroy(), this.zoomPan = null, (n = this.scrollHint) == null || n.destroy(), (s = this.fullscreenManager) == null || s.destroy(), (r = this.entranceAnimation) == null || r.destroy(), (a = this.keyboardHandler) == null || a.destroy(), this.events.destroy(), this.imageEvents.destroy(), (l = this.resizeObserver) == null || l.disconnect(), (c = this.lazyLoadObserver) == null || c.disconnect(), this.lazyLoadObserver = null, (f = this.zoomControlsEvents) == null || f.destroy(), this.zoomControlsEvents = null, this.zoomControlsUpdateState = null, (h = this.zoomControlsEl) == null || h.remove(), this.resizeDebounceTimer && clearTimeout(this.resizeDebounceTimer), this.animTransitionTimer && clearTimeout(this.animTransitionTimer), this.anchorRestoreFrame !== null && cancelAnimationFrame(this.anchorRestoreFrame), (d = this.anchorResizeObserver) == null || d.disconnect(), (b = this.viewportBoxObserver) == null || b.disconnect(), this.viewportBoxObserver = null, this.elements.container.innerHTML = "", this.elements.container.removeAttribute("role"), this.elements.container.removeAttribute("aria-label"), this.elements.container.className = this.elements.container.className.split(" ").filter((p) => !p.startsWith("ci-before-after")).join(" ");
  }
  // --- Private Methods ---
  buildDOM(e) {
    e.innerHTML = "";
    const t = `ci-before-after-container--${this.config.orientation}`;
    e.classList.add("ci-before-after-container", t), this.config.mode === "hover" && e.classList.add("ci-before-after-container--hover-mode"), this.config.mode === "click" && e.classList.add("ci-before-after-container--click-mode"), this.config.theme === "dark" && e.classList.add("ci-before-after-theme-dark"), e.classList.add("ci-before-after-loading"), mt(e);
    const i = u("div", "ci-before-after-frame"), n = u("div", "ci-before-after-viewport");
    this.config.zoom && n.classList.add("ci-before-after-viewport--zoomable");
    const s = u("div", "ci-before-after-wrapper");
    this.config.aspectRatio && (s.style.aspectRatio = this.config.aspectRatio);
    const r = u("img", "ci-before-after-image ci-before-after-before", {
      alt: this.config.beforeAlt,
      draggable: "false",
      role: "img"
    }), a = u("div", "ci-before-after-clip");
    H(a, this.state.position, this.config.orientation);
    const l = u("img", "ci-before-after-image ci-before-after-after", {
      alt: this.config.afterAlt,
      draggable: "false",
      role: "img"
    });
    a.appendChild(l), s.append(r, a), n.appendChild(s), i.appendChild(n), e.appendChild(i);
    const c = de(this.config.handleStyle, this.config.orientation, this.state.position);
    e.appendChild(c);
    const f = c.querySelector(".ci-before-after-handle-grip");
    let h = null, d = null;
    if (this.config.labelsEnabled) {
      const b = ve(
        this.config.labelBefore,
        this.config.labelAfter,
        this.config.labelPosition,
        this.config.orientation
      );
      h = b.before, d = b.after, e.append(h, d);
    }
    this.elements = {
      container: e,
      viewport: n,
      wrapper: s,
      beforeImage: r,
      afterImage: l,
      clip: a,
      handle: c,
      handleGrip: f,
      labelBefore: h,
      labelAfter: d
    };
  }
  initModules() {
    this.sliderGestures = new me(
      this.elements.container,
      this.elements.handle,
      this.config.mode,
      this.config.orientation,
      {
        onPositionChange: (e) => this.updatePosition(e),
        onDragStart: () => this.onDragStart(),
        onDragEnd: () => this.onDragEnd()
      }
    ), this.keyboardHandler = new ye(
      this.elements.handle,
      this.config.orientation,
      this.config.keyboardStep,
      this.config.keyboardLargeStep,
      this.config.zoom,
      {
        onPositionChange: (e) => this.updatePosition(e),
        getPosition: () => this.state.position,
        onZoomIn: () => {
          var e;
          return (e = this.zoomPan) == null ? void 0 : e.zoomIn();
        },
        onZoomOut: () => {
          var e;
          return (e = this.zoomPan) == null ? void 0 : e.zoomOut();
        },
        onZoomReset: () => {
          var e;
          return (e = this.zoomPan) == null ? void 0 : e.resetZoom();
        }
      }
    ), this.config.zoom && this.initZoom(), this.config.fullscreenButton && (this.elements.container.classList.add("ci-before-after-container--has-fullscreen"), this.fullscreenManager = this.createFullscreenManager()), this.config.animateEnabled && this.initEntranceAnimation(), this.config.cloudimage && this.initResizeObserver(), this.observeViewportBox();
  }
  initZoom() {
    this.zoomPan = new ot(
      this.elements.viewport,
      this.elements.container,
      this.config,
      (e) => {
        this.state.zoomLevel = e, this.syncClip(), this.syncZoomControlsState(), S(this.config.onZoom, e);
      },
      (e) => {
        this.syncClip(), this.syncZoomControlsState(), e === "resize" ? this.handleAnchorResize() : this.captureImageAnchor();
      },
      () => this.syncClip(),
      this.elements.clip
      // the photo box: can be taller than a fixed-height container
    ), this.zoomPan.setContentTracking(this.state.isReady), this.state.zoomLevel = this.zoomPan.getZoom(), this.syncClip(), this.config.scrollHint && (this.scrollHint = new ge(this.elements.container, this.config.scrollHintText)), this.zoomGestures = new pe(
      this.elements.container,
      this.elements.handle,
      this.zoomPan,
      () => {
        var e;
        return (e = this.scrollHint) == null ? void 0 : e.show();
      }
    ), this.config.zoomControls && this.mountZoomControls();
  }
  mountZoomControls() {
    const e = lt(
      this.config.zoomControlsPosition,
      {
        onZoomIn: () => {
          var t;
          return (t = this.zoomPan) == null ? void 0 : t.zoomIn();
        },
        onZoomOut: () => {
          var t;
          return (t = this.zoomPan) == null ? void 0 : t.zoomOut();
        },
        onReset: () => {
          var t;
          return (t = this.zoomPan) == null ? void 0 : t.resetZoom();
        }
      }
    );
    this.zoomControlsEl = e.element, this.zoomControlsEvents = e.events, this.zoomControlsUpdateState = e.updateState, this.elements.container.appendChild(this.zoomControlsEl), this.applyZoomPositionClasses(), this.syncZoomControlsState();
  }
  syncZoomControlsState() {
    !this.zoomControlsUpdateState || !this.zoomPan || this.zoomControlsUpdateState({
      level: this.zoomPan.getZoom(),
      min: this.config.zoomMin,
      max: this.config.zoomMax,
      resetLevel: this.zoomPan.getResetLevel(),
      // At zoomMin > 1 the resting pan is centred, not 0
      isPanned: !this.zoomPan.isAtReset()
    });
  }
  applyZoomPositionClasses() {
    const e = this.config.zoomControlsPosition;
    this.elements.container.classList.toggle("ci-before-after-container--zoom-top-right", e === "top-right"), this.elements.container.classList.toggle("ci-before-after-container--zoom-top", e.startsWith("top-")), this.elements.container.classList.toggle("ci-before-after-container--zoom-left", e.endsWith("-left"));
  }
  /** Start position of the entrance animation (animate.from, default: left/top edge), no onSlide. */
  moveToAnimateFrom() {
    this.animTransitionTimer && (clearTimeout(this.animTransitionTimer), this.animTransitionTimer = null, this.elements.handle.style.transition = "", this.elements.clip.style.transition = ""), this.suppressCallbacks = !0, this.updatePosition(this.config.animateFrom), this.suppressCallbacks = !1;
  }
  initEntranceAnimation() {
    this.moveToAnimateFrom(), this.entranceAnimation = new ft(
      this.elements.container,
      this.config.animateDuration,
      this.config.animateDelay,
      this.config.animateEasing,
      this.config.animateOnce,
      (e) => {
        e || (this.elements.handle.style.transition = `left ${this.config.animateDuration}ms ${this.config.animateEasing}, top ${this.config.animateDuration}ms ${this.config.animateEasing}`, this.elements.clip.style.transition = `clip-path ${this.config.animateDuration}ms ${this.config.animateEasing}`), this.suppressCallbacks = !0, this.updatePosition(this.config.initialPosition), this.suppressCallbacks = !1, e || (this.animTransitionTimer = setTimeout(() => {
          this.animTransitionTimer = null, this.elements.handle.style.transition = "", this.elements.clip.style.transition = "";
        }, this.config.animateDuration));
      },
      () => this.moveToAnimateFrom()
    );
  }
  loadImages() {
    const e = this.resolveImageSrc(this.config.beforeSrc), t = this.resolveImageSrc(this.config.afterSrc);
    this.config.lazyLoad && typeof IntersectionObserver < "u" ? (this.lazyLoadObserver = new IntersectionObserver(
      (i) => {
        var n;
        for (const s of i)
          s.isIntersecting && (this.elements.beforeImage.src = e, this.elements.afterImage.src = t, (n = this.lazyLoadObserver) == null || n.disconnect(), this.lazyLoadObserver = null);
      },
      { threshold: 0 }
    ), this.lazyLoadObserver.observe(this.elements.container)) : (this.elements.beforeImage.src = e, this.elements.afterImage.src = t), this.registerImageLoadHandlers(!0, !0);
  }
  /**
   * Register load/error handlers for images. Cleans up previous handlers first.
   * When only one image changed, the unchanged image is treated as already loaded.
   */
  registerImageLoadHandlers(e, t) {
    this.imageEvents.destroy();
    let i = !e, n = !t;
    const s = () => {
      i && n && this.onImagesReady();
    }, r = () => {
      i || (i = !0, s());
    }, a = () => {
      n || (n = !0, s());
    }, l = () => {
      console.warn(`CIBeforeAfter: Failed to load image "${this.elements.beforeImage.src}"`), i || (i = !0, s());
    }, c = () => {
      console.warn(`CIBeforeAfter: Failed to load image "${this.elements.afterImage.src}"`), n || (n = !0, s());
    };
    this.imageEvents.on(this.elements.beforeImage, "load", r), this.imageEvents.on(this.elements.afterImage, "load", a), this.imageEvents.on(this.elements.beforeImage, "error", l), this.imageEvents.on(this.elements.afterImage, "error", c), this.elements.beforeImage.complete && this.elements.beforeImage.src && r(), this.elements.afterImage.complete && this.elements.afterImage.src && a();
  }
  onImagesReady() {
    var n;
    if (this.state.isReady) return;
    this.state.isReady = !0, this.applyAspectRatio();
    const { naturalWidth: e, naturalHeight: t } = this.elements.beforeImage, i = this.elements.viewport.parentElement;
    e && t ? (i.style.setProperty("--ci-before-after-ratio", String(e / t)), i.classList.add("ci-before-after-frame--has-ratio")) : (i.style.removeProperty("--ci-before-after-ratio"), i.classList.remove("ci-before-after-frame--has-ratio")), this.elements.container.classList.remove("ci-before-after-loading"), this.anchorLayout = null, this.clipSize = null, (n = this.zoomPan) == null || n.setContentTracking(!0), this.captureImageAnchor(), S(this.config.onReady);
  }
  /** A configured aspectRatio wins; without one, the before image's own ratio once it has loaded. */
  applyAspectRatio() {
    const { naturalWidth: e, naturalHeight: t } = this.elements.beforeImage, i = this.state.isReady && e && t ? `${e} / ${t}` : "";
    this.elements.wrapper.style.aspectRatio = this.config.aspectRatio || i;
  }
  /**
   * Viewport box when zoom is off (ZoomPanController tracks it otherwise).
   * Fullscreen can letterbox the photo, so the divider (a % of the container)
   * and the clip (a % of the viewport) need it too. Cached; kept fresh by
   * observeViewportBox().
   */
  getStaticViewportBox() {
    return this.staticViewportBox || (this.staticViewportBox = Y(this.elements.viewport, this.elements.container)), this.staticViewportBox;
  }
  observeViewportBox() {
    typeof ResizeObserver > "u" || (this.viewportBoxObserver = new ResizeObserver(() => {
      const e = this.measureClipSize(), t = e.width > 0 && e.height > 0 && !(this.clipSize && Re(e, this.clipSize));
      if (t && (this.clipSize = e), this.zoomPan) {
        this.staticViewportBox = null, t && this.syncClip();
        return;
      }
      const i = Y(this.elements.viewport, this.elements.container), n = !I(i) && !(this.staticViewportBox && Me(i, this.staticViewportBox));
      n && (this.staticViewportBox = i), (n || t) && this.syncClip();
    }), this.viewportBoxObserver.observe(this.elements.container), this.viewportBoxObserver.observe(this.elements.viewport), this.viewportBoxObserver.observe(this.elements.clip));
  }
  measureClipSize() {
    var t;
    const e = ((t = this.zoomPan) == null ? void 0 : t.getRenderedTransform().zoom) ?? 1;
    return Ie(this.elements.clip, this.elements.container, e);
  }
  /** Cached photo box size; null while it has no layout (falls back to the viewport). */
  getClipSize() {
    if (!this.clipSize) {
      const e = this.measureClipSize();
      e.width > 0 && e.height > 0 && (this.clipSize = e);
    }
    return this.clipSize;
  }
  getClipZoomInfo() {
    var l, c;
    const { zoom: e, panX: t, panY: i } = ((l = this.zoomPan) == null ? void 0 : l.getRenderedTransform()) ?? { zoom: 1, panX: 0, panY: 0 }, n = ((c = this.zoomPan) == null ? void 0 : c.getViewportBox()) ?? this.getStaticViewportBox(), s = this.getClipSize(), r = this.config.orientation === "horizontal", a = !s || Math.abs(r ? s.width - n.width : s.height - n.height) < 0.5;
    if (!(e <= 1 && t === 0 && i === 0 && _e(n) && a))
      return {
        clipWidth: s == null ? void 0 : s.width,
        clipHeight: s == null ? void 0 : s.height,
        level: e,
        panX: t,
        panY: i,
        containerWidth: n.containerWidth,
        containerHeight: n.containerHeight,
        viewportWidth: n.width,
        viewportHeight: n.height,
        viewportX: n.x,
        viewportY: n.y
      };
  }
  syncClip() {
    H(this.elements.clip, this.state.position, this.config.orientation, this.getClipZoomInfo());
  }
  /**
   * @param isMove false for re-renders and restores: they neither cancel a pending
   *   fullscreen restore nor replace an anchor kept after a clamped restore.
   */
  updatePosition(e, t = !0) {
    this.state.position = fe(e), H(this.elements.clip, this.state.position, this.config.orientation, this.getClipZoomInfo()), je(this.elements.handle, this.state.position, this.config.orientation), dt(this.elements.handle, this.state.position), we(
      this.elements.labelBefore,
      this.elements.labelAfter,
      this.state.position,
      this.config.orientation
    ), t && this.restoringAnchor && !this.suppressCallbacks && this.cancelAnchorRestore(), this.captureImageAnchor(!t), this.suppressCallbacks || S(this.config.onSlide, this.state.position);
  }
  onDragStart() {
    this.restoringAnchor && this.cancelAnchorRestore(), this.state.isDragging = !0, this.elements.container.classList.add("ci-before-after-container--dragging");
  }
  onDragEnd() {
    this.state.isDragging = !1, this.elements.container.classList.remove("ci-before-after-container--dragging");
  }
  resolveImageSrc(e) {
    if (this.config.cloudimage) {
      const t = this.elements.container.getBoundingClientRect().width || 800;
      return Ne(e, t, this.config.cloudimage);
    }
    return e;
  }
  rebuildHandle() {
    var i, n;
    const e = document.activeElement === this.elements.handle;
    this.elements.handle.remove();
    const t = de(this.config.handleStyle, this.config.orientation, this.state.position);
    this.elements.container.appendChild(t), this.elements.handle = t, this.elements.handleGrip = t.querySelector(".ci-before-after-handle-grip"), (i = this.sliderGestures) == null || i.destroy(), this.sliderGestures = new me(
      this.elements.container,
      this.elements.handle,
      this.config.mode,
      this.config.orientation,
      {
        onPositionChange: (s) => this.updatePosition(s),
        onDragStart: () => this.onDragStart(),
        onDragEnd: () => this.onDragEnd()
      }
    ), (n = this.keyboardHandler) == null || n.destroy(), this.keyboardHandler = new ye(
      this.elements.handle,
      this.config.orientation,
      this.config.keyboardStep,
      this.config.keyboardLargeStep,
      this.config.zoom,
      {
        onPositionChange: (s) => this.updatePosition(s),
        getPosition: () => this.state.position,
        onZoomIn: () => {
          var s;
          return (s = this.zoomPan) == null ? void 0 : s.zoomIn();
        },
        onZoomOut: () => {
          var s;
          return (s = this.zoomPan) == null ? void 0 : s.zoomOut();
        },
        onZoomReset: () => {
          var s;
          return (s = this.zoomPan) == null ? void 0 : s.resetZoom();
        }
      }
    ), this.zoomGestures && this.zoomPan && (this.zoomGestures.destroy(), this.zoomGestures = new pe(
      this.elements.container,
      this.elements.handle,
      this.zoomPan,
      () => {
        var s;
        return (s = this.scrollHint) == null ? void 0 : s.show();
      }
    )), e && this.elements.handle.focus();
  }
  rebuildLabels() {
    var e, t;
    if ((e = this.elements.labelBefore) == null || e.remove(), (t = this.elements.labelAfter) == null || t.remove(), this.elements.labelBefore = null, this.elements.labelAfter = null, this.config.labelsEnabled) {
      const i = ve(
        this.config.labelBefore,
        this.config.labelAfter,
        this.config.labelPosition,
        this.config.orientation
      );
      this.elements.labelBefore = i.before, this.elements.labelAfter = i.after, this.elements.container.append(i.before, i.after), we(i.before, i.after, this.state.position, this.config.orientation);
    }
  }
  rebuildZoom() {
    var e, t, i, n, s;
    (e = this.zoomGestures) == null || e.destroy(), this.zoomGestures = null, (t = this.scrollHint) == null || t.destroy(), this.scrollHint = null, (i = this.zoomControlsEvents) == null || i.destroy(), this.zoomControlsEvents = null, this.zoomControlsUpdateState = null, (n = this.zoomControlsEl) == null || n.remove(), this.zoomControlsEl = null, (s = this.zoomPan) == null || s.destroy(), this.zoomPan = null, this.staticViewportBox = null, this.elements.container.classList.remove("ci-before-after-container--zoom-top-right"), this.elements.container.classList.remove("ci-before-after-container--zoom-top"), this.elements.container.classList.remove("ci-before-after-container--zoom-left"), this.config.zoom && this.initZoom();
  }
  rebuildFullscreen() {
    var e, t;
    this.cancelAnchorRestore(), (e = this.fullscreenManager) == null || e.destroy(), this.fullscreenManager = null, (t = this.anchorResizeObserver) == null || t.disconnect(), this.anchorResizeObserver = null, this.elements.container.classList.remove("ci-before-after-container--has-fullscreen"), this.config.fullscreenButton && (this.elements.container.classList.add("ci-before-after-container--has-fullscreen"), this.fullscreenManager = this.createFullscreenManager());
  }
  createFullscreenManager() {
    return this.observeAnchorResize(), new ht(
      this.elements.container,
      (e) => {
        this.state.isFullscreen = e, this.scheduleAnchorRestore(), S(this.config.onFullscreenChange, e);
      }
    );
  }
  /**
   * Responsive resizes outside fullscreen also move the photo under the divider
   * (object-fit: cover), so re-capture the anchor after them. Resizes caused by
   * a fullscreen switch restore the anchor instead.
   */
  observeAnchorResize() {
    this.anchorResizeObserver || typeof ResizeObserver > "u" || (this.anchorResizeObserver = new ResizeObserver(() => this.handleAnchorResize()), this.anchorResizeObserver.observe(this.elements.container));
  }
  /** Layout changed (container resize, or zoom rescaling its pan on resize). */
  handleAnchorResize() {
    if (this.config.fullscreenButton && !this.restoringAnchor && Z() === this.elements.container === this.state.isFullscreen) {
      if (this.anchorLayout = null, Ce() < this.anchorSettleUntil) {
        this.scheduleAnchorRestore();
        return;
      }
      this.captureImageAnchor(!0);
    }
  }
  /**
   * Fullscreen changes the container size and object-fit (cover → contain),
   * so the photo moves under the divider. Put the divider back on the same
   * photo point once the new layout — and the zoom pan adjustment, which runs
   * in a ResizeObserver — has settled: two frames after the change.
   */
  scheduleAnchorRestore() {
    this.config.fullscreenButton && (this.imageAnchor === null || typeof requestAnimationFrame > "u" || (this.anchorRestoreFrame !== null && cancelAnimationFrame(this.anchorRestoreFrame), this.restoringAnchor = !0, this.anchorRestoreFrame = requestAnimationFrame(() => {
      this.anchorRestoreFrame = requestAnimationFrame(() => {
        if (this.anchorRestoreFrame = null, this.restoringAnchor = !1, this.anchorLayout = null, this.state.isDragging) return;
        const e = this.imageAnchor, t = this.anchorGeometry();
        if (e === null || !t) return;
        const i = vt(e, t);
        this.anchorPinned = i < 0 || i > 100, this.suppressCallbacks = !0, this.updatePosition(i, !1), this.suppressCallbacks = !1, this.anchorSettleUntil = Ce() + yt;
      });
    })));
  }
  cancelAnchorRestore() {
    this.anchorRestoreFrame !== null && cancelAnimationFrame(this.anchorRestoreFrame), this.anchorRestoreFrame = null, this.restoringAnchor = !1, this.anchorLayout = null;
  }
  /** @param passive re-render / resize, not a move: skipped while the anchor is pinned */
  captureImageAnchor(e = !1) {
    if (this.restoringAnchor || !this.config.fullscreenButton || e && this.anchorPinned) return;
    e || (this.anchorPinned = !1);
    const t = this.anchorGeometry();
    t && (this.imageAnchor = gt(this.state.position, t));
  }
  /** Cached layout + current orientation, zoom and pan: no layout reads once cached. */
  anchorGeometry() {
    var s, r;
    const e = this.anchorLayout ?? (this.anchorLayout = this.measureAnchorLayout()), t = this.config.orientation === "horizontal", i = ((s = this.zoomPan) == null ? void 0 : s.getPan()) ?? { x: 0, y: 0 }, n = {
      containerSize: t ? e.containerWidth : e.containerHeight,
      viewportOffset: t ? e.viewportX : e.viewportY,
      imageOffset: t ? e.imageX : e.imageY,
      boxMain: t ? e.boxWidth : e.boxHeight,
      boxCross: t ? e.boxHeight : e.boxWidth,
      naturalMain: t ? e.naturalWidth : e.naturalHeight,
      naturalCross: t ? e.naturalHeight : e.naturalWidth,
      objectFit: e.objectFit,
      objectPosition: t ? e.positionX : e.positionY,
      zoom: ((r = this.zoomPan) == null ? void 0 : r.getZoom()) ?? 1,
      pan: t ? i.x : i.y
    };
    return pt(n) ? n : null;
  }
  measureAnchorLayout() {
    const { container: e, viewport: t, beforeImage: i } = this.elements, n = getComputedStyle(i), [s, r] = bt(n.objectPosition);
    return {
      containerWidth: e.clientWidth,
      containerHeight: e.clientHeight,
      viewportX: T(t, e, !0),
      viewportY: T(t, e, !1),
      imageX: T(i, t, !0),
      imageY: T(i, t, !1),
      boxWidth: i.offsetWidth,
      boxHeight: i.offsetHeight,
      naturalWidth: i.naturalWidth,
      naturalHeight: i.naturalHeight,
      objectFit: n.objectFit || "fill",
      positionX: s,
      positionY: r
    };
  }
  initResizeObserver() {
    typeof ResizeObserver > "u" || (this.resizeObserver = new ResizeObserver(() => {
      this.resizeDebounceTimer && clearTimeout(this.resizeDebounceTimer), this.resizeDebounceTimer = setTimeout(() => {
        if (this.config.cloudimage) {
          const e = this.resolveImageSrc(this.config.beforeSrc), t = this.resolveImageSrc(this.config.afterSrc);
          this.elements.beforeImage.src !== e && (this.elements.beforeImage.src = e), this.elements.afterImage.src !== t && (this.elements.afterImage.src = t);
        }
        this.resizeDebounceTimer = null;
      }, 200);
    }), this.resizeObserver.observe(this.elements.container));
  }
}
function S(o, ...e) {
  if (o)
    try {
      o(...e);
    } catch (t) {
      console.error("CIBeforeAfter: callback error:", t);
    }
}
function zt(o, e) {
  if (o === e) return !0;
  if (!o || !e) return !1;
  const t = Object.keys(o), i = Object.keys(e);
  if (t.length !== i.length) return !1;
  for (const n of t)
    if (o[n] !== e[n]) return !1;
  return !0;
}
const yt = 500, Ce = () => typeof performance < "u" ? performance.now() : Date.now();
function T(o, e, t) {
  let i = 0, n = o;
  for (; n && n !== e; )
    i += t ? n.offsetLeft : n.offsetTop, n = n.offsetParent;
  return i;
}
const Pe = ".ci-before-after-container{--ci-before-after-handle-width: 4px;--ci-before-after-handle-color: #ffffff;--ci-before-after-handle-shadow: 0 0 8px rgba(0, 0, 0, .3);--ci-before-after-grip-size: 44px;--ci-before-after-grip-bg: #ffffff;--ci-before-after-grip-border: 2px solid rgba(0, 0, 0, .1);--ci-before-after-grip-border-radius: 50%;--ci-before-after-grip-shadow: 0 2px 8px rgba(0, 0, 0, .2);--ci-before-after-grip-icon-color: #333333;--ci-before-after-grip-icon-size: 20px;--ci-before-after-grip-hover-bg: #f0f0f0;--ci-before-after-grip-hover-shadow: 0 4px 16px rgba(0, 0, 0, .25);--ci-before-after-grip-active-bg: #e0e0e0;--ci-before-after-grip-active-scale: .95;--ci-before-after-label-font-family: inherit;--ci-before-after-label-font-size: 14px;--ci-before-after-label-font-weight: 600;--ci-before-after-label-color: #ffffff;--ci-before-after-label-bg: rgba(0, 0, 0, .5);--ci-before-after-label-padding: 6px 14px;--ci-before-after-label-border-radius: 6px;--ci-before-after-label-offset-x: 12px;--ci-before-after-label-offset-y: 12px;--ci-before-after-label-backdrop-filter: blur(4px);--ci-before-after-handle-transition: .15s ease;--ci-before-after-slide-transition: 0ms;--ci-before-after-animate-duration: .8s;--ci-before-after-animate-easing: ease-out;--ci-before-after-zoom-controls-bg: rgba(255, 255, 255, .9);--ci-before-after-zoom-controls-color: #333333;--ci-before-after-zoom-controls-border-radius: 8px;--ci-before-after-zoom-controls-shadow: 0 2px 8px rgba(0, 0, 0, .15)}.ci-before-after-theme-dark{--ci-before-after-handle-color: #1a1a1a;--ci-before-after-handle-shadow: 0 0 8px rgba(255, 255, 255, .2);--ci-before-after-grip-bg: #1a1a1a;--ci-before-after-grip-border: 2px solid rgba(255, 255, 255, .2);--ci-before-after-grip-shadow: 0 2px 8px rgba(0, 0, 0, .5);--ci-before-after-grip-icon-color: #f0f0f0;--ci-before-after-grip-hover-bg: #2a2a2a;--ci-before-after-grip-active-bg: #333333;--ci-before-after-label-bg: rgba(0, 0, 0, .45);--ci-before-after-label-color: #f0f0f0;--ci-before-after-zoom-controls-bg: rgba(30, 30, 30, .9);--ci-before-after-zoom-controls-color: #f0f0f0}.ci-before-after-container{position:relative;overflow:hidden;width:100%;border-radius:var(--ci-before-after-border-radius, 0px);box-shadow:var(--ci-before-after-shadow, none);user-select:none;-webkit-user-select:none;touch-action:pan-y;line-height:0}.ci-before-after-container--vertical{touch-action:pan-x}.ci-before-after-container--fullscreen{background:#000;display:flex;align-items:center;justify-content:center;width:100vw;height:100vh;container-type:size}.ci-before-after-container--fullscreen .ci-before-after-frame{height:auto;flex:none;width:min(100%,calc(100vh * var(--ci-before-after-ratio, 1000)));width:min(100%,calc(100cqh * var(--ci-before-after-ratio, 1000)))}.ci-before-after-container--fullscreen .ci-before-after-viewport{height:auto}.ci-before-after-container--fullscreen .ci-before-after-wrapper{max-height:100vh;max-height:100cqh}.ci-before-after-container--fullscreen .ci-before-after-frame--has-ratio .ci-before-after-wrapper{aspect-ratio:var(--ci-before-after-ratio)!important}.ci-before-after-container--fullscreen .ci-before-after-image{object-fit:contain}.ci-before-after-container--dragging{cursor:ew-resize}.ci-before-after-container--vertical.ci-before-after-container--dragging{cursor:ns-resize}.ci-before-after-frame{position:relative;width:100%;height:100%;overflow:hidden}.ci-before-after-viewport{position:relative;width:100%;height:100%;transform-origin:0 0}.ci-before-after-viewport--zoomable{will-change:transform}.ci-before-after-wrapper{position:relative;width:100%;overflow:hidden}.ci-before-after-image{display:block;width:100%;height:100%;object-fit:cover}.ci-before-after-before{display:block;width:100%}.ci-before-after-after{position:absolute;top:0;left:0;width:100%;height:100%}.ci-before-after-clip{position:absolute;top:0;left:0;right:0;bottom:0}.ci-before-after-handle{position:absolute;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:10;transform:translate(-50%);cursor:ew-resize;outline:none}.ci-before-after-handle:focus-visible .ci-before-after-handle-grip{outline:3px solid #4d90fe;outline-offset:2px}.ci-before-after-container--vertical .ci-before-after-handle{top:auto;bottom:auto;left:0;right:0;flex-direction:row;transform:translateY(-50%);cursor:ns-resize}.ci-before-after-handle-line{flex:1;width:var(--ci-before-after-handle-width);background:var(--ci-before-after-handle-color);box-shadow:var(--ci-before-after-handle-shadow)}.ci-before-after-container--vertical .ci-before-after-handle-line{width:auto;height:var(--ci-before-after-handle-width);flex:1}.ci-before-after-handle-grip{display:flex;align-items:center;justify-content:center;width:var(--ci-before-after-grip-size);height:var(--ci-before-after-grip-size);background:var(--ci-before-after-grip-bg);border:var(--ci-before-after-grip-border);border-radius:var(--ci-before-after-grip-border-radius);box-shadow:var(--ci-before-after-grip-shadow);color:var(--ci-before-after-grip-icon-color);flex-shrink:0;transition:background .15s ease,box-shadow .15s ease,transform .15s ease}.ci-before-after-handle-grip svg{width:var(--ci-before-after-grip-icon-size);height:var(--ci-before-after-grip-icon-size)}.ci-before-after-handle-grip:hover,.ci-before-after-handle:hover .ci-before-after-handle-grip{background:var(--ci-before-after-grip-hover-bg);box-shadow:var(--ci-before-after-grip-hover-shadow);transform:scale(1.1)}.ci-before-after-container--dragging .ci-before-after-handle-grip{background:var(--ci-before-after-grip-active-bg);transform:scale(var(--ci-before-after-grip-active-scale))}.ci-before-after-handle--line .ci-before-after-handle-grip,.ci-before-after-handle--line .ci-before-after-handle-grip--pill{width:8px;height:32px;border-radius:4px}.ci-before-after-container--vertical .ci-before-after-handle--line .ci-before-after-handle-grip{width:32px;height:8px}.ci-before-after-handle--circle .ci-before-after-handle-line{display:none}.ci-before-after-label{position:absolute;z-index:5;font-family:var(--ci-before-after-label-font-family);font-size:var(--ci-before-after-label-font-size);font-weight:var(--ci-before-after-label-font-weight);color:var(--ci-before-after-label-color);background:var(--ci-before-after-label-bg);padding:var(--ci-before-after-label-padding);border-radius:var(--ci-before-after-label-border-radius);backdrop-filter:var(--ci-before-after-label-backdrop-filter);-webkit-backdrop-filter:var(--ci-before-after-label-backdrop-filter);pointer-events:none;line-height:1.2;transition:opacity .2s ease;opacity:1}.ci-before-after-label--hidden{opacity:0}.ci-before-after-container--horizontal .ci-before-after-label--top.ci-before-after-label-before{top:var(--ci-before-after-label-offset-y);left:25%;transform:translate(-50%)}.ci-before-after-container--horizontal .ci-before-after-label--top.ci-before-after-label-after{top:var(--ci-before-after-label-offset-y);left:75%;transform:translate(-50%)}.ci-before-after-container--horizontal .ci-before-after-label--bottom.ci-before-after-label-before{bottom:var(--ci-before-after-label-offset-y);left:25%;transform:translate(-50%)}.ci-before-after-container--horizontal .ci-before-after-label--bottom.ci-before-after-label-after{bottom:var(--ci-before-after-label-offset-y);left:75%;transform:translate(-50%)}.ci-before-after-container--vertical .ci-before-after-label--top.ci-before-after-label-before{top:var(--ci-before-after-label-offset-y);left:var(--ci-before-after-label-offset-x)}.ci-before-after-container--vertical .ci-before-after-label--top.ci-before-after-label-after{bottom:var(--ci-before-after-label-offset-y);left:var(--ci-before-after-label-offset-x)}.ci-before-after-container--vertical .ci-before-after-label--bottom.ci-before-after-label-before{top:var(--ci-before-after-label-offset-y);right:var(--ci-before-after-label-offset-x)}.ci-before-after-container--vertical .ci-before-after-label--bottom.ci-before-after-label-after{bottom:var(--ci-before-after-label-offset-y);right:var(--ci-before-after-label-offset-x)}.ci-before-after-container--vertical.ci-before-after-container--zoom-left .ci-before-after-label--top.ci-before-after-label-before,.ci-before-after-container--vertical.ci-before-after-container--zoom-left .ci-before-after-label--top.ci-before-after-label-after{left:calc(var(--ci-before-after-label-offset-x) + 44px)}.ci-before-after-zoom-controls{position:absolute;z-index:20;display:flex;gap:2px;background:var(--ci-before-after-zoom-controls-bg);border-radius:var(--ci-before-after-zoom-controls-border-radius);box-shadow:var(--ci-before-after-zoom-controls-shadow);padding:0;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}.ci-before-after-zoom-controls button{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border:none;background:transparent;color:var(--ci-before-after-zoom-controls-color);cursor:pointer;border-radius:6px;padding:0;transition:background .15s ease}.ci-before-after-zoom-controls button:hover{background:#00000014}.ci-before-after-theme-dark .ci-before-after-zoom-controls button:hover{background:#ffffff1f}.ci-before-after-zoom-controls button:focus-visible{outline:2px solid #4d90fe;outline-offset:-2px}.ci-before-after-zoom-controls button[aria-disabled=true]{opacity:.35;cursor:default}.ci-before-after-zoom-controls button[aria-disabled=true]:hover{background:transparent}.ci-before-after-zoom-controls--top-left{top:12px;left:12px}.ci-before-after-zoom-controls--top-center{top:12px;left:50%;transform:translate(-50%)}.ci-before-after-zoom-controls--top-right{top:12px;right:12px}.ci-before-after-zoom-controls--bottom-left{bottom:12px;left:12px}.ci-before-after-zoom-controls--bottom-center{bottom:12px;left:50%;transform:translate(-50%)}.ci-before-after-zoom-controls--bottom-right{bottom:12px;right:12px}.ci-before-after-fullscreen-btn{position:absolute;top:12px;right:12px;z-index:20;display:flex;align-items:center;justify-content:center;width:36px;height:36px;border:none;background:var(--ci-before-after-zoom-controls-bg);color:var(--ci-before-after-zoom-controls-color);border-radius:8px;cursor:pointer;box-shadow:var(--ci-before-after-zoom-controls-shadow);padding:0;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);transition:background .15s ease}.ci-before-after-fullscreen-btn:hover{background:#e6e6e6f2}.ci-before-after-theme-dark .ci-before-after-fullscreen-btn:hover{background:#323232f2}.ci-before-after-fullscreen-btn:focus-visible{outline:2px solid #4d90fe;outline-offset:2px}.ci-before-after-container--zoom-top-right .ci-before-after-fullscreen-btn{right:132px}.ci-before-after-container--zoom-top.ci-before-after-container--horizontal .ci-before-after-label--top{top:auto;bottom:var(--ci-before-after-label-offset-y)}.ci-before-after-scroll-hint{position:absolute;bottom:50%;left:50%;transform:translate(-50%,50%);z-index:30;background:#000000bf;color:#fff;padding:8px 16px;border-radius:8px;font-size:13px;font-weight:500;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .2s ease;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);line-height:1.4}.ci-before-after-scroll-hint--visible{opacity:1}.ci-before-after-loading .ci-before-after-wrapper{aspect-ratio:var(--ci-before-after-aspect-ratio, auto);min-height:200px;background:linear-gradient(90deg,#f0f0f0 25%,#e0e0e0,#f0f0f0 75%);background-size:200% 100%;animation:ci-before-after-shimmer 1.5s infinite}.ci-before-after-theme-dark.ci-before-after-loading .ci-before-after-wrapper{background:linear-gradient(90deg,#2a2a2a 25%,#333,#2a2a2a 75%);background-size:200% 100%}@keyframes ci-before-after-shimmer{0%{background-position:-200% 0}to{background-position:200% 0}}.ci-before-after-container--hover-mode{cursor:ew-resize}.ci-before-after-container--vertical.ci-before-after-container--hover-mode{cursor:ns-resize}.ci-before-after-container--click-mode{cursor:pointer}@media(prefers-reduced-motion:reduce){.ci-before-after-container,.ci-before-after-container *{animation:none!important;transition-duration:.01ms!important}}";
class He extends wt {
  static autoInit(e) {
    if (!W()) return [];
    ce(Pe);
    const i = (e || document).querySelectorAll("[data-ci-before-after-before-src]"), n = [];
    return i.forEach((s) => {
      const r = Fe(s);
      n.push(new He(s, r));
    }), n;
  }
  constructor(e, t) {
    ce(Pe), super(e, t);
  }
}
export {
  He as CIBeforeAfter,
  wt as CIBeforeAfterCore,
  He as default
};
//# sourceMappingURL=before-after.esm.js.map
