// The hand: a skinned mesh with 25 joints, the WebXR "generic hand". Its joints come as a flat list,
// so they are first chained (wrist, knuckle, knuckle, tip) and then turned by the angles of a handshape.

import { Euler, Group, MathUtils, Matrix4, Object3D, Quaternion, SkinnedMesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import modelUrl from './assets/hand.glb?url';

/** Degrees. Bend at the knuckle, the middle joint and the end joint, then spread and twist at the knuckle. */
export type Finger = [knuckle: number, middle: number, end: number, spread?: number, twist?: number];

export interface Shape {
  /** Degrees. The base of the thumb: across the palm, forward out of the palm, twist. Then the bend of its two joints. */
  thumb: [across: number, forward: number, twist: number, knuckle: number, end: number];
  index: Finger;
  middle: Finger;
  ring: Finger;
  pinky: Finger;
  /** Degrees. The whole hand: tipped forward, turned about the upright, rolled in the picture. */
  turn?: [pitch: number, yaw: number, roll: number];
  /** Moves the whole hand, in hand lengths, so that a hand that points sideways or down stays in the middle. */
  shift?: [x: number, y: number];
}

export const FINGERS = ['index', 'middle', 'ring', 'pinky'] as const;

const CHAINS: Record<string, string[]> = {
  thumb: ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'],
  ...Object.fromEntries(
    FINGERS.map((finger) => [
      finger,
      ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'].map(
        (part) => `${finger}-finger-${part}`,
      ),
    ]),
  ),
};

/** The joints that a handshape turns, in the order of the quaternions of a pose. */
const POSED = [
  'thumb-metacarpal',
  'thumb-phalanx-proximal',
  'thumb-phalanx-distal',
  ...FINGERS.flatMap((finger) =>
    ['phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal'].map((part) => `${finger}-finger-${part}`),
  ),
];

/** The 21 points that hand tracking reports, as joints of this hand, in the same order. */
const LANDMARKS = [
  'wrist',
  ...CHAINS.thumb!,
  ...FINGERS.flatMap((finger) => CHAINS[finger]!.slice(1)),
];

/** A handshape as rotations: of the whole hand and of each posed joint. `shift` moves the whole hand. */
export interface Pose {
  turn: Quaternion;
  joints: Quaternion[];
  shift: Vector3;
}

/** The length of the hand, wrist to fingertip, in the units of the model. Shifts are given in hand lengths. */
const HAND = 0.177;

const rad = MathUtils.degToRad;
const euler = new Euler();
const turnOf = (x: number, y: number, z: number, target: Quaternion): Quaternion =>
  target.setFromEuler(euler.set(rad(x), rad(y), rad(z), 'YZX'));

export class Rig {
  /** Add this to the scene. The palm faces +Z, the fingers point to +Y, the thumb is on +X. */
  readonly root = new Group();
  /** Turns the whole hand about the middle of the palm. */
  private readonly turn = new Group();
  private readonly joints = new Map<string, Object3D>();
  private readonly rest = new Map<string, Quaternion>();
  mesh!: SkinnedMesh;

  static async load(): Promise<Rig> {
    const gltf = await new GLTFLoader().loadAsync(modelUrl);
    return new Rig(gltf.scene);
  }

  private constructor(model: Object3D) {
    model.updateMatrixWorld(true);
    model.traverse((node) => {
      if (node instanceof SkinnedMesh) this.mesh = node;
      if (node.name) this.joints.set(node.name, node);
    });
    const joint = (name: string): Object3D => {
      const found = this.joints.get(name);
      if (!found) throw new Error(`The hand model has no joint "${name}"`);
      return found;
    };

    // Chain the joints, keeping each where it is.
    const wrist = joint('wrist');
    for (const chain of Object.values(CHAINS)) {
      let parent = wrist;
      for (const name of chain) {
        parent.attach(joint(name));
        parent = joint(name);
      }
    }
    for (const name of POSED) this.rest.set(name, joint(name).quaternion.clone());

    // Stand the hand up: fingers to +Y, thumb side to +X, palm to +Z, the middle of the palm at the origin.
    const at = (name: string): Vector3 => joint(name).getWorldPosition(new Vector3());
    const up = at('middle-finger-tip').sub(at('wrist')).normalize();
    const side = at('index-finger-phalanx-proximal').sub(at('pinky-finger-phalanx-proximal')).normalize();
    const out = new Vector3().crossVectors(side, up).normalize();
    side.crossVectors(up, out);
    const upright = new Matrix4().makeBasis(side, up, out).invert();
    const holder = new Group();
    holder.quaternion.setFromRotationMatrix(upright);
    holder.position.copy(at('wrist').lerp(at('middle-finger-phalanx-proximal'), 0.9).applyMatrix4(upright).negate());
    holder.add(model);
    this.turn.add(holder);
    this.root.add(this.turn);
    this.mesh.frustumCulled = false;
  }

  /** The rotations that make `shape`. */
  pose(shape: Shape): Pose {
    const [pitch = 0, yaw = 0, roll = 0] = shape.turn ?? [];
    const [shiftX = 0, shiftY = 0] = shape.shift ?? [];
    const joints: Quaternion[] = [];
    const add = (name: string, x: number, y: number, z: number): void => {
      const rest = this.rest.get(name);
      if (rest) joints.push(rest.clone().multiply(turnOf(x, y, z, new Quaternion())));
    };
    const [across, forward, twist, knuckle, end] = shape.thumb;
    add('thumb-metacarpal', -across, forward, twist);
    add('thumb-phalanx-proximal', -knuckle, 0, 0);
    add('thumb-phalanx-distal', -end, 0, 0);
    for (const finger of FINGERS) {
      const [bend, middle, tip, spread = 0, fingerTwist = 0] = shape[finger];
      // Spread is away from the middle finger. For the middle finger itself it is toward the thumb.
      const outward = finger === 'ring' || finger === 'pinky' ? -spread : spread;
      add(`${finger}-finger-phalanx-proximal`, -bend, outward, fingerTwist);
      add(`${finger}-finger-phalanx-intermediate`, -middle, 0, 0);
      add(`${finger}-finger-phalanx-distal`, -tip, 0, 0);
    }
    return {
      turn: turnOf(pitch, yaw, roll, new Quaternion()),
      joints,
      shift: new Vector3(shiftX * HAND, shiftY * HAND, 0),
    };
  }

  /** Puts the hand in `pose`. */
  apply(pose: Pose): void {
    this.turn.quaternion.copy(pose.turn);
    this.turn.position.copy(pose.shift);
    POSED.forEach((name, index) => {
      const rotation = pose.joints[index];
      if (rotation) this.joints.get(name)?.quaternion.copy(rotation);
    });
  }

  /** The 21 tracked points of the hand as it is now, in the space of `root`. */
  landmarks(): Vector3[] {
    this.root.updateMatrixWorld(true);
    const inverse = new Matrix4().copy(this.root.matrixWorld).invert();
    return LANDMARKS.map((name) => this.joints.get(name)!.getWorldPosition(new Vector3()).applyMatrix4(inverse));
  }
}

export const copy = (pose: Pose): Pose => ({
  turn: pose.turn.clone(),
  joints: pose.joints.map((rotation) => rotation.clone()),
  shift: pose.shift.clone(),
});

/** Makes `into` the pose that is `amount` of the way from `from` to `to`. */
export function blend(from: Pose, to: Pose, amount: number, into: Pose): Pose {
  into.turn.slerpQuaternions(from.turn, to.turn, amount);
  into.shift.lerpVectors(from.shift, to.shift, amount);
  to.joints.forEach((rotation, index) => {
    const start = from.joints[index];
    const target = into.joints[index];
    if (start && target) target.slerpQuaternions(start, rotation, amount);
  });
  return into;
}
