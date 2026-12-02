import {
  Container, Rectangle, Sprite, Texture,
} from 'pixi.js';

export type CloudLayer = {
  count: number;
  width: [number, number];
  opacity: [number, number];
  /** Local units per second. */
  speed: number;
};

export type CloudsOptions = {
  textures: Texture[];
  area: Rectangle;
  layers?: CloudLayer[];
  direction?: -1 | 1;
  speedMultiplier?: number;
};

const defaultLayers: CloudLayer[] = [
  {
    count: 4, width: [520, 760], opacity: [0.16, 0.25], speed: 8,
  },
  {
    count: 5, width: [340, 520], opacity: [0.24, 0.38], speed: 14,
  },
  {
    count: 6, width: [200, 340], opacity: [0.35, 0.5], speed: 22,
  },
];

const random = (min: number, max: number): number => min + Math.random() * (max - min);

export class Clouds extends Container {
  direction: -1 | 1;

  speedMultiplier: number;

  readonly area: Rectangle;

  clouds: { sprite: Sprite; speed: number; verticalPosition: number }[] = [];

  constructor(options: CloudsOptions) {
    super();
    const { textures, area, layers = defaultLayers } = options;
    if (!textures.length || textures.some((texture) => !texture.valid)) {
      throw new Error('Clouds requires at least one loaded texture');
    }
    if (![area.x, area.y, area.width, area.height].every(Number.isFinite) || area.width <= 0 || area.height <= 0) {
      throw new Error('Clouds requires a finite area with positive width and height');
    }
    this.area = area.clone();
    this.direction = options.direction ?? -1;
    this.speedMultiplier = options.speedMultiplier ?? 1;
    this.eventMode = 'none';

    let cloudIndex = 0;
    for (const layer of layers) {
      for (let i = 0; i < layer.count; i++) {
        const sprite = new Sprite(textures[cloudIndex % textures.length]);
        sprite.anchor.set(0.5);
        const scale = random(layer.width[0], layer.width[1]) / sprite.texture.width;
        sprite.scale.set(cloudIndex % 2 === 0 ? scale : -scale, scale);
        sprite.alpha = random(layer.opacity[0], layer.opacity[1]);
        const verticalPosition = Math.random();
        const verticalSpace = Math.max(0, area.height - sprite.height);
        sprite.position.set(
          area.x + ((i + random(0.1, 0.9)) * area.width) / layer.count,
          area.y + area.height - sprite.height * 0.5 - verticalPosition * verticalSpace,
        );
        this.addChild(sprite);
        this.clouds.push({ sprite, speed: layer.speed * random(0.9, 1.1), verticalPosition });
        cloudIndex++;
      }
    }
  }

  /** Adjust local bounds without recreating clouds. Oversized clouds extend above the area. */
  setArea(area: Rectangle): void {
    if (![area.x, area.y, area.width, area.height].every(Number.isFinite) || area.width <= 0 || area.height <= 0) {
      throw new Error('Clouds requires a finite area with positive width and height');
    }
    for (const { sprite, verticalPosition } of this.clouds) {
      const oldLeft = this.area.x - sprite.width * 0.5;
      const progress = (sprite.x - oldLeft) / (this.area.width + sprite.width);
      sprite.x = area.x - sprite.width * 0.5 + progress * (area.width + sprite.width);
      sprite.y = area.y + area.height - sprite.height * 0.5
        - verticalPosition * Math.max(0, area.height - sprite.height);
    }
    this.area.copyFrom(area);
  }

  /** Delta is in milliseconds. */
  update(delta: number): void {
    if (!this.visible) return;
    const seconds = Math.max(0, delta) * 0.001;
    for (const { sprite, speed } of this.clouds) {
      sprite.x += speed * this.speedMultiplier * this.direction * seconds;
      const left = this.area.x - sprite.width * 0.5;
      const span = this.area.width + sprite.width;
      if (sprite.x < left || sprite.x > left + span) {
        sprite.x = left + ((((sprite.x - left) % span) + span) % span);
      }
    }
  }

  /** Supplied textures remain owned by the host. */
  destroy(): void {
    this.clouds.length = 0;
    super.destroy({ children: true, texture: false, baseTexture: false });
  }
}

