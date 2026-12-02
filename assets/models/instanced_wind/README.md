# Demo asset provenance

These are local copies extracted from the example playables, not generated models. InstancedWind itself does not depend on these assets.

| Local asset | Original project and asset |
| --- | --- |
| wheat.json | eatventure_9_rework/assets/models/level.glb: vfx_wheat in batch:field |
| wheat-palette.png | eatventure_9_rework/assets/images/textures/env.png |
| tree-01.json | match_factory_62_escape_the_snake/assets/models/level.glb: tree_01 in tree_instance_01 |
| tree-02.json | match_factory_62_escape_the_snake/assets/models/level.glb: tree_02 in tree_instance_02 |
| tree-base-color.webp | match_factory_62_escape_the_snake/assets/images/textures/tree_base_color.webp |

The JSON files are Three BufferGeometry data. Source topology, normals and UVs are retained. Quantized attributes are decoded to floats; geometry is centered in XZ, grounded at local Y=0 and uniformly scaled to demo heights (wheat 1.1, trees 2.5). Original level placement and object rotations are replaced by the demo arrangement. Textures are copied unchanged, loaded in sRGB with flipY=false. The original wheat material uses the env palette; the original tree material uses tree_base_color. The demo uses MeshLambertMaterial for wheat and MeshStandardMaterial for trees, retaining these maps and double-sided rendering.

The playground uses these local files directly and has no runtime or build dependency on the source playables. The one-off extraction script has been removed; the source paths above document asset provenance.

