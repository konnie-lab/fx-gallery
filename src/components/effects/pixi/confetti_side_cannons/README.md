# Confetti Side Cannons

PixiJS 7 adaptation of `splat2_first_core/src/components/effects/ConfettiFx.ts`. Preserves the two lower side launch points, six-piece batches every 95 ms, 100 ms right-side delay, launch/glide transition, colors and fading. Also copy the sibling `confetti_shared` folder when reusing it.

## Integration

Pass six frames from the confetti atlas to `ConfettiSideCannons`. Position the emitter at the center of its container and call `setArea(width, height)` when the container resizes. Use `play()` to start a burst, `update(deltaMs)` to animate it, and `destroy()` during teardown. The caller owns the texture frames. See the [working demo](../../../../playground/demos/confetti.ts).

## Settings and demo mapping

Public properties match playground controls: `launch` (1, multiplier), `gravity` (1, multiplier), `spread` (1, multiplier), `size` (1, multiplier), `delay` (100 ms, right cannon), `quantity` (90 per side). Delay is sampled at `play()`; launch/spread/size affect new pieces. Fade begins at age 2.5 seconds. The pool holds 300 sprites; playground quantity is capped at 144 per side.

Demo-only **Auto replay** repeats every 6.5 seconds. **Restart** immediately recreates the burst. Simulation uses fixed 60 Hz steps; passing zero milliseconds leaves the particles unchanged. The Slate background, GIF, poster and hover video belong to the playground.
