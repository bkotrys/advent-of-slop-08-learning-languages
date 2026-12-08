// Watches the visitor's hand through the camera and says which letters its shape is near.
// Tracking is MediaPipe's hand landmarker, run in the browser: no picture leaves the page.

import { HandLandmarker } from '@mediapipe/tasks-vision';
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url';
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url';
import modelAssetPath from './assets/hand_landmarker.task?url';
import { distances, headed, heading, tells, type Point, type Templates } from './match';
import templates from './templates.json';

/** Where the tracker and its model are served from. */
export const VISION = { wasmLoaderPath, wasmBinaryPath };
export const MODEL = modelAssetPath;

/** A distance at or under this is the letter. */
export const NEAR = 0.27;
/** A letter also has to be nearly as close as the closest one: the fists (A, E, M, N, S, T) lie near each other. */
const SLACK = 0.08;

export interface Sighting {
  /** The 21 points in the picture, 0 to 1, for drawing. */
  points: Point[];
  /** The distance to every letter. */
  far: Record<string, number>;
  /** Whether the way the hand points, and the way its fingertips lie, allow a letter. */
  fits: (letter: string) => boolean;
  /** The letter that the hand is most like, among those that fit. */
  like: string;
}

/** Whether a sighting counts as `letter`. J counts when its handshape, I, is made. */
export function shows(sighting: Sighting, letter: string): boolean {
  const key = letter === 'J' ? 'I' : letter;
  const far = sighting.far[key];
  if (far === undefined || !sighting.fits(key)) return false;
  return far <= NEAR && far <= (sighting.far[sighting.like] ?? 0) + SLACK;
}

/** How close a sighting is to `letter`, 0 (another shape) to 1 (this shape). */
export function closeness(sighting: Sighting, letter: string): number {
  const key = letter === 'J' ? 'I' : letter;
  const far = sighting.far[key] ?? 1;
  if (!sighting.fits(key)) return Math.min(0.3, Math.max(0, (0.5 - far) / 0.4) * 0.3);
  return Math.max(0, Math.min(1, (0.5 - far) / (0.5 - NEAR * 0.75)));
}

async function tracker(): Promise<HandLandmarker> {
  const options = { runningMode: 'VIDEO', numHands: 1 } as const;
  try {
    return await HandLandmarker.createFromOptions(VISION, { ...options, baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' } });
  } catch {
    return HandLandmarker.createFromOptions(VISION, { ...options, baseOptions: { modelAssetPath: MODEL, delegate: 'CPU' } });
  }
}

export class Watcher {
  /** Called for every frame: what was seen, or null when no hand is in the picture. */
  onSight?: (sighting: Sighting | null) => void;
  private frame = 0;
  private stopped = false;

  static async start(video: HTMLVideoElement): Promise<Watcher> {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
    });
    try {
      video.srcObject = stream;
      await video.play();
      return new Watcher(video, stream, await tracker());
    } catch (error) {
      for (const track of stream.getTracks()) track.stop();
      throw error;
    }
  }

  private constructor(
    private readonly video: HTMLVideoElement,
    private readonly stream: MediaStream,
    private readonly hands: HandLandmarker,
  ) {
    this.frame = requestAnimationFrame(this.look);
  }

  stop(): void {
    this.stopped = true;
    cancelAnimationFrame(this.frame);
    for (const track of this.stream.getTracks()) track.stop();
    this.video.srcObject = null;
    this.hands.close();
  }

  private seen = -1;

  private look = (): void => {
    if (this.stopped) return;
    this.frame = requestAnimationFrame(this.look);
    const { video } = this;
    // One reading for each new picture from the camera.
    if (video.readyState < 2 || video.currentTime === this.seen) return;
    this.seen = video.currentTime;
    const result = this.hands.detectForVideo(video, performance.now());
    const picture = result.landmarks[0];
    const world = result.worldLandmarks[0];
    if (!picture || !world) {
      this.onSight?.(null);
      return;
    }
    const points = picture.map((p): Point => [p.x, p.y, p.z]);
    const way = heading(points, video.videoWidth / (video.videoHeight || 1));
    const shape = world.map((p): Point => [p.x, p.y, p.z]);
    const tell = tells(shape);
    const fits = (letter: string): boolean => headed(letter, way) && tell(letter);
    const far = distances(shape, templates as Templates);
    let like = '';
    for (const [letter, value] of Object.entries(far)) {
      if (fits(letter) && value < (far[like] ?? Infinity)) like = letter;
    }
    this.onSight?.({ points, far, fits, like });
  };
}

/** The lines of a hand, as pairs of point numbers, for drawing what the camera tracks. */
export const BONES: [number, number][] = [
  ...[0, 1, 2, 3].map((i): [number, number] => [i, i + 1]),
  ...[5, 9, 13, 17].flatMap((base): [number, number][] => [
    [base, base + 1],
    [base + 1, base + 2],
    [base + 2, base + 3],
  ]),
  [0, 5],
  [5, 9],
  [9, 13],
  [13, 17],
  [0, 17],
];
