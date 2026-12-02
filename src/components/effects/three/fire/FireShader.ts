import {
  Blending,
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Texture,
  Vector3,
} from 'three';

const vertexShader = /* glsl */ `
  attribute vec3 particlePosition;
  attribute float particlePhase;
  attribute float particleSize;
  attribute float particleLife;
  attribute float particleDrift;

  uniform float time;
  uniform float life;
  uniform float rise;
  uniform float drift;
  uniform float growth;
  uniform float aspect;
  uniform float motionMode;

  varying vec2 vUv;
  varying float vAge;
  varying float vAlpha;

  float hash11(float value) {
    return fract(sin(value * 12.9898) * 43758.5453);
  }

  void main() {
    float cycleTime = time / (life * particleLife) + particlePhase;
    float cycleIndex = floor(cycleTime);
    float age = fract(cycleTime);
    float cycleDirection = hash11(cycleIndex + particlePhase * 97.13);
    float cycleEnergy = hash11(cycleIndex * 1.37 + particlePhase * 53.71);
    float cycleHeight = hash11(cycleIndex * 2.11 + particlePhase * 31.19);
    float angle = fract(particlePhase + cycleDirection) * 6.2831853;
    if (motionMode < 0.5) {
      age += sin(age * 3.1415926) * (cycleEnergy - 0.5) * 0.12;
    }
    float lateral = sin(age * 6.2831853 + angle * 2.0) * particleDrift * drift;

    vec3 center = particlePosition;
    float sizeCurve;

    if (motionMode > 0.5) {
      center.x += cos(angle) * lateral * age + sin(age * 4.5 + angle) * drift * 0.12 * age;
      center.z += sin(angle) * lateral * age + cos(age * 3.8 + angle) * drift * 0.09 * age;
      center.y += age * rise * (0.86 + cycleHeight * 0.28);
      sizeCurve = mix(1.0, growth, age);
      vAlpha = smoothstep(0.0, 0.12, age) * (1.0 - smoothstep(0.68, 1.0, age));
      if (motionMode > 1.5) {
        float burstGroup = floor(particlePhase * 3.0);
        float burstWave = sin(time * 2.4 + burstGroup * 2.0944);
        vAlpha *= smoothstep(0.05, 0.85, burstWave);
        if (motionMode > 2.5) {
          sizeCurve = 0.35 + sin(age * 3.1415926) * 0.85;
        }
      }
    } else {
      center.x += cos(angle) * lateral * 0.45;
      center.z += sin(angle) * lateral * 0.2;
      center.y += age * rise;
      sizeCurve = mix(0.76, 1.04, smoothstep(0.0, 0.24, age));
      sizeCurve *= mix(1.0, growth, smoothstep(0.48, 1.0, age));
      sizeCurve *= 0.88 + cycleHeight * 0.24;
      vAlpha = smoothstep(0.0, 0.18, age) * (1.0 - smoothstep(0.76, 1.0, age));
    }

    vec4 viewPosition = modelViewMatrix * vec4(center, 1.0);
    vec2 quadPosition = position.xy;
    if (motionMode < 0.5) {
      float flameHeight = uv.y;
      float flameTip = pow(flameHeight, 1.35);
      float energy = 0.72 + cycleEnergy * 0.56;
      float slowSpeed = 1.85 + cycleDirection * 0.7;
      float fastSpeed = 4.0 + cycleEnergy * 1.4;
      float slowWave = sin(time * slowSpeed + angle + flameHeight * (2.4 + cycleEnergy * 0.9)) * 0.13 * energy;
      float fastWave = sin(time * fastSpeed + angle * 1.7 + flameHeight * (4.8 + cycleDirection)) * 0.045;
      float gust = sin(time * (0.95 + cycleEnergy * 0.4) + angle * 0.7) * 0.065 * energy;
      quadPosition.x *=
        1.0 + sin(time * (3.2 + cycleDirection) + angle + flameHeight * 4.0) * flameHeight * 0.075;
      quadPosition.x += (slowWave + fastWave + gust) * flameTip;
      quadPosition.y += 0.5;
    }
    if ((motionMode > 0.5 && motionMode < 1.5) || motionMode > 2.5) {
      float rotationSpeed = motionMode > 2.5 ? 3.2 : 1.4;
      float rotation = angle + age * (particlePhase - 0.5) * rotationSpeed;
      float rotationSin = sin(rotation);
      float rotationCos = cos(rotation);
      quadPosition = mat2(rotationCos, -rotationSin, rotationSin, rotationCos) * quadPosition;
    }
    viewPosition.xy += quadPosition * particleSize * sizeCurve * vec2(aspect, 1.0);

    vUv = uv;
    vAge = age;
    gl_Position = projectionMatrix * viewPosition;
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D map;
  uniform vec3 startColor;
  uniform vec3 endColor;
  uniform float opacity;

  varying vec2 vUv;
  varying float vAge;
  varying float vAlpha;

  void main() {
    vec4 textureColor = texture2D(map, vUv);
    float alpha = textureColor.a * vAlpha * opacity;
    if (alpha < 0.01) discard;

    vec3 color = textureColor.rgb * mix(startColor, endColor, smoothstep(0.08, 1.0, vAge));
    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export type FireAnchor = {
  position: Vector3;
  size: number;
};

type LayerOptions = {
  particlesPerAnchor: number;
  size: [number, number];
  spread: number;
  startY: number;
  life: number;
  rise: number;
  drift: number;
  growth: number;
  aspect: number;
  startColor: string;
  endColor: string;
  opacity: number;
  blending: Blending;
  renderOrder: number;
  motion: 'flame' | 'smoke' | 'spark' | 'diamond';
  verticalJitter?: number;
  lifeVariation?: [number, number];
};

type ParticleLayer = {
  geometry: InstancedBufferGeometry;
  material: ShaderMaterial;
};

export class FireShader extends Object3D {
  particleLayers: ParticleLayer[] = [];

  time = { value: 0 };

  randomSeed = 73;

  addLayer(map: Texture, anchors: FireAnchor[], options: LayerOptions): void {
    const count = anchors.length * options.particlesPerAnchor;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);
    const lives = new Float32Array(count);
    const drifts = new Float32Array(count);
    const lifeVariation = options.lifeVariation ?? [0.82, 1.18];
    let index = 0;

    for (const anchor of anchors) {
      for (let i = 0; i < options.particlesPerAnchor; i++) {
        const angle = this.random(0, Math.PI * 2);
        const radius = Math.sqrt(this.random(0, 1)) * options.spread * anchor.size;
        positions[index * 3] = anchor.position.x + Math.cos(angle) * radius;
        const verticalJitter = options.verticalJitter ?? 0.08;
        positions[index * 3 + 1] = anchor.position.y
          + options.startY * anchor.size + this.random(0, verticalJitter) * anchor.size;
        positions[index * 3 + 2] = anchor.position.z + Math.sin(angle) * radius;
        phases[index] = this.random(0, 1);
        sizes[index] = anchor.size * this.random(options.size[0], options.size[1]);
        lives[index] = this.random(lifeVariation[0], lifeVariation[1]);
        drifts[index] = this.random(0.7, 1.25);
        index++;
      }
    }

    const flameSegments = options.motion === 'flame' ? 6 : 1;
    const baseGeometry = new PlaneGeometry(1, 1, 1, flameSegments);
    const geometry = new InstancedBufferGeometry();
    geometry.setIndex(baseGeometry.index);
    for (const [name, attribute] of Object.entries(baseGeometry.attributes)) {
      geometry.setAttribute(name, attribute);
    }
    baseGeometry.dispose();
    geometry.instanceCount = count;
    geometry.setAttribute('particlePosition', new InstancedBufferAttribute(positions, 3));
    geometry.setAttribute('particlePhase', new InstancedBufferAttribute(phases, 1));
    geometry.setAttribute('particleSize', new InstancedBufferAttribute(sizes, 1));
    geometry.setAttribute('particleLife', new InstancedBufferAttribute(lives, 1));
    geometry.setAttribute('particleDrift', new InstancedBufferAttribute(drifts, 1));

    const averageSize = anchors.reduce((sum, anchor) => sum + anchor.size, 0) / anchors.length;
    const motionMode = {
      flame: 0, smoke: 1, spark: 2, diamond: 3,
    }[options.motion];
    const material = new ShaderMaterial({
      uniforms: {
        time: this.time,
        map: { value: map },
        life: { value: options.life },
        rise: { value: options.rise * averageSize },
        drift: { value: options.drift * averageSize },
        growth: { value: options.growth },
        aspect: { value: options.aspect },
        motionMode: { value: motionMode },
        startColor: { value: new Color(options.startColor) },
        endColor: { value: new Color(options.endColor) },
        opacity: { value: options.opacity },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      blending: options.blending,
      toneMapped: true,
    });

    const mesh = new Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = options.renderOrder;
    this.add(mesh);
    this.particleLayers.push({ geometry, material });
  }

  update(delta: number, animationSpeed: number): void {
    this.time.value += Math.max(0, Math.min(delta, 50)) * 0.001 * animationSpeed;
  }

  destroy(): void {
    for (const layer of this.particleLayers) {
      layer.geometry.dispose();
      layer.material.dispose();
    }
    this.particleLayers.length = 0;
    this.clear();
  }

  random(min: number, max: number): number {
    this.randomSeed = (this.randomSeed * 16807) % 2147483647;
    return min + (this.randomSeed / 2147483647) * (max - min);
  }
}
