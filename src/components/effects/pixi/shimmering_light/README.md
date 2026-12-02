# ShimmeringLight

A PixiJS 7 light glint with a fixed luminous core and animated rays. Adapted from the Top Eleven stadium star: rays stretch and twist while a second layer adds shimmering highlights sampled from the same texture. This is an additive visual effect, not scene lighting or a spotlight beam.

## Integration

Pass a PixiJS texture to `new ShimmeringLight({ texture, size: 118 })` and add the object to a container. Update it once per frame with elapsed milliseconds and call `destroy()` when removing it. See the [working demo](../../../../playground/demos/light.ts).

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| texture | Required | Loaded, untrimmed square light texture; centered core and transparent edges |
| size | 118 | Base image size in local pixels; constructor only |
| speed | 1.4 | Animation multiplier; 0 freezes time |
| phase | 0 | Phase offset in radians for independent glints |
| stretch | 0.3 | Ray length variation, clamped to 0–0.5 |
| shimmer | 0.5 | Additional glint layer intensity; nonnegative |
| halo | false | Optional procedural radial glow |
| haloSize | 1.4 | Glow diameter relative to size; 0 hides it |
| haloColor | 0xffffff | Glow RGB color as a numeric hex value |
| haloBrightness | 0.35 | Glow intensity multiplied by mesh alpha |

`speed`, `phase`, `stretch`, `shimmer`, `halo`, `haloSize`, `haloColor` and `haloBrightness` are mutable. Call `update(0)` to apply edits while paused. `stretch = 0` stops length variation; it does not stop twisting or brightness variation. `shimmer = 0` removes only the second glint layer. Use speed 0 to freeze all motion.

The origin is the light center. Use standard Pixi position, scale, rotation, tint and alpha. The padded mesh measures `max(1.6, halo ? haloSize : 0) * size` on each axis, fitting both animated rays and larger halos. Avoid assigning width/height as the visible light diameter. Additive blending is most visible on dark backgrounds.

No App, events or ticker dependency. Delta is milliseconds; own visibility false skips updates. Ancestor visibility does not pause time. `destroy()` detaches the mesh and releases its geometry and material, preserving the caller-owned texture and shared shader program. Do not destroy shared textures when removing one light.

## Texture and local demo

The PNG defines every ray, its length and color. The shader does not add rays, shorten the texture, or impose a gold/blue color. Use a centered, untrimmed square texture with transparent edges. The effect still animates radially around its center; off-center artwork and arbitrary scene images are not suitable.

The demo uses a generated 384 x 384 golden star with shortened main rays and short symmetric secondary rays already in the PNG. One enlarged source and five small sources use alpha 1 and phase offsets of index * 2.399. Global Speed multiplies delta. Halo is enabled in the demo with size 1.4, color 0xffc766 and brightness 0.35; all are editable and copied with settings.

The optional halo is computed in the same mesh shader, with no extra image or generated texture. Its size changes expand the owned geometry without scaling the star. Halo color is independent of the texture, and standard mesh tint/alpha affect the whole effect. The panel and placement belong to the demo.
