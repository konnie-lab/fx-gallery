import { ConfettiSideCannons } from '../../components/effects/pixi/confetti_side_cannons/ConfettiSideCannons';
import type { DemoDefinition } from '../types';
import gif from '../../../assets/gifs/pixi/confetti_side_cannons.gif';

export const confettiSideDemo: DemoDefinition = {
  id: 'confetti_side_cannons', name: 'Confetti Side Cannons', engine: 'pixi',
  subtitle: 'Two staggered celebration bursts',
  description: 'Left and right cannons fire in staggered batches. Pieces slow into a gentle glide and fade out.',
  path: 'src/components/effects/pixi/confetti_side_cannons', gif,
  defaults: { launch: 1, gravity: 1, spread: 1, size: 1, delay: 100, quantity: 90, loop: true },
  controls: [
    { key: 'launch', label: 'Launch force', type: 'range', min: 0.4, max: 1.6, step: 0.05 },
    { key: 'gravity', label: 'Gravity', type: 'range', min: 0.3, max: 2, step: 0.1 },
    { key: 'spread', label: 'Spread', type: 'range', min: 0.05, max: 1.5, step: 0.05 },
    { key: 'size', label: 'Piece size', type: 'range', min: 0.3, max: 1.5, step: 0.05, hint: 'Affects new particles. Use Restart to replay immediately.' },
    { key: 'delay', label: 'Right cannon delay (ms)', type: 'range', min: 0, max: 800, step: 25, hint: 'Applies to the next burst. Use Restart to replay now.' },
    { key: 'quantity', label: 'Pieces per side', type: 'range', min: 12, max: 144, step: 6 },
    { key: 'loop', label: 'Auto replay', type: 'toggle' },
  ],
  create({ pixi }, initial) {
    const effect = new ConfettiSideCannons(pixi.sideFrames);
    pixi.world.addChild(effect);
    let loop = true;
    const configure = (settings: typeof initial) => {
      effect.launch = Number(settings.launch); effect.gravity = Number(settings.gravity);
      effect.spread = Number(settings.spread); effect.size = Number(settings.size); loop = Boolean(settings.loop);
      effect.delay = Number(settings.delay); effect.quantity = Number(settings.quantity);
    };
    const resize = () => effect.setArea(pixi.renderer.screen.width / pixi.world.scale.x, pixi.renderer.screen.height / pixi.world.scale.y);
    configure(initial); resize(); effect.play();
    return {
      configure, resize,
      update(delta) { effect.update(delta); if (loop && effect.time >= 6500) effect.play(); },
      destroy: () => effect.destroy(),
    };
  },
};
