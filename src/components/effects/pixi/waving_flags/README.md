# WavingFlags

A Pixi.js 7.4 container that deforms a loaded flag or garland texture using SimplePlane. The cloth animation needs no ticker or external wind system.

## Integration

Create `WavingFlags` with a cloth texture and `mode` set to `flag` or `garland`. Add the mesh to a PixiJS container and call `update(deltaMs)` in the animation loop. Call `update(0)` to apply a parameter change while paused. See the [working demo](../../../../playground/demos/flags.ts).

## Options and lifecycle

- `texture`: loaded, valid texture; the mesh uses its dimensions at construction. Recreate for another texture or mode.
- `mode`: `garland` uses a 17 × 2 vertex grid and pins the left and right edges; `flag` uses 9 × 3 and pins the left edge.
- `strength`: defaults to 1. Zero restores the undeformed plane. Very large strengths can fold/compress a flag, so use the demo range as a starting point.
- `speed`: defaults to 1; multiplies animation time. `phase`: defaults to 0, offsets the motion. Both, and strength, may be changed directly.
- `update(deltaMs)` uses milliseconds; skips animation when the container itself is invisible. `update(0)` applies the current strength/phase at the existing time.
- `destroy()` releases the plane geometry and its owned shader after destroying children. The supplied texture remains caller-owned. Call once when removing the effect.

Mirroring uses the container's X scale and a corresponding position offset. The pole is a separate static sprite owned by the demo, not part of WavingFlags. Mirror a shared parent to keep pole and cloth aligned.

## Assets and playground mapping

Local assets: `garland.png` (600 × 456), `flag-cloth.png` (768 × 512), `flag-pole.png` (512 × 768). Preserve transparency and the cloth attachment edge.

Demo defaults: `garlandStrength: 3`, `flagStrength: 1`, `mirror: false`. The flag has phase 1.2. `mirror` flips both examples within their panels, including the pole. Exported `speed` multiplies host delta once; it is separate from each component's speed property. Panels, labels, pole and placement belong to `src/playground/demos/flags.ts`.

Preview: `assets/gifs/pixi/waving_flags.gif`.
