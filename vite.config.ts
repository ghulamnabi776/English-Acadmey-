import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vite';

function inlineSingleFileHtmlPlugin(): Plugin {
  return {
    name: 'inline-single-file-html',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const htmlEntry = Object.values(bundle).find(
        (item) => item.type === 'asset' && item.fileName.endsWith('.html')
      );
      if (!htmlEntry || htmlEntry.type !== 'asset') return;

      let html =
        typeof htmlEntry.source === 'string'
          ? htmlEntry.source
          : Buffer.from(htmlEntry.source).toString('utf-8');

      const cssAssets = Object.entries(bundle).filter(
        ([name, item]) => item.type === 'asset' && name.endsWith('.css')
      );
      const jsChunks = Object.entries(bundle).filter(
        ([name, item]) => item.type === 'chunk' && name.endsWith('.js')
      );

      // Inline all CSS assets into <head>
      let combinedCss = '';
      for (const [fileName, asset] of cssAssets) {
        if (asset.type === 'asset') {
          const cssSource =
            typeof asset.source === 'string'
              ? asset.source
              : Buffer.from(asset.source).toString('utf-8');
          combinedCss += cssSource + '\n';
          const escapedName = fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          html = html.replace(
            new RegExp(`<link[^>]*href=["']\\.?/?${escapedName}["'][^>]*>`, 'gi'),
            ''
          );
          delete bundle[fileName];
        }
      }
      if (combinedCss) {
        const safeCss = combinedCss.replace(/<\/style/gi, '<\\/style');
        html = html.replace('</head>', () => `<style>${safeCss}</style>\n</head>`);
      }

      // Inline all JS chunks at the end of <body>
      let combinedJs = '';
      for (const [fileName, chunk] of jsChunks) {
        if (chunk.type === 'chunk') {
          combinedJs += chunk.code + '\n';
          const escapedName = fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          html = html.replace(
            new RegExp(
              `<script[^>]*src=["']\\.?/?${escapedName}["'][^>]*><\\/script>`,
              'gi'
            ),
            ''
          );
          html = html.replace(
            new RegExp(`<link[^>]*href=["']\\.?/?${escapedName}["'][^>]*>`, 'gi'),
            ''
          );
          delete bundle[fileName];
        }
      }
      if (combinedJs) {
        const safeJs = combinedJs.replace(/<\/script/gi, '<\\/script');
        html = html.replace(
          '</body>',
          () => `<script type="module">\n${safeJs}\n</script>\n</body>`
        );
      }

      htmlEntry.source = html;
    },
    closeBundle(error?: Error): void {
      if (error) return;
      const distIndex = path.resolve(__dirname, 'dist', 'index.html');
      const singleHtmlCopy = path.resolve(__dirname, 'zero-to-hero-academy.html');
      if (fs.existsSync(distIndex)) {
        fs.copyFileSync(distIndex, singleHtmlCopy);
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      inlineSingleFileHtmlPlugin(),
    ],
    build: {
      cssCodeSplit: false,
      assetsInlineLimit: 100 * 1024 * 1024,
      chunkSizeWarningLimit: 5000,
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
