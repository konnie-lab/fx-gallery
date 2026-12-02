# Clouds

A Pixi.js 7.4 container of drifting cloud sprites. Uses loaded caller-owned textures and wraps clouds horizontally through a local rectangle.

## Integration

Pass an array of PixiJS textures and a rectangle in parent-local coordinates to `Clouds`. Add it to a container and call `update(deltaMs)` once per frame. Call `setArea()` when the parent bounds change. The caller owns the textures. See the [working demo](../../../../playground/demos/clouds.ts).

## Options and lifecycle

`textures` must contain at least one loaded, valid texture. `area` is copied; it must have finite coordinates and positive width/height. Coordinates and layer widths are local to Clouds, not screen pixels after parent scaling.

Optional `layers` specify `count`, width range, opacity range and speed in local units per second. Defaults:

| Count | Width | Opacity | Speed |
| --- | --- | --- | --- |
| 4 | 520–760 | 0.16–0.25 | 8 |
| 5 | 340–520 | 0.24–0.38 | 14 |
| 6 | 200–340 | 0.35–0.5 | 22 |

Placement, width and opacity are randomized at creation; each cloud's speed varies by up to 10%. `direction` defaults to -1 (left), or use 1 (right). `speedMultiplier` defaults to 1. Both can be changed directly. Use inherited `alpha` for overall opacity.

`setArea(rectangle)` preserves horizontal progress and relative vertical placement without rerandomizing or advancing time. Each cloud's bottom stays within the rectangle; oversized clouds extend above its top. Horizontal edges allow sprites to move fully out of view before wrapping.

`update(deltaMs)` uses milliseconds and skips animation when the container itself is invisible. `destroy()` releases child sprites but preserves supplied textures. The host owns loading, updates and texture disposal.

## Playground mapping

`right` controls direction, `opacity` sets container alpha, and `horizon` is the lower boundary as a percentage of screen height measured from the top (default 50, range 5–100). Horizon is a demo setting, not a component property: the demo converts viewport bounds into local coordinates and calls `setArea()` after resize/zoom, including while paused. Exported `speed` multiplies delta once in the host.

Sky background and parent scaling belong to the demo. Preview: `assets/gifs/pixi/clouds.gif`.
