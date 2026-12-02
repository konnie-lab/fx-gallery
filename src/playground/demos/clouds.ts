import { Container, Rectangle } from 'pixi.js';
import { Clouds } from '../../components/effects/pixi/clouds/Clouds';
import type { DemoDefinition } from '../types';
import gif from '../../../assets/gifs/pixi/clouds.gif';

export const cloudsDemo: DemoDefinition = {
  id: 'clouds', name: 'Clouds', engine: 'pixi', subtitle: 'Three drifting cloud layers',
  description: 'Clouds drift at different speeds above a configurable horizon and wrap around to the opposite side.',
  path: 'src/components/effects/pixi/clouds', gif,
  defaults: { right: false, opacity: 1, horizon: 50 },
  controls: [
    { key: 'right', label: 'Move right', type: 'toggle' },
    { key: 'opacity', label: 'Cloud opacity', type: 'range', min: 0.1, max: 1, step: 0.05 },
    { key: 'horizon', label: 'Horizon (%)', type: 'range', min: 5, max: 100, step: 1, hint: 'Lower cloud boundary, measured from the top of the scene.' },
  ],
  create({ pixi }, initial) {
    const root = new Container();
    root.scale.set(0.61);
    pixi.setBackground(pixi.textures.sky);
    const clouds = new Clouds({ textures: [pixi.textures.cloud1, pixi.textures.cloud2, pixi.textures.cloud3], area: new Rectangle(-900, -654, 1800, 654) });
    root.addChild(clouds); pixi.world.addChild(root);
    let horizon = Number(initial.horizon);
    const resize = () => {
      const { width, height } = pixi.renderer.screen;
      const scale = pixi.world.scale.y * root.scale.y;
      clouds.setArea(new Rectangle(-width / (2 * scale), -height / (2 * scale), width / scale, (height * horizon) / (100 * scale)));
    };
    const configure = (settings: typeof initial) => {
      clouds.direction = settings.right ? 1 : -1; clouds.alpha = Number(settings.opacity);
      horizon = Number(settings.horizon); resize();
    };
    configure(initial);
    return { configure, resize, update: delta => clouds.update(delta), destroy: () => { root.destroy({ children: true }); pixi.setBackground(); } };
  },
};
