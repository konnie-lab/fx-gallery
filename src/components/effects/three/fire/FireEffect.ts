import {
  AdditiveBlending,
  CanvasTexture,
  NormalBlending,
  Object3D,
  PointLight,
  SRGBColorSpace,
  Texture,
  Vector3,
} from 'three';
import { FireShader } from './FireShader';
import type { FireAnchor } from './FireShader';

export type { FireAnchor } from './FireShader';

export type FireEffectOptions = {
  /** Fixed positions and positive sizes in the effect's local coordinate space. */
  anchors: FireAnchor[];
  sparkTexture: Texture;
  /** Required unless smoke is false. Textures remain owned by the caller. */
  smokeTexture?: Texture;
  smoke?: boolean;
  animationSpeed?: number;
};

/** Continuous fire with sparks, optional smoke and a flickering point light. */
export class FireEffect extends Object3D {
  animationSpeed: number;

  shader: FireShader;

  flameTexture: CanvasTexture;

  diamondSparkTexture: CanvasTexture;

  light: PointLight;

  constructor(options: FireEffectOptions) {
    super();
    const {
      anchors, sparkTexture, smokeTexture, smoke = true,
    } = options;
    if (!anchors.length || anchors.some((anchor) => !Number.isFinite(anchor.size) || anchor.size <= 0)) {
      throw new Error('FireEffect requires at least one anchor with a positive finite size');
    }
    if (smoke && !smokeTexture) throw new Error('FireEffect requires smokeTexture when smoke is enabled');
    this.animationSpeed = options.animationSpeed ?? 1.5;
    const averageSize = anchors.reduce((sum, anchor) => sum + anchor.size, 0) / anchors.length;
    this.flameTexture = this.createFlameTexture();
    this.diamondSparkTexture = this.createDiamondSparkTexture();
    this.shader = new FireShader();
    this.add(this.shader);

    this.shader.addLayer(this.flameTexture, anchors, {
      particlesPerAnchor: 5,
      size: [1.15, 1.65],
      spread: 0.22,
      startY: -0.13,
      life: 1.65,
      rise: 0.48,
      drift: 0.07,
      growth: 0.38,
      aspect: 0.48,
      startColor: '#ffb52f',
      endColor: '#d72d06',
      opacity: 0.9,
      blending: AdditiveBlending,
      renderOrder: 11,
      motion: 'flame',
      verticalJitter: 0.08,
      lifeVariation: [0.72, 1.32],
    });

    this.shader.addLayer(this.flameTexture, anchors, {
      particlesPerAnchor: 3,
      size: [0.65, 0.95],
      spread: 0.14,
      startY: -0.1,
      life: 1.35,
      rise: 0.4,
      drift: 0.045,
      growth: 0.32,
      aspect: 0.45,
      startColor: '#fffbd0',
      endColor: '#ff7a16',
      opacity: 0.96,
      blending: AdditiveBlending,
      renderOrder: 12,
      motion: 'flame',
      verticalJitter: 0.08,
      lifeVariation: [0.72, 1.32],
    });

    if (smoke && smokeTexture) {
      this.shader.addLayer(smokeTexture, anchors, {
        particlesPerAnchor: 6,
        size: [0.48, 0.72],
        spread: 0.28,
        startY: 0.32,
        life: 4,
        rise: 2.8,
        drift: 0.26,
        growth: 2,
        aspect: 1,
        startColor: '#574640',
        endColor: '#1c1919',
        opacity: 0.28,
        blending: NormalBlending,
        renderOrder: 9,
        motion: 'smoke',
      });
    }

    this.shader.addLayer(sparkTexture, anchors, {
      particlesPerAnchor: 6,
      size: [0.025, 0.055],
      spread: 0.2,
      startY: 0.08,
      life: 1.8,
      rise: 2.8,
      drift: 0.18,
      growth: 0.08,
      aspect: 0.22,
      startColor: '#ffd679',
      endColor: '#ff3d08',
      opacity: 0.45,
      blending: AdditiveBlending,
      renderOrder: 13,
      motion: 'spark',
    });

    this.shader.addLayer(this.diamondSparkTexture, anchors, {
      particlesPerAnchor: 5,
      size: [0.09, 0.16],
      spread: 0.28,
      startY: 0.12,
      life: 1.65,
      rise: 2.65,
      drift: 0.32,
      growth: 0.2,
      aspect: 0.8,
      startColor: '#ff9a28',
      endColor: '#d91c04',
      opacity: 0.9,
      blending: AdditiveBlending,
      renderOrder: 14,
      motion: 'diamond',
    });

    const center = anchors
      .reduce((sum, anchor) => sum.add(anchor.position), new Vector3())
      .multiplyScalar(1 / anchors.length);
    this.light = new PointLight('#ff6a1e', 1.8, averageSize * 7, 1.7);
    this.light.position.copy(center);
    this.light.position.y += averageSize * 0.45;
    this.light.castShadow = false;
    this.add(this.light);
  }

  /** Advance from the host update loop; delta is in milliseconds. */
  update(delta: number): void {
    if (!this.visible) return;
    this.shader.update(delta, this.animationSpeed);
    const time = this.shader.time.value;
    const flicker = 0.92 + Math.sin(time * 6.2) * Math.sin(time * 8.1) * 0.08;
    this.light.intensity = 1.8 * flicker;
  }

  /** Detach and release owned GPU resources. Supplied textures are not disposed. */
  destroy(): void {
    this.removeFromParent();
    this.shader.destroy();
    this.flameTexture.dispose();
    this.diamondSparkTexture.dispose();
    this.light.dispose();
    this.clear();
  }

  createFlameTexture(): CanvasTexture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Unable to create flame texture');

    const center = size / 2;
    context.beginPath();
    context.moveTo(center, size * 0.05);
    context.bezierCurveTo(size * 0.78, size * 0.38, size * 0.7, size * 0.98, center, size * 0.98);
    context.bezierCurveTo(size * 0.3, size * 0.98, size * 0.22, size * 0.38, center, size * 0.05);
    context.closePath();

    const gradient = context.createLinearGradient(0, size * 0.98, 0, size * 0.05);
    gradient.addColorStop(0, 'rgba(255,255,255,0.55)');
    gradient.addColorStop(0.32, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.75, 'rgba(255,255,255,0.6)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.shadowColor = 'rgba(255,255,255,0.55)';
    context.shadowBlur = 9;
    context.fill();

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }

  createDiamondSparkTexture(): CanvasTexture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Unable to create diamond spark texture');

    const center = size / 2;
    context.shadowColor = 'rgba(255,255,255,0.8)';
    context.shadowBlur = 14;
    context.beginPath();
    context.moveTo(center, size * 0.04);
    context.lineTo(size * 0.78, center);
    context.lineTo(center, size * 0.96);
    context.lineTo(size * 0.22, center);
    context.closePath();

    const gradient = context.createRadialGradient(center, center, 0, center, center, size * 0.46);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.38, 'rgba(255,255,255,0.95)');
    gradient.addColorStop(0.76, 'rgba(255,255,255,0.55)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fill();

    context.shadowBlur = 0;
    context.fillStyle = 'rgba(255,255,255,0.9)';
    context.beginPath();
    context.moveTo(center, size * 0.22);
    context.lineTo(size * 0.61, center);
    context.lineTo(center, size * 0.78);
    context.lineTo(size * 0.39, center);
    context.closePath();
    context.fill();

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }
}

