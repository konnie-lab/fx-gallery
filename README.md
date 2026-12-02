# K Fx-Library

[Open the live FX gallery](https://konnie-lab.github.io/fx-gallery/). GitHub Actions publishes the site after each push to `main`.

A searchable collection of six interactive visual effects and particle demos. Fire Effect and Instance Wind use Three.js. Clouds, Waving Flags, Shimmering Light and Confetti Side Cannons use PixiJS.

## Run locally

Use Node.js 24. Double-click `start.cmd`, or run `npm ci` followed by `npm run dev`. The server starts at port 8086 and tries successive ports until one is free. The terminal shows the URL and the browser opens it automatically.

The start page opens Fire Effect with the effect library on the left and settings on the right. Select **FX catalog** to browse the four-column desktop catalog or search by name, tag, engine or game. Open a card to tune its settings, copy its parameters, inspect assets or download a preview.

## Builds and checks

- `npm run build` checks TypeScript and builds the site into `dist/`.
- `npm run preview` serves that build starting at port 8087 and prints the available URL.
- `npm run demo` exports `demo/konnie-fx.html`, a standalone file with the demos and assets embedded.
- Open `/tests/checks.html` on the dev server for rendering, resize and cleanup checks.

Component source and API notes live in `src/components/effects/`. Demo scenes and controls live in `src/playground/demos/`. See [Adding an effect](guides/adding-components.md).
