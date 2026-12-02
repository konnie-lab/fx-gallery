import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { WavingFlags } from '../../components/effects/pixi/waving_flags/WavingFlags';
import type { DemoDefinition } from '../types';
import gif from '../../../assets/gifs/pixi/waving_flags.gif';

export const flagsDemo: DemoDefinition = {
  id: 'waving_flags', name: 'Waving Flags', engine: 'pixi', subtitle: 'Garland and flag on a pole',
  description: 'The garland has two fixed ends; the flag has a fixed left edge. The garland uses stronger motion.',
  path: 'src/components/effects/pixi/waving_flags', gif,
  defaults: { garlandStrength: 3, flagStrength: 1, mirror: false },
  controls: [
    { key: 'garlandStrength', label: 'Garland strength', type: 'range', min: 0, max: 4.5, step: 0.1 },
    { key: 'flagStrength', label: 'Flag strength', type: 'range', min: 0, max: 1.5, step: 0.1 },
    { key: 'mirror', label: 'Mirror flags', type: 'toggle' },
  ],
  create({ pixi }, initial) {
    const root = new Container(); pixi.world.addChild(root);
    for (const x of [-510, 20]) root.addChild(new Graphics().beginFill(0xf5e9dc).drawRoundedRect(x, -220, 490, 440, 24).endFill());
    for (const [label, x] of [['GARLAND', -478], ['FLAG', 52]] as const) {
      const title = new Text(label, { fontFamily: 'Arial', fontSize: 17, fill: 0x514638, letterSpacing: 2 });
      title.position.set(x, -192); root.addChild(title);
    }
    const garland = new WavingFlags({ texture: pixi.textures.garland, mode: 'garland' });
    garland.scale.set(0.67); garland.position.set(-470, -140); root.addChild(garland);
    const holder = new Container(); holder.position.set(270, -10); root.addChild(holder);
    const flag = new WavingFlags({ texture: pixi.textures.cloth, mode: 'flag', phase: 1.2 });
    flag.scale.set(300 / pixi.textures.cloth.width); flag.position.set(-150, -96); holder.addChild(flag);
    const pole = new Sprite(pixi.textures.pole); pole.anchor.set(0.5, 0);
    pole.scale.set(300 / pole.texture.height); pole.position.set(-150, -130); holder.addChild(pole);
    const configure = (settings: typeof initial) => {
      garland.strength = Number(settings.garlandStrength); flag.strength = Number(settings.flagStrength);
      holder.scale.x = settings.mirror ? -1 : 1;
      garland.scale.x = settings.mirror ? -0.67 : 0.67;
      garland.x = settings.mirror ? -470 + pixi.textures.garland.width * 0.67 : -470;
      garland.update(0); flag.update(0);
    };
    configure(initial);
    return { configure, update: delta => { garland.update(delta); flag.update(delta); }, destroy: () => root.destroy({ children: true }) };
  },
};
