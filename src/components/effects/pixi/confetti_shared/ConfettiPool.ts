import { Container, Sprite, type Texture } from 'pixi.js';

export const random = (min: number, max: number) => min + Math.random() * (max - min);
export const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

export class ConfettiPiece extends Sprite {
  vx = 0; vy = 0; age = 0; spin = 0; phase = 0; sway = 0;
  skewSpeed = 0; alphaSpeed = 0; glideDelay = 0;
}

// Confetti reuses sprites; textures remain owned by the caller.
export abstract class ConfettiPool extends Container {
  pieces: ConfettiPiece[];
  time = 0;
  remainder = 0;
  running = false;
  widthArea = 1120;
  heightArea = 680;

  constructor(readonly textures: Texture[], count: number) {
    super();
    if (!textures.length) throw new Error('Confetti requires at least one texture');
    this.pieces = Array.from({ length: count }, () => {
      const piece = new ConfettiPiece(textures[0]);
      piece.anchor.set(0.5); piece.visible = false; this.addChild(piece);
      return piece;
    });
  }
  setArea(width: number, height: number) { this.widthArea = width; this.heightArea = height; }
  play() { this.stop(); this.running = true; }
  stop() {
    this.running = false; this.time = 0; this.remainder = 0;
    this.pieces.forEach(piece => { piece.visible = false; });
  }
  spawn() {
    const piece = this.pieces.find(item => !item.visible);
    if (!piece) return;
    piece.texture = pick(this.textures); piece.visible = true; piece.age = 0;
    piece.alpha = 1; piece.rotation = 0; piece.skew.set(0); piece.tint = 0xffffff;
    return piece;
  }
  update(deltaMs: number) {
    if (!this.running || !this.visible || deltaMs <= 0) return;
    this.remainder += deltaMs;
    // Preserve the original 60 Hz motion without refresh-rate-dependent drift.
    const step = 1000 / 60;
    while (this.remainder + 1e-7 >= step) {
      this.tick(1 / 60); this.time += step; this.remainder -= step;
    }
  }
  abstract tick(dt: number): void;
  destroy() { this.stop(); super.destroy({ children: true }); this.pieces = []; }
}
