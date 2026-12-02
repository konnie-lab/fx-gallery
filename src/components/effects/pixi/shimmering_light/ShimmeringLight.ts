import type { IArrayBuffer } from 'pixi.js';
import {
  BLEND_MODES, Color, Mesh, MeshGeometry, MeshMaterial, Program, Texture,
} from 'pixi.js';

const vertex = `
  attribute vec2 aVertexPosition;
  attribute vec2 aTextureCoord;
  uniform mat3 projectionMatrix;
  uniform mat3 translationMatrix;
  varying vec2 vUv;

  void main() {
    vUv = aTextureCoord;
    gl_Position = vec4((projectionMatrix * translationMatrix * vec3(aVertexPosition, 1.0)).xy, 0.0, 1.0);
  }
`;

const fragment = `
  varying vec2 vUv;
  uniform sampler2D uSampler;
  uniform vec4 uColor;
  uniform float uTime;
  uniform float uPhase;
  uniform float uStretch;
  uniform float uShimmer;
  uniform float uExtent;
  uniform float uHaloSize;
  uniform float uHaloBrightness;
  uniform vec3 uHaloColor;

  vec2 rotate(vec2 point, float angle) {
    float c = cos(angle);
    float s = sin(angle);
    return mat2(c, -s, s, c) * point;
  }

  vec4 rays(vec2 point, float phase) {
    float radius = length(point);
    float angle = atan(point.y, point.x + 0.00001);
    float time = uTime + phase;
    float outer = smoothstep(0.025, 0.12, radius);
    float stretch = 1.0 + uStretch * (
      0.6 * sin(time * 1.1 + angle * 2.0 + phase)
      + 0.4 * sin(time * 1.7 - angle * 3.0)
    );
    float twist = 0.035 * sin(time * 0.6 + angle * 2.0) * outer;
    // Keep the luminous core fixed; deform only the rays around it.
    vec2 uv = rotate(point, twist) / mix(1.0, stretch, outer) + 0.5;
    float edge = 1.0 - smoothstep(0.48, 0.5, max(abs(uv.x - 0.5), abs(uv.y - 0.5)));
    float brightness = mix(1.0, 0.7 + 0.3 * sin(time * 1.8 + angle * 3.0), outer);
    return texture2D(uSampler, clamp(uv, 0.0, 1.0)) * edge * brightness;
  }

  void main() {
    // Extra room lets long rays extend without hitting the mesh edges.
    vec2 point = (vUv - 0.5) * uExtent;
    float radius = length(point);
    float angle = atan(point.y, point.x + 0.00001);
    vec4 mainLight = rays(point, uPhase);

    float turn = 0.35 + 0.2 * sin(uTime * 0.32 + uPhase);
    vec4 extraLight = rays(rotate(point, turn) / 0.9, uPhase + 2.4);
    float glint = pow(0.5 + 0.5 * sin(uTime * 2.1 - angle * 3.0 + uPhase), 3.0);
    extraLight *= uShimmer * glint * smoothstep(0.025, 0.1, radius);
    float haloRadius = radius * 2.0 / max(uHaloSize, 0.0001);
    float glow = exp(-5.0 * haloRadius * haloRadius) * (1.0 - smoothstep(0.7, 1.0, haloRadius)) * uHaloBrightness;
    gl_FragColor = (mainLight + extraLight + vec4(uHaloColor * glow, glow)) * uColor;
  }
`;

export type ShimmeringLightOptions = {
  texture: Texture;
  size?: number;
  speed?: number;
  phase?: number;
  stretch?: number;
  shimmer?: number;
  halo?: boolean;
  haloSize?: number;
  haloBrightness?: number;
  haloColor?: number;
};

export class ShimmeringLight extends Mesh<MeshMaterial> {
  speed: number;

  phase: number;

  stretch: number;

  shimmer: number;

  halo: boolean;

  haloSize: number;

  haloBrightness: number;

  haloColor: number;

  readonly lightSize: number;

  renderExtent = 1.6;

  time = 0;

  constructor(options: ShimmeringLightOptions) {
    if (!options.texture.valid) throw new Error('ShimmeringLight requires a loaded texture');
    const extent = (options.size ?? 118) * 0.8;
    // Pixi 7 types use ArrayBuffer for typed arrays; newer TypeScript distinguishes them.
    const geometry = new MeshGeometry(
      new Float32Array([-extent, -extent, extent, -extent, extent, extent, -extent, extent]) as unknown as IArrayBuffer,
      new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]) as unknown as IArrayBuffer,
      new Uint16Array([0, 1, 2, 0, 2, 3]) as unknown as IArrayBuffer,
    );
    const material = new MeshMaterial(options.texture, {
      program: Program.from(vertex, fragment),
      uniforms: {
        uTime: 0,
        uPhase: 0,
        uStretch: 0,
        uShimmer: 0,
        uExtent: 1.6,
        uHaloSize: 1.4,
        uHaloBrightness: 0,
        uHaloColor: [1, 1, 1],
      },
    });
    super(geometry, material);
    this.lightSize = options.size ?? 118;
    this.halo = options.halo ?? false;
    this.haloSize = options.haloSize ?? 1.4;
    this.haloBrightness = options.haloBrightness ?? 0.35;
    this.haloColor = options.haloColor ?? 0xffffff;
    this.speed = options.speed ?? 1.4;
    this.phase = options.phase ?? 0;
    this.stretch = options.stretch ?? 0.3;
    this.shimmer = options.shimmer ?? 0.5;
    this.blendMode = BLEND_MODES.ADD;
    this.eventMode = 'none';
    this.update(0);
  }

  /** Delta is in milliseconds; update(0) applies settings without advancing time. */
  update(deltaMs: number): void {
    if (!this.visible) return;
    this.time += Math.max(0, deltaMs) * 0.001 * Math.max(0, this.speed);
    const extent = Math.max(1.6, this.halo ? this.haloSize : 0);
    if (extent !== this.renderExtent) {
      const half = this.lightSize * extent * 0.5;
      this.geometry.getBuffer('aVertexPosition').update(
        new Float32Array([-half, -half, half, -half, half, half, -half, half]) as unknown as IArrayBuffer,
      );
      this.renderExtent = extent;
    }
    const { uniforms } = this.material;
    uniforms.uExtent = extent;
    uniforms.uHaloSize = Math.max(0, this.haloSize);
    uniforms.uHaloBrightness = this.halo && this.haloSize > 0 ? Math.max(0, this.haloBrightness) : 0;
    Color.shared.setValue(this.haloColor).toRgbArray(uniforms.uHaloColor);
    uniforms.uTime = this.time;
    uniforms.uPhase = this.phase;
    uniforms.uStretch = Math.max(0, Math.min(0.5, this.stretch));
    uniforms.uShimmer = Math.max(0, this.shimmer);
  }

  destroy(): void {
    const { material } = this;
    super.destroy();
    material.destroy();
  }
}
