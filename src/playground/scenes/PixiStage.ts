import { Assets, Container, Rectangle, Renderer, Sprite, Texture } from 'pixi.js';
import confettiAtlas from '../../../assets/images/confetti_side_cannons/vfx_confetti.png';
import cloud1 from '../../../assets/images/clouds/cloud_1.png';
import cloud2 from '../../../assets/images/clouds/cloud_2.png';
import cloud3 from '../../../assets/images/clouds/cloud_3.png';
import garland from '../../../assets/images/waving_flags/garland.png';
import cloth from '../../../assets/images/waving_flags/flag-cloth.png';
import pole from '../../../assets/images/waving_flags/flag-pole.png';
import sky from '../../../assets/images/playground/sky.jpg';

import star from '../../../assets/images/shimmering_light/star.png';

const urls = { cloud1, cloud2, cloud3, garland, cloth, pole, sky, star, confettiAtlas };
export class PixiStage {
  readonly root = new Container();
  readonly world = new Container();
  private background = new Sprite(Texture.WHITE);
  readonly renderer = new Renderer({ antialias: true, backgroundColor: 0x202a35, resolution: Math.min(devicePixelRatio, 2), autoDensity: true });
  readonly sideFrames: Texture[];
  private constructor(readonly textures: Record<keyof typeof urls, Texture>) {
    const atlas = textures.confettiAtlas;
    this.sideFrames = Array.from({ length: 6 }, (_, i) => new Texture(atlas.baseTexture, new Rectangle(i * atlas.width / 6, 0, atlas.width / 6, atlas.height)));
    this.background.anchor.set(0.5);
    this.background.visible = false;
    this.root.addChild(this.background, this.world);
    this.canvas.setAttribute('aria-label', 'Pixi.js scene');
  }

  static async create() {
    const entries = await Promise.all(Object.entries(urls).map(async ([key, url]) => [key, await Assets.load<Texture>(url)]));
    return new PixiStage(Object.fromEntries(entries));
  }

  resize(width: number, height: number, zoom = 1) {
    this.renderer.resize(width, height);
    this.background.position.set(width / 2, height / 2);
    this.background.scale.set(Math.max(width / this.background.texture.width, height / this.background.texture.height));
    this.world.position.set(width / 2, height / 2);
    this.world.scale.set(Math.min(width / 1120, height / 680) * zoom);
  }

  setBackground(texture?: Texture) {
    this.background.visible = Boolean(texture);
    if (texture) {
      this.background.texture = texture;
      this.background.position.set(this.renderer.screen.width / 2, this.renderer.screen.height / 2);
      this.background.scale.set(Math.max(this.renderer.screen.width / texture.width, this.renderer.screen.height / texture.height));
    }
  }

  render() { this.renderer.render(this.root); }
  get canvas() { return this.renderer.view as HTMLCanvasElement; }
  destroy() {
    this.root.destroy({ children: true });
    this.renderer.destroy(true);
    this.sideFrames.forEach(texture => texture.destroy(false));
    void Assets.unload(Object.values(urls));
  }
}
