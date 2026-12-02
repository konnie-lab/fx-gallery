import { demos } from './playground/registry';
import { ThreeStage } from './playground/scenes/ThreeStage';
import { PixiStage } from './playground/scenes/PixiStage';
import { BoxGeometry, DirectionalLight, DoubleSide, InstancedMesh, Material, MeshLambertMaterial, MeshPhongMaterial, MeshStandardMaterial, PointLight } from 'three';
import { InstancedWind } from './components/effects/three/instanced_wind/InstancedWind';
import { ShimmeringLight } from './components/effects/pixi/shimmering_light/ShimmeringLight';
import { Texture } from 'pixi.js';
import { ConfettiSideCannons } from './components/effects/pixi/confetti_side_cannons/ConfettiSideCannons';

async function run() {
  const [three, pixi] = await Promise.all([ThreeStage.create(), PixiStage.create()]);
  const stages = { three, pixi };
  const output: string[] = [];
  const assert = (condition: boolean, message: string) => { if (!condition) throw new Error(message); };
  three.resize(640, 420); pixi.resize(640, 420);
  document.getElementById('canvases')!.append(three.canvas, pixi.canvas);
  const baselines = new Map<string, string>();
  // Shared textures are uploaded lazily; warm them before comparing different demos.
  Object.values(three.textures).forEach(texture => three.renderer.initTexture(texture));
  let sharedDisposed = 0;
  const onDispose = () => sharedDisposed++;
  Object.values(three.textures).forEach(texture => texture.addEventListener('dispose', onDispose));
  let shaderErrors = 0;
  three.renderer.debug.onShaderError = () => { shaderErrors++; };
  try {
    const cannons = new ConfettiSideCannons(pixi.sideFrames);
    cannons.delay = 200; cannons.play(); cannons.update(100);
    assert(cannons.emitted[0] > 0 && cannons.emitted[1] === 0, 'Right cannon must wait for its delay');
    cannons.update(200);
    assert(cannons.emitted[1] > 0, 'Delayed cannon must start');
    cannons.destroy();
    {
      const confetti = new ConfettiSideCannons(pixi.sideFrames);
      pixi.world.addChild(confetti); confetti.setArea(1120, 680); confetti.play();
      confetti.update(500); pixi.render();
      assert(confetti.pieces.some(piece => piece.visible), 'Confetti must emit');
      const positions = JSON.stringify(confetti.pieces.map(p => [p.x, p.y, p.rotation]));
      confetti.update(0);
      assert(positions === JSON.stringify(confetti.pieces.map(p => [p.x, p.y, p.rotation])), 'Paused confetti must not move');
      confetti.setArea(390, 680); confetti.update(12000);
      assert(confetti.pieces.every(p => !p.visible), 'One-shot confetti must expire');
      confetti.play(); confetti.update(100);
      assert(confetti.pieces.some(p => p.visible), 'Confetti must replay');
      confetti.stop(); confetti.update(1000);
      assert(confetti.pieces.every(p => !p.visible), 'Stopped confetti must stay empty');
      confetti.destroy();
      assert(pixi.sideFrames.every(t => t.valid && !t.baseTexture.destroyed), 'Confetti must preserve shared textures');
    }
    output.push('PASS: confetti side cannons, staggered sides, pause, expiration, replay, stop and caller-owned textures.');
    const light = new ShimmeringLight({ texture: pixi.textures.star, size: 250 });
    pixi.world.addChild(light); pixi.render();
    const firstFrame = pixi.renderer.extract.pixels();
    light.update(1000); pixi.render();
    const secondFrame = pixi.renderer.extract.pixels();
    assert(firstFrame.some((value, index) => value !== secondFrame[index]), 'Shimmering light must animate');
    light.speed = 0; light.update(1000); pixi.render();
    const pausedFrame = pixi.renderer.extract.pixels();
    assert(secondFrame.every((value, index) => value === pausedFrame[index]), 'Speed zero must freeze all light motion');
    light.phase = 2.399; light.stretch = 0.5; light.shimmer = 1; light.update(0); pixi.render();
    const configuredFrame = pixi.renderer.extract.pixels();
    assert(pausedFrame.some((value, index) => value !== configuredFrame[index]), 'Paused light edits must apply');
    const clock = light.time; light.visible = false; light.speed = 1; light.update(1000);
    assert(clock === light.time, 'Hidden light must not advance time');
    light.destroy(); pixi.render();
    assert(pixi.textures.star.valid && !pixi.textures.star.baseTexture.destroyed, 'Light destroyed shared texture');
    output.push('PASS: ShimmeringLight rendered animation, frozen playback, paused edits, visibility and shared texture ownership.');
    const bluePixels = new Uint8Array(32 * 32 * 4);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
      const offset = (y * 32 + x) * 4;
      bluePixels[offset + 2] = 255;
      bluePixels[offset + 3] = Math.hypot(x - 15.5, y - 15.5) < 7 ? 255 : 0;
    }
    const blueTexture = Texture.fromBuffer(bluePixels, 32, 32);
    const customLight = new ShimmeringLight({ texture: blueTexture, size: 80 });
    customLight.update(400);
    const blueFrame = pixi.renderer.extract.pixels(customLight);
    assert(blueFrame.some((value, i) => i % 4 === 2 && value > 0), 'Custom texture must render');
    assert(blueFrame.every((value, i) => i % 4 !== 0 && i % 4 !== 1 || value === 0), 'Shader must not add gold or recolor the texture');
    customLight.halo = true; customLight.haloColor = 0xff0000; customLight.haloSize = 3; customLight.update(0);
    const haloFrame = pixi.renderer.extract.pixels(customLight);
    assert(haloFrame.length > blueFrame.length, 'Large halo must expand mesh bounds');
    assert(haloFrame.some((value, i) => i % 4 === 0 && value > 0), 'Halo color must apply while paused');
    customLight.haloBrightness = 0; customLight.update(0);
    assert(pixi.renderer.extract.pixels(customLight).every((value, i) => i % 4 !== 0 || value === 0), 'Zero halo brightness must remove glow');
    customLight.destroy(); assert(blueTexture.valid, 'Custom texture remains caller-owned'); blueTexture.destroy(true);
    output.push('PASS: alternate blue texture keeps its color; procedural halo color, expanded bounds and zero brightness.');
    for (const MaterialType of [MeshLambertMaterial, MeshPhongMaterial, MeshStandardMaterial]) {
    const geometry = new BoxGeometry(0.2, 2, 0.2, 1, 8, 1);
    const original = new MaterialType({ map: three.textures.wheat, side: DoubleSide, alphaTest: 0.1, color: 0xf4da91 });
    if (original instanceof MeshPhongMaterial) { original.shininess = 65; original.specular.set(0x665544); }
    const mesh = new InstancedMesh(geometry, original, 1);
    const field = new InstancedWind();
    let sourceDisposals = 0, ownedDisposals = 0;
    original.addEventListener('dispose', () => sourceDisposals++);
    geometry.addEventListener('dispose', () => sourceDisposals++);
    field.attach(mesh);
    const surface = mesh.material as typeof original;
    assert(surface !== original && surface.type === original.type, 'Wind must clone without changing material type');
    assert(surface.map === original.map && surface.side === original.side && surface.alphaTest === original.alphaTest && surface.color.equals(original.color), 'Wind must preserve material properties and texture');
    if (surface instanceof MeshPhongMaterial && original instanceof MeshPhongMaterial) {
      assert(surface.shininess === original.shininess && surface.specular.equals(original.specular), 'Wind must preserve Phong lighting properties');
    }
    for (const material of [mesh.material, mesh.customDepthMaterial!, mesh.customDistanceMaterial!]) {
      (material as Material).addEventListener('dispose', () => ownedDisposals++);
    }
    assert(!mesh.frustumCulled, 'Wind must account for deformed bounds');
    let duplicateRejected = false;
    try { new InstancedWind().attach(mesh); } catch { duplicateRejected = true; }
    assert(duplicateRejected, 'Two fields cannot own one mesh');
    const point = new PointLight(0xffffff, 10); point.position.set(2, 3, 2); point.castShadow = true;
    const directional = new DirectionalLight(0xffffff, 2); directional.position.set(-2, 4, 2); directional.castShadow = true;
    directional.shadow.mapSize.set(128, 128);
    point.shadow.mapSize.set(128, 128); mesh.castShadow = true;
    three.scene.add(mesh, point, directional); three.renderer.shadowMap.enabled = true;
    field.update(1000); three.render();
    field.strength = 0; field.update(0); three.render();
    field.detach(mesh); field.destroy();
    assert(mesh.material === original && mesh.frustumCulled, 'Wind must restore source material and culling');
    assert(!mesh.customDepthMaterial && !mesh.customDistanceMaterial, 'Wind shadow overrides remain');
    assert(ownedDisposals === 3 && sourceDisposals === 0, 'Wind material ownership is incorrect');
    field.attach(mesh); field.destroy();
    mesh.removeFromParent(); point.removeFromParent(); point.shadow.dispose();
    directional.removeFromParent(); directional.shadow.dispose();
    mesh.dispose(); geometry.dispose(); original.dispose(); three.renderer.shadowMap.enabled = false;
    output.push(`PASS: ${original.type}: surface and shadow shaders, type/properties preserved, detach/reattach and ownership.`);
    }
    for (let cycle = 0; cycle < 21; cycle++) {
      for (const demo of demos) {
        const settings = { ...demo.defaults };
        const effect = demo.create(stages, settings);
        effect.update(16.67); stages[demo.engine].render();
        const memory = JSON.stringify(three.renderer.info.memory);
        if (cycle === 0) baselines.set(demo.id, memory);
        else assert(memory === baselines.get(demo.id), `${demo.id}: Three GPU resources grew`);
        const pixiBefore = Object.keys(pixi.renderer.geometry.managedGeometries).length;
        if (demo.id === 'fire') { settings.smoke = false; effect.configure(settings); effect.update(0); three.render(); }
        if (demo.id === 'waving_flags') { settings.mirror = true; settings.garlandStrength = 4.5; effect.configure(settings); effect.update(0); pixi.render(); }
        if (demo.id === 'clouds') {
          for (const horizon of [5, 35, 100, 50]) {
            settings.horizon = horizon; effect.configure(settings); pixi.render();
            const clouds = pixi.world.children[0] as import('pixi.js').Container;
            for (const sprite of (clouds.children[0] as import('pixi.js').Container).children) {
              const bounds = sprite.getBounds();
              assert(bounds.bottom <= pixi.renderer.screen.height * horizon / 100 + 0.01, 'Cloud crosses horizon');
            }
          }
        }
        effect.destroy();
        assert(three.scene.children.length === 2, `${demo.id}: Three scene objects remain`);
        assert(pixi.world.children.length === 0, `${demo.id}: Pixi scene objects remain`);
        pixi.render();
        assert(Object.keys(pixi.renderer.geometry.managedGeometries).length <= Math.max(1, pixiBefore), `${demo.id}: Pixi geometries grew`);
        assert(Object.values(pixi.textures).every(texture => texture.valid && !texture.baseTexture.destroyed), `${demo.id}: shared Pixi texture destroyed`);
      }
    }
    assert(sharedDisposed === 0 && shaderErrors === 0, 'Shared texture disposal or shader errors');
    for (const size of [[390, 600], [1100, 500]]) {
      three.resize(size[0], size[1], 1.3); pixi.resize(size[0], size[1], 0.8);
      for (const demo of demos) {
        const effect = demo.create(stages, demo.defaults);
        if (demo.id.startsWith('confetti_')) {
          pixi.resize(size[0], size[1], 1.6); effect.resize?.();
          const confetti = pixi.world.children[0] as ConfettiSideCannons;
          assert(Math.abs(confetti.widthArea * pixi.world.scale.x - size[0]) < 0.01, 'Confetti spawn width must follow paused resize/zoom');
          assert(Math.abs(confetti.heightArea * pixi.world.scale.y - size[1]) < 0.01, 'Confetti spawn height must follow paused resize/zoom');
        }
        if (demo.id === 'clouds') {
          pixi.resize(size[0], size[1], 1.6); effect.resize?.(); pixi.render();
          const root = pixi.world.children[0] as import('pixi.js').Container;
          for (const sprite of (root.children[0] as import('pixi.js').Container).children) {
            assert(sprite.getBounds().bottom <= size[1] * 0.5 + 0.01, 'Cloud crosses horizon after paused resize');
          }
        }
        effect.update(100); stages[demo.engine].render(); effect.destroy();
      }
    }
    output.push(`PASS: ${21 * demos.length} create/update/configure/destroy cycles across ${demos.length} effects.`, 'PASS: stable Three GPU resource counts; zero shader errors.', 'PASS: no leftover scene children or shared texture disposal.', 'PASS: Pixi geometry cleanup and shared textures.', 'PASS: portrait/landscape resize and zoom.');
  } finally {
    Object.values(three.textures).forEach(texture => texture.removeEventListener('dispose', onDispose));
    three.destroy(); pixi.destroy();
  }
  output.push('PASS: horizon bounds at 5%, 35%, 50%, 100% and after paused resize/zoom.', 'PASS: both renderers disposed.');
  document.getElementById('result')!.textContent = output.join('\n');
}
run().catch(error => { document.getElementById('result')!.textContent = 'FAIL: ' + String(error); console.error(error); });
