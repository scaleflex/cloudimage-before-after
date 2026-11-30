import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { execFileSync } from 'child_process';
import { mkdtempSync, readFileSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join, resolve } from 'path';
import { JSDOM } from 'jsdom';

/**
 * Issue #3: the CDN <script> global must be the class itself
 * (`CIBeforeAfter.autoInit()`, `new CIBeforeAfter(...)`), while the
 * object-shaped global from <= 1.0.4 (`CIBeforeAfter.default`) keeps working.
 * Builds the real UMD bundle and runs it the way a <script> tag would.
 */
describe('UMD bundle global', () => {
  let outDir: string;
  let dom: JSDOM;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let Global: any;

  beforeAll(() => {
    outDir = mkdtempSync(join(tmpdir(), 'ci-ba-umd-'));
    // Separate process: esbuild refuses to run inside the jsdom test environment
    const root = resolve(__dirname, '..');
    execFileSync(process.execPath, [
      resolve(root, 'node_modules/vite/bin/vite.js'), 'build',
      '--config', resolve(root, 'config/vite.umd.config.ts'),
      '--outDir', outDir, '--sourcemap', 'false', '--logLevel', 'silent',
    ], { cwd: root, stdio: 'pipe' });
    const code = readFileSync(join(outDir, 'before-after.min.js'), 'utf8');
    // Run as a classic <script> in a browser-like window
    dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
    dom.window.eval(code);
    Global = (dom.window as unknown as Record<string, unknown>).CIBeforeAfter;
  }, 60_000);

  afterAll(() => {
    dom?.window.close();
    rmSync(outDir, { recursive: true, force: true });
  });

  it('exposes the class as the global', () => {
    expect(typeof Global).toBe('function');
    expect(typeof Global.autoInit).toBe('function');
  });

  it('keeps the pre-1.0.5 object-shaped access working', () => {
    expect(Global.default).toBe(Global);
    expect(Global.CIBeforeAfter).toBe(Global);
    expect(typeof Global.CIBeforeAfterCore).toBe('function');
    expect(typeof Global.default.autoInit).toBe('function');
  });

  it('autoInit initializes data-attribute elements', () => {
    const { document } = dom.window;
    const el = document.createElement('div');
    el.setAttribute('data-ci-before-after-before-src', '/before.jpg');
    el.setAttribute('data-ci-before-after-after-src', '/after.jpg');
    document.body.appendChild(el);

    const instances = Global.autoInit();

    expect(instances).toHaveLength(1);
    expect(el.querySelector('.ci-before-after-handle')).toBeTruthy();
    instances[0].destroy();
    el.remove();
  });
});
