// The stage: one lit hand that can be turned by dragging, and that moves from one pose to the next.

import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  MeshPhysicalMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { blend, copy, Rig, type Pose } from './rig';

const DISTANCE = 5.7;
const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export class HandScene {
  readonly canvas: HTMLCanvasElement;
  readonly rig: Rig;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(24, 1, 0.1, 50);

  /** Turns the hand in front of fixed lights, so that it is lit the same from every side. */
  private readonly orbit = new Group();
  /** How far the hand is turned, and how far it is going to be. */
  private yaw = 0;
  private pitch = 0;
  private yawGoal = 0;
  private pitchGoal = 0;

  private from?: Pose;
  private to?: Pose;
  private now?: Pose;
  private progress = 1;
  private seconds = 0.2;

  /** Where the hand is, and where it is going: a slide to the side for a double letter, the path of J and Z. */
  private readonly place = new Vector3();
  readonly placeGoal = new Vector3();

  private last = 0;
  private frame = 0;
  /** Set to true to mirror the hand, as a mirror would show the viewer's own right hand. */
  mirrored = false;
  /** Set to true to stop the slight sway that keeps the hand alive. */
  still = false;
  private clock = 0;

  static async create(container: HTMLElement): Promise<HandScene> {
    return new HandScene(container, await Rig.load());
  }

  private constructor(
    private readonly container: HTMLElement,
    rig: Rig,
  ) {
    this.rig = rig;
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.canvas = this.renderer.domElement;
    container.append(this.canvas);

    const environment = new PMREMGenerator(this.renderer);
    this.scene.environment = environment.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    environment.dispose();

    const key = new DirectionalLight(new Color('#fff0e0'), 2.6);
    key.position.set(-2.4, 3.2, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = key.shadow.camera.bottom = -1.8;
    key.shadow.camera.right = key.shadow.camera.top = 1.8;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 14;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.012;
    key.shadow.radius = 4;
    const rim = new DirectionalLight(new Color('#ffd9a0'), 2.2);
    rim.position.set(3.5, 2.5, -4.5);
    const back = new DirectionalLight(new Color('#9fd6c2'), 1.1);
    back.position.set(-4, -1, -3);
    this.scene.add(key, rim, back, new HemisphereLight(new Color('#fff4e6'), new Color('#1c3a30'), 0.55));

    rig.root.scale.setScalar(10);
    rig.mesh.castShadow = true;
    rig.mesh.receiveShadow = true;
    rig.mesh.material = this.skin();
    this.orbit.add(rig.root);
    this.scene.add(this.orbit);
    this.camera.position.set(0, 0, DISTANCE);

    new ResizeObserver(() => this.resize()).observe(container);
    this.resize();
    this.drag();
    this.frame = requestAnimationFrame(this.tick);
  }

  private skin(): MeshPhysicalMaterial {
    const skin = new MeshPhysicalMaterial({
      color: new Color('#c9906f'),
      roughness: 0.58,
      sheen: 0.5,
      sheenRoughness: 0.45,
      sheenColor: new Color('#ff9f85'),
      clearcoat: 0.12,
      clearcoatRoughness: 0.55,
      transparent: true,
    });
    // The model ends at the wrist. Let it fade out there instead of showing a cut.
    skin.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vWrist;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWrist = 1.0 - smoothstep(0.036, 0.074, position.y);');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vWrist;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vWrist;');
    };
    return skin;
  }

  /** Moves the hand to `pose` in `seconds`. */
  moveTo(pose: Pose, seconds = 0.2): void {
    if (!this.now || seconds <= 0) {
      this.now = copy(pose);
      this.progress = 1;
      this.rig.apply(this.now);
      return;
    }
    this.from = copy(this.now);
    this.to = pose;
    this.progress = 0;
    this.seconds = seconds;
  }

  /** Looks at the hand from the front (what a watcher sees) or from behind (what the signer sees). */
  look(side: 'watcher' | 'signer', jump = false): void {
    // Take the short way round from wherever the hand has been dragged to.
    const goal = side === 'watcher' ? 0 : Math.PI;
    this.yawGoal = goal + Math.round((this.yaw - goal) / (2 * Math.PI)) * 2 * Math.PI;
    this.pitchGoal = 0;
    if (jump) {
      this.yaw = this.yawGoal;
      this.pitch = 0;
    }
  }

  get side(): 'watcher' | 'signer' {
    return Math.cos(this.yawGoal) >= 0 ? 'watcher' : 'signer';
  }

  /** For tests and pictures: one frame, now. */
  renderNow(): void {
    this.update(1);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
  }

  private drag(): void {
    let held = false;
    let x = 0;
    let y = 0;
    this.canvas.addEventListener('pointerdown', (event) => {
      held = true;
      x = event.clientX;
      y = event.clientY;
      this.canvas.setPointerCapture(event.pointerId);
    });
    this.canvas.addEventListener('pointermove', (event) => {
      if (!held) return;
      this.yawGoal += (event.clientX - x) * 0.009;
      this.pitchGoal = MathUtils.clamp(this.pitchGoal + (event.clientY - y) * 0.006, -0.7, 0.7);
      x = event.clientX;
      y = event.clientY;
    });
    const release = (): void => void (held = false);
    this.canvas.addEventListener('dblclick', () => this.look(this.side));
    this.canvas.addEventListener('pointerup', release);
    this.canvas.addEventListener('pointercancel', release);
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (!width || !height) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    // Keep the whole hand in a narrow window: move back when the picture is taller than wide.
    this.camera.position.z = DISTANCE * Math.max(1, 0.9 / this.camera.aspect);
    this.camera.updateProjectionMatrix();
  }

  private update(dt: number): void {
    if (this.progress < 1 && this.from && this.to && this.now) {
      this.progress = Math.min(1, this.progress + dt / this.seconds);
      blend(this.from, this.to, ease(this.progress), this.now);
      this.rig.apply(this.now);
    }
    const follow = 1 - Math.exp(-dt * 14);
    this.yaw += (this.yawGoal - this.yaw) * follow;
    this.pitch += (this.pitchGoal - this.pitch) * follow;
    this.place.lerp(this.placeGoal, 1 - Math.exp(-dt * 18));
    this.rig.root.position.set(this.mirrored ? -this.place.x : this.place.x, this.place.y, this.place.z);
    this.rig.root.scale.set(this.mirrored ? -10 : 10, 10, 10);
    this.clock += dt;
    const sway = this.still ? 0 : 1;

    this.orbit.rotation.set(
      this.pitch + sway * 0.012 * Math.sin(this.clock * 0.9),
      this.yaw + sway * 0.02 * Math.sin(this.clock * 0.6),
      sway * 0.008 * Math.sin(this.clock * 0.75),
      'XYZ',
    );
  }

  private tick = (time: number): void => {
    const dt = Math.min(0.05, (time - this.last) / 1000 || 0);
    this.last = time;
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
    this.frame = requestAnimationFrame(this.tick);
  };
}
