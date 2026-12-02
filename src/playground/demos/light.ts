import { Container, Graphics } from 'pixi.js';
import { ShimmeringLight } from '../../components/effects/pixi/shimmering_light/ShimmeringLight';
import type { DemoDefinition } from '../types';
import gif from '../../../assets/gifs/pixi/shimmering_light.gif';

export const lightDemo: DemoDefinition = {
  id: 'shimmering_light', name: 'Shimmering Light', engine: 'pixi', subtitle: 'A steady core with shifting rays',
  description: 'Fine golden rays shimmer around a steady core, with an optional procedural floodlight halo and independent phases.',
  path: 'src/components/effects/pixi/shimmering_light', gif,
  defaults: { stretch: 0.3, shimmer: 0.5, brightness: 1, stagger: true, halo: true, haloBrightness: 0.35, haloSize: 1.4, haloColor: 0xffc766 },
  controls: [
    { key: 'stretch', label: 'Ray stretch', type: 'range', min: 0, max: 0.5, step: 0.01 },
    { key: 'shimmer', label: 'Shimmer', type: 'range', min: 0, max: 1, step: 0.01 },
    { key: 'brightness', label: 'Brightness', type: 'range', min: 0, max: 1, step: 0.01 },
    { key: 'stagger', label: 'Different phases', type: 'toggle' },
    { key: 'halo', label: 'Halo', type: 'toggle' },
    { key: 'haloColor', label: 'Halo color', type: 'color' },
    { key: 'haloSize', label: 'Halo size', type: 'range', min: 0, max: 3, step: 0.05 },
    { key: 'haloBrightness', label: 'Halo brightness', type: 'range', min: 0, max: 1, step: 0.01 },
  ],
  create({ pixi }, initial) {
    const root = new Container(); pixi.world.addChild(root);
    const divider = new Graphics().lineStyle(1, 0x514638).moveTo(-450, 125).lineTo(450, 125);
    root.addChild(divider);
    const lights: ShimmeringLight[] = [];
    const positions = [[0, -55, 290], ...Array.from({ length: 5 }, (_, i) => [(i - 2) * 180, 205, 98])];
    for (const [x, y, size] of positions) {
      const light = new ShimmeringLight({ texture: pixi.textures.star, size });
      light.position.set(x, y); root.addChild(light); lights.push(light);
    }
    const configure = (settings: typeof initial) => {
      lights.forEach((light, i) => {
        light.stretch = Number(settings.stretch);
        light.shimmer = Number(settings.shimmer);
        light.alpha = Number(settings.brightness);
        light.phase = settings.stagger ? i * 2.399 : 0;
        light.halo = Boolean(settings.halo);
        light.haloSize = Number(settings.haloSize);
        light.haloColor = Number(settings.haloColor);
        light.haloBrightness = Number(settings.haloBrightness);
        light.update(0);
      });
    };
    configure(initial);
    return {
      configure,
      update: delta => lights.forEach(light => light.update(delta)),
      destroy: () => root.destroy({ children: true }),
    };
  },
};
