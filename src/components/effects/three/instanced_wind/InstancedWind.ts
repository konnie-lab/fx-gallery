import { InstancedMesh, Material, MeshDepthMaterial, MeshDistanceMaterial, MeshLambertMaterial, MeshPhongMaterial, MeshStandardMaterial, RGBADepthPacking, Vector2 } from 'three';
import { windHeader, windNormal, windPosition } from './WindShader';

export type WindResponse = {
  strength?: number;
  swaySpeed?: number;
  stiffness?: number;
  baseY?: number;
  height?: number;
};
export type InstancedWindOptions = {
  direction?: Vector2;
  strength?: number;
  gustStrength?: number;
  waveSize?: number;
  travelSpeed?: number;
};

const attached = new WeakSet<InstancedMesh>();
type WindMaterial = MeshLambertMaterial | MeshPhongMaterial | MeshStandardMaterial;

/** A shared world-space XZ wind field. Mesh geometry and source materials remain host-owned. */
export class InstancedWind {
  readonly direction = new Vector2(1, 0.3).normalize();
  strength: number;
  gustStrength: number;
  waveSize: number;
  travelSpeed: number;
  readonly bindings = new Map<InstancedMesh, ReturnType<InstancedWind['bind']>>();
  readonly uniforms = {
    iwTime: { value: 0 }, iwStrength: { value: 1 }, iwGust: { value: 0.8 },
    iwWaveSize: { value: 5 }, iwTravelSpeed: { value: 0.3 }, iwDirection: { value: new Vector2() },
  };

  constructor(options: InstancedWindOptions = {}) {
    if (options.direction) this.direction.copy(options.direction);
    this.strength = options.strength ?? 1;
    this.gustStrength = options.gustStrength ?? 0.8;
    this.waveSize = options.waveSize ?? 5;
    this.travelSpeed = options.travelSpeed ?? 0.3;
    this.update(0);
  }

  attach(mesh: InstancedMesh, response: WindResponse = {}): void {
    if (attached.has(mesh)) throw new Error('This mesh already has InstancedWind attached');
    if (Array.isArray(mesh.material) || !['MeshLambertMaterial', 'MeshPhongMaterial', 'MeshStandardMaterial'].includes(mesh.material.type)) {
      throw new Error('InstancedWind requires a single MeshLambertMaterial, MeshPhongMaterial or MeshStandardMaterial');
    }
    if (mesh.material.onBeforeCompile !== Material.prototype.onBeforeCompile || mesh.customDepthMaterial || mesh.customDistanceMaterial) {
      throw new Error('InstancedWind requires unpatched materials and no custom shadow materials');
    }
    if (mesh.morphTexture || ('displacementMap' in mesh.material && mesh.material.displacementMap)) {
      throw new Error('Morph targets and displacement maps are not supported by InstancedWind');
    }
    const binding = this.bind(mesh, response);
    this.bindings.set(mesh, binding); attached.add(mesh);
  }

  setResponse(mesh: InstancedMesh, response: WindResponse): void {
    const binding = this.bindings.get(mesh);
    if (!binding) throw new Error('Mesh is not attached to this wind field');
    const values = binding.uniforms;
    if (response.strength !== undefined) values.iwResponse.value = Math.max(0, response.strength);
    if (response.swaySpeed !== undefined) values.iwSwaySpeed.value = Math.max(0, response.swaySpeed);
    if (response.stiffness !== undefined) values.iwStiffness.value = Math.max(1, response.stiffness);
    if (response.baseY !== undefined) values.iwBase.value = response.baseY;
    if (response.height !== undefined) values.iwHeight.value = Math.max(0.0001, response.height);
  }

  /** Delta is in milliseconds; update once per field, not once per attached mesh. */
  update(deltaMs: number): void {
    this.uniforms.iwTime.value += Math.max(0, deltaMs) * 0.001;
    this.uniforms.iwStrength.value = Math.max(0, this.strength);
    this.uniforms.iwGust.value = Math.max(0, this.gustStrength);
    this.uniforms.iwWaveSize.value = Math.max(0.001, this.waveSize);
    this.uniforms.iwTravelSpeed.value = Math.max(0, this.travelSpeed);
    this.uniforms.iwDirection.value.copy(this.direction).normalize();
  }

  detach(mesh: InstancedMesh): void {
    const binding = this.bindings.get(mesh);
    if (!binding) return;
    mesh.material = binding.original;
    mesh.customDepthMaterial = undefined; mesh.customDistanceMaterial = undefined;
    mesh.frustumCulled = binding.frustumCulled;
    binding.surface.dispose(); binding.depth.dispose(); binding.distance.dispose();
    this.bindings.delete(mesh); attached.delete(mesh);
  }

  destroy(): void { for (const mesh of this.bindings.keys()) this.detach(mesh); }

  bind(mesh: InstancedMesh, response: WindResponse) {
    mesh.geometry.computeBoundingBox();
    const bounds = mesh.geometry.boundingBox!;
    const height = response.height ?? bounds.max.y - bounds.min.y;
    if (!Number.isFinite(height) || height <= 0) throw new Error('Wind requires a positive geometry height');
    const original = mesh.material as WindMaterial;
    const surface = original.clone();
    const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    const distance = new MeshDistanceMaterial();
    const uniforms = {
      ...this.uniforms,
      iwResponse: { value: Math.max(0, response.strength ?? 0.2) },
      iwSwaySpeed: { value: Math.max(0, response.swaySpeed ?? 2) },
      iwStiffness: { value: Math.max(1, response.stiffness ?? 2) },
      iwBase: { value: response.baseY ?? bounds.min.y }, iwHeight: { value: height },
    };
    for (const material of [surface, depth, distance]) {
      material.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = windHeader + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', windPosition);
        if (material === surface) shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', windNormal);
      };
      material.customProgramCacheKey = () => `InstancedWind-v1-${material.type}`;
    }
    const frustumCulled = mesh.frustumCulled;
    // CPU bounds do not include shader deformation; preserve them and disable frustum culling while attached.
    mesh.frustumCulled = false;
    mesh.material = surface; mesh.customDepthMaterial = depth; mesh.customDistanceMaterial = distance;
    return { original, surface, depth, distance, uniforms, frustumCulled };
  }
}

