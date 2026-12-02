import { Container, SimplePlane, Texture } from 'pixi.js';

export type WavingFlagsOptions = {
  texture: Texture;
  mode: 'garland' | 'flag';
  strength?: number;
  speed?: number;
  phase?: number;
};

export class WavingFlags extends Container {
  strength: number;

  speed: number;

  phase: number;

  readonly mode: WavingFlagsOptions['mode'];

  readonly mesh: SimplePlane;

  readonly baseVertices: Float32Array;

  time = 0;

  constructor(options: WavingFlagsOptions) {
    super();
    if (!options.texture.valid) throw new Error('WavingFlags requires a loaded texture');
    this.mode = options.mode;
    this.strength = options.strength ?? 1;
    this.speed = options.speed ?? 1;
    this.phase = options.phase ?? 0;
    this.eventMode = 'none';
    this.mesh = new SimplePlane(options.texture, this.mode === 'garland' ? 17 : 9, this.mode === 'garland' ? 2 : 3);
    this.mesh.autoResize = false;
    this.addChild(this.mesh);
    this.baseVertices = new Float32Array(this.mesh.geometry.getBuffer('aVertexPosition').data);
    this.update(0);
  }

  /** Delta is in milliseconds. */
  update(delta: number): void {
    if (!this.visible) return;
    this.time += Math.max(0, delta) * 0.001 * this.speed;
    const buffer = this.mesh.geometry.getBuffer('aVertexPosition');
    const vertices = buffer.data;
    const { width, height } = this.mesh.texture;
    const flutter = this.time * 4.5 + this.phase;
    const gust = 0.7 + 0.3 * Math.sin(this.time * 1.1 + this.phase);
    const spread = 0.78 + 0.2 * Math.sin(this.time * 1.4 + this.phase);
    const sway = Math.sin(this.time * 1.3 + this.phase * 0.15) * 12;

    for (let index = 0; index < vertices.length; index += 2) {
      const baseX = this.baseVertices[index];
      const baseY = this.baseVertices[index + 1];
      const x = baseX / width;
      if (this.mode === 'garland') {
        const pinnedEnds = Math.sin(Math.PI * x);
        const ripple = Math.sin(this.time * 3 - x * 5 + this.phase) * 4;
        vertices[index] = baseX;
        vertices[index + 1] = baseY + (sway + ripple) * pinnedEnds * (width / 600) * this.strength;
      } else {
        const wave = Math.sin(flutter - x * 7);
        const ripple = Math.sin(flutter * 1.8 - x * 11 + (baseY / height) * 1.4) * 0.3;
        const compression = spread * (0.92 + 0.08 * Math.cos(flutter - x * 3));
        vertices[index] = baseX * (1 + (compression - 1) * this.strength);
        vertices[index + 1] = baseY
          + x * (7 + (1 - spread) * 12 + (wave + ripple) * 6 * gust) * (width / 64) * this.strength;
      }
    }
    buffer.update();
  }

  /** Supplied textures remain owned by the host. */
  destroy(): void {
    const { shader } = this.mesh;
    super.destroy({ children: true });
    shader.destroy();
  }
}

