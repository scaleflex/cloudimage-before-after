import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, '../src/index.ts'),
      name: 'CIBeforeAfter',
      // UMD is built separately (config/vite.umd.config.ts) with a class-shaped global
      formats: ['es', 'cjs'],
      fileName: (format) => (format === 'es' ? 'before-after.esm.js' : 'before-after.cjs.js'),
    },
    outDir: resolve(__dirname, '../dist'),
    emptyOutDir: false,
    sourcemap: true,
    minify: 'esbuild',
    cssCodeSplit: false,
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
      output: {
        exports: 'named',
      },
    },
  },
});
