import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    esbuild: {
      jsx: 'automatic',
    },
    plugins: single
      ? [viteSingleFile({ removeViteModuleLoader: true, outputFileName: '中一中文課程.html' })]
      : [],
    build: single ? { outDir: 'dist-single' } : undefined,
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
  };
});
