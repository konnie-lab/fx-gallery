import type { Texture } from 'pixi.js';
import { ConfettiPool, pick, random } from '../confetti_shared/ConfettiPool';

export class ConfettiSideCannons extends ConfettiPool {
  launch = 1;
  gravity = 1;
  spread = 1;
  size = 1;
  delay = 100;
  quantity = 90;
  emitted = [0, 0];
  nextEmission = [0, 100];

  constructor(textures: Texture[]) { super(textures, 300); }
  play() { super.play(); this.emitted = [0, 0]; this.nextEmission = [0, this.delay]; }
  tick(dt: number) {
    for (let side = 0; side < 2; side++) {
      while (this.emitted[side] < this.quantity && this.time >= this.nextEmission[side]) {
        const count = Math.min(6, this.quantity - this.emitted[side]);
        for (let i = 0; i < count; i++) this.emitPiece(side === 0 ? -1 : 1);
        this.emitted[side] += count; this.nextEmission[side] += 95;
      }
    }
    for (const p of this.pieces) {
      if (!p.visible) continue;
      p.age += dt;
      const glide = Math.max(0, Math.min((p.age - p.glideDelay) / 0.4, 1));
      p.vx *= Math.exp(-1.35 * glide * dt); p.vy *= Math.exp(-2.4 * glide * dt);
      p.vy += Math.max(360, Math.min(this.heightArea * 0.85, 620)) * this.gravity * dt;
      p.phase += p.sway * dt; p.x += (p.vx + Math.sin(p.phase) * 50) * dt;
      p.y += p.vy * dt; p.rotation += p.spin * dt;
      p.alpha = Math.max(0, 1 - Math.max(0, p.age - 2.5) * 1.5);
      if (p.alpha <= 0 || p.age >= 3.6) p.visible = false;
    }
  }
  emitPiece(side: number) {
    const p = this.spawn(); if (!p) return;
    const portrait = this.widthArea < this.heightArea;
    p.position.set(side * (this.widthArea / 2 + random(45, 75)), this.heightArea / 2 - random(this.heightArea * 0.06, this.heightArea * 0.16));
    const angle = -Math.PI / 2 - side * (portrait ? 0.12 : 0.22) + random(-1, 1) * (portrait ? 0.95 : 0.85) * this.spread;
    const diagonal = Math.hypot(this.widthArea, this.heightArea);
    const speed = random(Math.max(1100, Math.min(diagonal * 1.55, 1350)), Math.max(1450, Math.min(diagonal * 2, 1650))) * 0.9 * this.launch;
    p.vx = Math.cos(angle) * speed; p.vy = Math.sin(angle) * speed;
    p.scale.set(random(0.7, 1.2) * this.size); p.spin = random(-8, 8);
    p.phase = random(0, Math.PI * 2); p.sway = random(2, 5);
    p.glideDelay = (portrait ? 0.42 : 0.28) * random(0.82, 1.18);
    p.tint = pick([0xffffff, 0xff5a5a, 0x5aff7a, 0xffe14d, 0x5ab8ff]);
  }
}
