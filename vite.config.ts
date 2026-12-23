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
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                name: 'vendor-firebase',
                test: /[\\/]node_modules[\\/](@?firebase)[\\/]/,
                priority: 25,
              },
              {
                name: 'vendor-three',
                test: /[\\/]node_modules[\\/]three[\\/]/,
                priority: 25,
              },
              {
                name: 'vendor-howler',
                test: /[\\/]node_modules[\\/]howler[\\/]/,
                priority: 20,
              },
              {
                name: 'vendor-icons',
                test: /[\\/]node_modules[\\/]lucide-react[\\/]/,
                priority: 20,
              },
              {
                name: 'course-de',
                test: /[\\/]src[\\/]courses[\\/]de[\\/]/,
                includeDependenciesRecursively: false,
                priority: 18,
              },
              {
                name: 'course-ja',
                test: /[\\/]src[\\/]courses[\\/]ja[\\/]/,
                includeDependenciesRecursively: false,
                priority: 18,
              },
              {
                name: 'data-es-vocab',
                test: /[\\/]src[\\/]data[\\/](vocab[\\/]|lexicon|vocabExpansion|vocabExtrasA2|vocabCatalogLegacyRemap|spanishSynonyms)/,
                includeDependenciesRecursively: false,
                priority: 16,
              },
              {
                name: 'data-es-curriculum',
                test: /[\\/]src[\\/]data[\\/](curriculum[\\/]|topics[\\/]|guides[\\/]|shiftGuides|almanacDetails|almanacVerbData)/,
                includeDependenciesRecursively: false,
                priority: 15,
              },
              {
                name: 'engine-language',
                test: /[\\/]src[\\/]engine[\\/](grammar[\\/]|scenarios[\\/]|vocab[\\/]|narrative|messageScenarios|contextualVocab|spanish)/,
                includeDependenciesRecursively: false,
                priority: 14,
              },
            ],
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
