import { Color, DoubleSide, CylinderGeometry, DirectionalLight, Group, InstancedMesh, Mesh, MeshLambertMaterial, MeshStandardMaterial, Object3D, Vector2 } from 'three';
import { InstancedWind } from '../../components/effects/three/instanced_wind/InstancedWind';
import { createTreeGeometry, createWheatGeometry } from './windGeometry';
import type { DemoDefinition } from '../types';

export const windDemo: DemoDefinition = {
  id: 'instanced_wind', name: 'Instance Wind', engine: 'three', subtitle: 'One wind field, two plant responses',
  description: 'Traveling gusts bend wheat and trees together. Each mesh has its own strength, sway speed and stiffness; roots stay fixed.',
  path: 'src/components/effects/three/instanced_wind',
  gif: new URL('../../../assets/gifs/three/instanced_wind.gif', import.meta.url).href,
  defaults: { strength: 1, direction: 30, gust: 1, waveSize: 5, travelSpeed: 0.25, wheat: 0.4, trees: 0.12, stiffness: 2.5 },
  controls: [
    { key: 'strength', label: 'Wind strength', type: 'range', min: 0, max: 2, step: 0.05 },
    { key: 'direction', label: 'Direction (degrees)', type: 'range', min: 0, max: 360, step: 5 },
    { key: 'gust', label: 'Gust strength', type: 'range', min: 0, max: 2, step: 0.1 },
    { key: 'waveSize', label: 'Wave size', type: 'range', min: 1, max: 12, step: 0.5 },
    { key: 'travelSpeed', label: 'Gust speed', type: 'range', min: 0, max: 0.8, step: 0.05 },
    { key: 'wheat', label: 'Wheat response', type: 'range', min: 0, max: 0.7, step: 0.025 },
    { key: 'trees', label: 'Tree response', type: 'range', min: 0, max: 0.35, step: 0.01 },
    { key: 'stiffness', label: 'Tree base stiffness', type: 'range', min: 1, max: 5, step: 0.25 },
  ],
  create({ three }, initial) {
    const root = new Group(); three.scene.add(root);
    const wheatGeometry = createWheatGeometry(), treeGeometry = createTreeGeometry(), secondTreeGeometry = createTreeGeometry(1);
    const wheatMaterial = new MeshLambertMaterial({ map: three.textures.wheat, side: DoubleSide });
    const treeMaterial = new MeshStandardMaterial({ map: three.textures.tree, side: DoubleSide, roughness: 0.9 });
    const wheat = new InstancedMesh(wheatGeometry, wheatMaterial, 144);
    const trees = new InstancedMesh(treeGeometry, treeMaterial, 3);
    const secondTrees = new InstancedMesh(secondTreeGeometry, treeMaterial, 2);
    const treeBatches = [trees, secondTrees];
    root.add(wheat, ...treeBatches);
    const dummy = new Object3D(); const color = new Color();
    for (let i = 0; i < wheat.count; i++) {
      const column = i % 12, row = Math.floor(i / 12);
      dummy.position.set(-2.25 + column * 0.17 + Math.sin(i * 13.7) * 0.04, -0.055, -1.2 + row * 0.21);
      dummy.rotation.set(0, i * 2.4, 0);
      dummy.scale.set(0.9, 0.85 + (0.5 + 0.5 * Math.sin(i * 3.1)) * 0.3, 0.9);
      dummy.updateMatrix(); wheat.setMatrixAt(i, dummy.matrix);
      wheat.setColorAt(i, color.setHSL(0.11, 0.18, 0.75 + Math.sin(i) * 0.08));
    }
    const positions = [[0.35, -1.15], [1.45, -1.05], [2.05, 0], [0.7, 0.25], [1.4, 1.2]];
    positions.forEach(([x, z], i) => {
      dummy.position.set(x, -0.055, z); dummy.rotation.set(0, i * 1.7, 0);
      dummy.scale.set(0.77 + i * 0.025, 0.77 + i * 0.055, 0.8);
      dummy.updateMatrix(); treeBatches[i % 2].setMatrixAt(Math.floor(i / 2), dummy.matrix);
    });
    for (const mesh of [wheat, ...treeBatches]) { mesh.instanceMatrix.needsUpdate = true; mesh.castShadow = true; mesh.receiveShadow = true; }
    const soilGeometry = new CylinderGeometry(2.98, 3.05, 0.035, 64);
    const soilMaterial = new MeshStandardMaterial({ color: '#657454', roughness: 1 });
    const soil = new Mesh(soilGeometry, soilMaterial); soil.position.y = -0.077; soil.receiveShadow = true; root.add(soil);
    const light = new DirectionalLight('#fff0ce', 2.5); light.position.set(-3, 7, 4); light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024); light.shadow.camera.left = -5; light.shadow.camera.right = 5;
    light.shadow.camera.top = 5; light.shadow.camera.bottom = -5; light.shadow.normalBias = 0.035;
    root.add(light, light.target);
    const previousShadows = three.renderer.shadowMap.enabled; three.renderer.shadowMap.enabled = true;
    const wind = new InstancedWind();
    wind.attach(wheat, { strength: 0.4, swaySpeed: 3.2, stiffness: 1.5 });
    for (const batch of treeBatches) wind.attach(batch, { strength: 0.12, swaySpeed: 1.1, stiffness: 2.5 });
    const configure = (settings: typeof initial) => {
      wind.strength = Number(settings.strength); wind.gustStrength = Number(settings.gust);
      wind.waveSize = Number(settings.waveSize); wind.travelSpeed = Number(settings.travelSpeed);
      const angle = Number(settings.direction) * Math.PI / 180;
      wind.direction.copy(new Vector2(Math.cos(angle), Math.sin(angle)));
      wind.setResponse(wheat, { strength: Number(settings.wheat) });
      for (const batch of treeBatches) wind.setResponse(batch, { strength: Number(settings.trees), stiffness: Number(settings.stiffness) });
      wind.update(0);
    };
    configure(initial);
    return {
      configure, update: delta => wind.update(delta),
      destroy() {
        wind.destroy(); root.removeFromParent();
        wheat.dispose(); treeBatches.forEach(mesh => mesh.dispose());
        wheatGeometry.dispose(); treeGeometry.dispose(); secondTreeGeometry.dispose(); soilGeometry.dispose();
        wheatMaterial.dispose(); treeMaterial.dispose(); soilMaterial.dispose();
        light.shadow.dispose(); three.renderer.shadowMap.enabled = previousShadows;
      },
    };
  },
};


