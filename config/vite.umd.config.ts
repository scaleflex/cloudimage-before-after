import { defineConfig } from 'vite';
import { resolve } from 'path';

// UMD build for CDN <script> usage: the global is the class itself (src/umd.ts).
export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, '../src/umd.ts'),
      name: 'CIBeforeAfter',
      formats: ['umd'],
      fileName: () => 'before-after.min.js',
    },
    outDir: resolve(__dirname, '../dist'),
    emptyOutDir: false,
    sourcemap: true,
    minify: 'esbuild',
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        exports: 'default',
      },
    },
  },
});
