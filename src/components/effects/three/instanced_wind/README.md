# InstancedWind

A shared GPU wind field for upright `InstancedMesh` vegetation. Traveling gusts use world XZ coordinates; each attached mesh has its own response. No textures or demo geometry are required.

## Integration

Create an `InstancedWind` field and call `attach(mesh, response)` for each vegetation mesh. Advance the shared field once per frame with `update(deltaMs)`. Call `detach(mesh)` to remove a single mesh or `destroy()` to release all attachments. See the [working demo](../../../../playground/demos/wind.ts).

## Parameters

Global options and mutable properties: `direction` (world XZ, normalized internally), `strength` (multiplier), `gustStrength`, `waveSize` (world units per gust cycle), `travelSpeed` (gust cycles per second). Zero strength or zero direction removes all deformation. Zero travel speed freezes gust travel; local swaying continues until update time stops.

Per-mesh response: `strength` (displacement relative to plant height), `swaySpeed` (radians per second), `stiffness` (height exponent, minimum 1). Higher stiffness keeps more of the lower plant still. `baseY` and `height` default to the local geometry bounding box; override them when geometry extends below the desired anchor. Vertices at or below the base remain fixed.

## Supported inputs and ownership

- Three.js 0.169, a single unpatched `MeshLambertMaterial`, `MeshPhongMaterial` or `MeshStandardMaterial`, geometry growing along local +Y. Use sufficient vertical subdivisions for bending.
- Supports Y rotations and regular nonuniform scaling of upright instances. Sheared transforms and leaning plants are outside the intended use. Very large responses can visibly stretch geometry: this is vertex displacement, not skeletal or physical bending.
- Morph targets, displacement maps, existing material shader patches and custom shadow materials are rejected. Attach a mesh to only one field at a time.
- The component clones the surface material without changing its type, textures or lighting properties, and creates matching depth/distance shadow materials. Lighting normals follow deformation. Source material changes after attachment are not automatically copied to the clone.
- Detach restores the source material and original culling flag, removes shadow overrides and disposes only owned materials. Geometry, meshes and textures remain caller-owned. Do not replace materials or shadow overrides while attached.
- Frustum culling is disabled while attached because CPU bounds exclude GPU deformation. CPU raycasting also sees undeformed geometry. Large fields should be split or given a separate culling strategy by the host.

The playground uses extracted Eatventure wheat and two Match Factory tree models with their original textures (see [asset provenance](../../../../../assets/models/instanced_wind/README.md)). Geometry loading, soil and light are demo content in `src/playground/demos/wind.ts` and `windGeometry.ts`. They are not part of this component.

## Defaults and playground mapping

Component defaults: direction (1, 0.3), normalized internally; strength 1; gustStrength 0.8; waveSize 5; travelSpeed 0.3. Per-mesh defaults are strength 0.2, swaySpeed 2 and stiffness 2.

The demo deliberately differs: direction 30 degrees, gust 1, travelSpeed 0.25; wheat response 0.4 / swaySpeed 3.2 / stiffness 1.5; tree response 0.12 / swaySpeed 1.1 / stiffness 2.5. Wheat uses Lambert, trees Standard.

`Copy settings` exports demo keys. `strength` and `waveSize` map directly; `gust` maps to `gustStrength`; `travelSpeed` maps directly; `direction` in degrees becomes Vector2(cos(angle), sin(angle)) with angle in radians. `wheat` and `trees` are their respective mesh response strengths; `stiffness` applies to trees only. Global `speed` multiplies delta once before field.update(). Scene zoom is excluded.

The field has no scene object or visibility flag: stop calling update, or pass zero delta, to pause. `detach()` is a no-op for an unbound mesh; `destroy()` detaches all. `setResponse()` requires an attached mesh. Do not apply the field on top of an existing wind patch; replace or explicitly integrate that patch first.


