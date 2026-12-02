# Adding an effect

1. Add the reusable implementation under `src/components/effects/pixi/` or `src/components/effects/three/`. Keep demo placement and UI controls in `src/playground/demos/`.
2. Add textures to `assets/images/<id>/` and models to `assets/models/<id>/`. Load shared resources in the corresponding stage under `src/playground/scenes/`.
3. Define a demo with a unique ID, renderer, title, source path, controls and defaults. Its instance exposes `update(deltaMs)`, `configure(settings)` and `destroy()`. Implement `resize()` when placement depends on viewport dimensions. Release owned objects when switching demos and preserve stage-owned textures.
4. Register the demo in `src/playground/registry.ts`. Set its tags, keywords and game associations in `src/playground/catalogMetadata.ts`. Both the catalog and viewer use the same registry.
5. Add the WebP poster and MP4 preview to `assets/previews/<engine>/<id>.*` and the downloadable GIF to `assets/gifs/<engine>/<id>.gif`. Import the GIF from the demo definition.
6. Document the component API and ownership in its README. Check its card, filters and viewer in the browser, run `/tests/checks.html` on the dev server and rebuild the site and standalone demo.
