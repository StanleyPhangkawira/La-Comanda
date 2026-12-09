import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('three')) return 'vendor-three';
              if (id.includes('howler')) return 'vendor-howler';
              if (id.includes('lucide-react')) return 'vendor-icons';
              if (id.includes('react')) return 'vendor-react';
              return 'vendor';
            }
            if (id.includes('/src/courses/de/')) return 'course-de';
            if (id.includes('/src/courses/ja/')) return 'course-ja';
            if (id.includes('/src/components/diorama3d/experimental/')) return 'worlds-experimental';
            if (
              id.includes('/src/components/diorama3d/editor/') ||
              id.includes('/src/utils/editor/') ||
              id.includes('/src/components/diorama2d/viewer/editor/')
            ) {
              return 'room-editor';
            }
            if (id.includes('/src/components/diorama3d/')) return 'engine-3d';
            if (id.includes('/src/data/vocab/') || id.includes('/src/data/vocabCatalog')) {
              return 'course-es-vocab';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
