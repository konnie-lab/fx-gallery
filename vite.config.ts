import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        entryFileNames: 'js/[name].js',
        chunkFileNames: 'js/[name].js',
        assetFileNames(asset) {
          const source = (asset.originalFileNames[0] ?? asset.names[0]).replaceAll('\\', '/');
          if (asset.names[0].endsWith('.css')) return 'css/[name][extname]';
          const resource = source.match(/(?:^|\/)(assets\/.+)$/);
          return resource ? resource[1] : '[name][extname]';
        },
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three';
          if (id.includes('/node_modules/@pixi/') || id.includes('/node_modules/pixi.js/')) return 'pixi';
        },
      },
    },
  },
});
