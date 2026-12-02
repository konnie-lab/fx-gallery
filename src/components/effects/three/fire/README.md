# FireEffect

Continuous Three.js fire with sparks, optional smoke and a flickering point light. Uses Three.js 0.169. There are no presets, extinguish or flare-up actions.

## Integration

Pass anchors and the spark and smoke textures to `FireEffect`, add it to the Three.js scene and call `update(deltaMs)` each frame. Call `destroy()` during teardown. The scene owns the shared textures. See the [working demo](../../../../playground/demos/fire.ts).

## Options and lifecycle

- `anchors`: nonempty array of local `Vector3` positions and positive finite sizes. Particle placement is baked at construction; changing the array later does not move particles. Move/scale the effect object, or recreate it for a different arrangement.
- `sparkTexture`: caller-loaded texture, always required.
- `smoke`: defaults to `true`; `smokeTexture` is required when enabled. Recreate to change smoke.
- `animationSpeed`: defaults to `1.5`; may be changed at runtime. `update(deltaMs)` uses milliseconds, clamps incoming delta to 0–50 ms and skips animation when the effect itself is invisible. No internal ticker is registered.
- `destroy()` detaches the effect and releases its particles, materials, generated flame/spark textures and light. Supplied textures remain caller-owned. Call it once when removing the effect.

`FireShader.ts` is the particle implementation used by FireEffect, not a separate catalog component. The relatively long FireEffect constructor contains the actual layer tuning; it stays together to keep the appearance easy to adjust.

## Playground mapping

The demo uses five anchors at X = -1, -0.5, 0, 0.5, 1, with the middle three sized 1.35. `spread` multiplies X; `height` multiplies all anchor sizes; `smoke` controls smoke. Configuration recreates the effect. Exported `speed` is the host time multiplier, applied once before `update`, in addition to the component's default 1.5 speed.

Stage, camera and circular platform belong to the playground. Preview: `assets/gifs/three/fire.gif`.
