import { AmbientLight, Color, CylinderGeometry, Mesh, MeshStandardMaterial, OrthographicCamera, Scene, SRGBColorSpace, TextureLoader, WebGLRenderer, type Texture } from 'three';
import wheatUrl from '../../../assets/images/instanced_wind/wheat-palette.png';
import treeUrl from '../../../assets/images/instanced_wind/tree-base-color.webp';
import smokeUrl from '../../../assets/images/fire/smoke_particle_texture.webp';
import sparkUrl from '../../../assets/images/fire/flare_particle.webp';

export class ThreeStage {
  readonly scene = new Scene();
  readonly camera = new OrthographicCamera(-4.4, 4.4, 4.4, -4.4, 0.1, 100);
  readonly renderer = new WebGLRenderer({ antialias: true, alpha: false });
  readonly textures: { spark: Texture; smoke: Texture; wheat: Texture; tree: Texture };
  private platform = new Mesh(new CylinderGeometry(3.25, 3.35, 0.25, 64), new MeshStandardMaterial({ color: '#454b55', roughness: 0.9 }));
  private width = 1;
  private height = 1;

  static async create() {
    const loader = new TextureLoader();
    const [spark, smoke, wheat, tree] = await Promise.all([loader.loadAsync(sparkUrl), loader.loadAsync(smokeUrl), loader.loadAsync(wheatUrl), loader.loadAsync(treeUrl)]);
    for (const texture of [wheat, tree]) { texture.flipY = false; texture.colorSpace = SRGBColorSpace; }
    return new ThreeStage({ spark, smoke, wheat, tree });
  }

  private constructor(textures: ThreeStage['textures']) {
    this.textures = textures;
    this.scene.background = new Color('#303b47');
    this.camera.position.set(5, 4.5, 10);
    this.camera.lookAt(0, 1.3, 0);
    this.scene.add(new AmbientLight('#cad8ed', 1.8));
    this.platform.position.y = -0.22;
    this.scene.add(this.platform);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.domElement.setAttribute('aria-label', 'Three.js scene');
  }

  resize(width: number, height: number, zoom = 1) {
    this.width = width; this.height = height;
    this.renderer.setSize(width, height);
    this.setZoom(zoom);
  }

  setZoom(zoom: number) {
    const aspect = this.width / this.height;
    const distance = (aspect > 1 ? 4.4 : 6.6) / zoom;
    this.camera.left = -distance * aspect;
    this.camera.right = distance * aspect;
    this.camera.top = distance;
    this.camera.bottom = -distance;
    this.camera.updateProjectionMatrix();
  }

  render() { this.renderer.render(this.scene, this.camera); }
  get canvas() { return this.renderer.domElement; }
  destroy() {
    this.platform.geometry.dispose(); this.platform.material.dispose();
    Object.values(this.textures).forEach(texture => texture.dispose());
    this.renderer.dispose(); this.canvas.remove();
  }
}
