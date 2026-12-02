import { Vector3 } from 'three';
import { FireEffect } from '../../components/effects/three/fire/FireEffect';
import type { DemoDefinition } from '../types';
import gif from '../../../assets/gifs/three/fire.gif';

export const fireDemo: DemoDefinition = {
  id: 'fire', name: 'Fire Effect', engine: 'three', subtitle: 'Fire, sparks and smoke',
  description: 'Five flames on a circular platform. The middle three are taller; smoke is optional.',
  path: 'src/components/effects/three/fire', gif,
  defaults: { smoke: true, spread: 1, height: 1 },
  controls: [
    { key: 'smoke', label: 'Smoke', type: 'toggle' },
    { key: 'spread', label: 'Flame spacing', type: 'range', min: 0.5, max: 2, step: 0.1 },
    { key: 'height', label: 'Flame size', type: 'range', min: 0.5, max: 1.5, step: 0.1 },
  ],
  create({ three }, initial) {
    let fire: FireEffect;
    const configure = (settings: typeof initial) => {
      fire?.destroy();
      fire = new FireEffect({
        anchors: [-1, -0.5, 0, 0.5, 1].map(x => ({ position: new Vector3(x * Number(settings.spread), 0, 0), size: (Math.abs(x) < 1 ? 1.35 : 1) * Number(settings.height) })),
        sparkTexture: three.textures.spark, smokeTexture: three.textures.smoke,
        smoke: Boolean(settings.smoke), animationSpeed: 1.5,
      });
      three.scene.add(fire);
    };
    configure(initial);
    return { configure, update: delta => fire.update(delta), destroy: () => fire.destroy() };
  },
};
