/**
 * UMD / CDN entry. The `<script>` global `window.CIBeforeAfter` must be the
 * class itself (documented usage: `CIBeforeAfter.autoInit()`,
 * `new CIBeforeAfter(...)`). The named exports are kept as static properties
 * so the object-shaped global shipped up to 1.0.4
 * (`CIBeforeAfter.default.autoInit()`) keeps working.
 */
import CIBeforeAfter, { CIBeforeAfterCore } from './index';

for (const [key, value] of Object.entries({
  default: CIBeforeAfter,
  CIBeforeAfter,
  CIBeforeAfterCore,
})) {
  Object.defineProperty(CIBeforeAfter, key, { value, enumerable: false, configurable: true });
}

export default CIBeforeAfter;
