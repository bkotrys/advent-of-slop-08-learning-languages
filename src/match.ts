// Compares a tracked hand with the handshapes. A hand is 21 points: the wrist, then four points along
// the thumb and along each finger. The points are measured in a frame fixed to the palm and scaled to it,
// so that where the hand is, how big it is and how it is turned do not count: only its shape does.

export type Point = [number, number, number];

const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Point, b: Point): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Point): Point => {
  const length = Math.hypot(...a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};

const WRIST = 0;
const INDEX_KNUCKLE = 5;
const MIDDLE_KNUCKLE = 9;
const PINKY_KNUCKLE = 17;

/** The shape of a hand: 20 points (the wrist is the origin) as 60 numbers, in palm lengths. */
export function features(points: Point[]): number[] {
  const wrist = points[WRIST]!;
  const toMiddle = sub(points[MIDDLE_KNUCKLE]!, wrist);
  const scale = Math.hypot(...toMiddle) || 1;
  const up = unit(toMiddle);
  const out = unit(cross(sub(points[INDEX_KNUCKLE]!, points[PINKY_KNUCKLE]!), up));
  const side = cross(up, out);
  return points.slice(1).flatMap((point) => {
    const from = sub(point, wrist);
    return [dot(from, side) / scale, dot(from, up) / scale, dot(from, out) / scale];
  });
}

/** How much each point counts: fingertips and the thumb most, the knuckles (which set the frame) least. */
const WEIGHTS = [0.6, 1.2, 1.5, 1.8, ...[0, 1, 2, 3].flatMap(() => [0.2, 1, 1.2, 1.5])];
const TOTAL = WEIGHTS.reduce((sum, weight) => sum + weight, 0);
/** Depth is the least sure part of what a camera sees, so it counts for less. */
const DEPTH = 0.6;

/** How far apart two shapes are. About 0.1 is the same shape, 0.3 and more is another one. */
export function distance(a: number[], b: number[]): number {
  let sum = 0;
  for (let point = 0; point < 20; point++) {
    const dx = a[point * 3]! - b[point * 3]!;
    const dy = a[point * 3 + 1]! - b[point * 3 + 1]!;
    const dz = (a[point * 3 + 2]! - b[point * 3 + 2]!) * DEPTH;
    sum += WEIGHTS[point]! * (dx * dx + dy * dy + dz * dz);
  }
  return Math.sqrt(sum / TOTAL);
}

/** Which way the hand points in the picture: fingers up, to a side, or down. */
export type Heading = 'up' | 'side' | 'down';

/** `points` are in picture coordinates: x to the right, y down. */
export function heading(points: Point[], aspect = 1): Heading {
  const x = (points[MIDDLE_KNUCKLE]![0] - points[WRIST]![0]) * aspect;
  const y = points[WRIST]![1] - points[MIDDLE_KNUCKLE]![1];
  const fromUp = (Math.atan2(Math.abs(x), y) * 180) / Math.PI;
  return fromUp < 55 ? 'up' : fromUp > 125 ? 'down' : 'side';
}

/** The headings in which each letter is made. Most letters are made with the fingers up. */
const HEADINGS: Record<string, Heading[]> = { G: ['side'], H: ['side'], P: ['side', 'down'], Q: ['down', 'side'] };
export const headed = (letter: string, way: Heading): boolean => (HEADINGS[letter] ?? ['up']).includes(way);

/**
 * The two-finger letters differ in how the index and middle fingertips lie to each other, which the distance
 * weighs too little. `apart` is how far the index fingertip is to the thumb side of the middle fingertip, and
 * `above` is how far above it, in palm lengths. Measured on photos of real hands and on the 3D hand:
 * U and H 0.10 to 0.18 apart, V 0.49 to 0.56, R -0.06 to -0.16 (the fingers are crossed). K has the index
 * fingertip 0.15 to 0.24 above the middle one, and the others have it 0.06 to 0.16 below.
 */
const TELLS: Record<string, (apart: number, above: number) => boolean> = {
  U: (apart, above) => apart >= 0.03 && apart < 0.34 && above < 0.05,
  H: (apart, above) => apart >= 0.03 && apart < 0.34 && above < 0.05,
  V: (apart, above) => apart >= 0.34 && above < 0.05,
  R: (apart, above) => apart < 0.03 && above < 0.05,
  K: (_apart, above) => above >= 0.05,
  // In D the middle finger is curled down to the thumb, so its tip is far below the index fingertip.
  D: (_apart, above) => above >= 0.4,
};
const INDEX_TIP = (8 - 1) * 3;
const MIDDLE_TIP = (12 - 1) * 3;

/** Says, for a tracked hand, which letters its fingertips allow. The side to side axis of the palm is the same for a left and a right hand. */
export function tells(world: Point[]): (letter: string) => boolean {
  const shape = features(world);
  const apart = shape[INDEX_TIP]! - shape[MIDDLE_TIP]!;
  const above = shape[INDEX_TIP + 1]! - shape[MIDDLE_TIP + 1]!;
  return (letter) => TELLS[letter]?.(apart, above) ?? true;
}

export type Templates = Record<string, number[][]>;

/**
 * The distance from a tracked hand to every letter. A left hand, or a right hand that the tracker took for
 * a left one, is the mirror image, so the hand is also tried mirrored and the nearer one counts.
 */
export function distances(world: Point[], templates: Templates): Record<string, number> {
  const shape = features(world);
  const mirrored = features(world.map(([x, y, z]) => [-x, y, z]));
  const result: Record<string, number> = {};
  for (const [letter, examples] of Object.entries(templates)) {
    let nearest = Infinity;
    for (const example of examples) nearest = Math.min(nearest, distance(shape, example), distance(mirrored, example));
    result[letter] = nearest;
  }
  return result;
}
