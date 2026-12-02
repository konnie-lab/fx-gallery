import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

function singleHtml(): Plugin {
  return {
    name: 'single-html-demo',
    enforce: 'post',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const icon = readFileSync(new URL('./assets/brand/k.svg', import.meta.url), 'base64');
        return html.replace('href="./assets/brand/k.svg?v=woven-k"', `href="data:image/svg+xml;base64,${icon}"`);
      },
    },
    generateBundle(_, bundle) {
      const html = bundle['index.html'];
      if (!html || html.type !== 'asset') throw new Error('Demo HTML was not generated');
      let source = String(html.source);
      source = source.replace(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/g, (_, url: string) => {
        const chunk = bundle[url.replace(/^\.\//, '')];
        if (!chunk || chunk.type !== 'chunk' || chunk.imports.length || chunk.dynamicImports.length) {
          throw new Error(`Demo script must be self-contained: ${url}`);
        }
        delete bundle[chunk.fileName];
        return `<script type="module">${chunk.code.replace(/<\/script/gi, '<\\/script')}</script>`;
      });
      source = source.replace(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_, url: string) => {
        const css = bundle[url.replace(/^\.\//, '')];
        if (!css || css.type !== 'asset') throw new Error(`Demo stylesheet is missing: ${url}`);
        delete bundle[css.fileName];
        return `<style>${String(css.source).replace(/<\/style/gi, '<\\/style')}</style>`;
      });
      const notices = ['Inter', 'ChakraPetch'].map(font =>
        readFileSync(new URL(`./public/licenses/${font}-OFL.txt`, import.meta.url), 'utf8'));
      source = source.replace('</body>', () => `<script type="text/plain" id="font-licenses">${notices.join('\n\n')}</script></body>`);
      delete bundle['index.html'];
      if (Object.keys(bundle).length) throw new Error(`Demo has external files: ${Object.keys(bundle).join(', ')}`);
      this.emitFile({ type: 'asset', fileName: 'konnie-fx.html', source });
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [singleHtml()],
  build: {
    outDir: 'demo',
    assetsInlineLimit: () => true,
    cssCodeSplit: false,
    modulePreload: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
