/**
 * UMD / CDN entry. The `<script>` global `window.CIBeforeAfter` must be the
 * class itself (documented usage: `CIBeforeAfter.autoInit()`,
 * `new CIBeforeAfter(...)`). The named exports are kept as static properties
 * so the object-shaped global shipped up to 1.0.4
 * (`CIBeforeAfter.default.autoInit()`) keeps working.
 */
import CIBeforeAfter from './index';
export default CIBeforeAfter;
