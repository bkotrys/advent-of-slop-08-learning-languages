// A bench for tuning handshapes and for making the stored shapes of the camera check (src/templates.json).
// Open lab.html on the dev server and call window.lab from the console or from a script.
// Not part of the published page.
import { HandLandmarker } from '@mediapipe/tasks-vision';
import { MODEL, VISION } from './camera';
import { features, type Point } from './match';
import type { Shape } from './rig';
import { HandScene } from './scene';
import { REST, SHAPES } from './shapes';

const stage = document.querySelector<HTMLElement>('#stage');
if (!stage) throw new Error('no stage');
const scene = await HandScene.create(stage);
scene.dispose();

const tracker = await HandLandmarker.createFromOptions(
  VISION,
  { baseOptions: { modelAssetPath: MODEL, delegate: 'CPU' }, runningMode: 'IMAGE', numHands: 1, minHandDetectionConfidence: 0.3, minHandPresenceConfidence: 0.3 },
);

Object.assign(window, {
  lab: {
    shapes: { ...SHAPES, rest: REST },
    /**
     * The shape of every letter as the tracker sees it: the 3D hand tracked from a few sides, because the
     * tracker reads a shape a little differently from each. `extra` adds pictures of real hands.
     */
    async templates(extra: Record<string, string> = {}): Promise<Record<string, number[][]>> {
      const round = (shape: number[]): number[] => shape.map((value) => Math.round(value * 1000) / 1000);
      const sides = [[0, 0], [-22, 0], [22, 0], [0, 18], [0, -18], [-15, 12], [15, -12]];
      const found: Record<string, number[][]> = {};
      const track = async (url: string): Promise<number[] | undefined> => {
        const image = new Image();
        image.src = url;
        await image.decode();
        const world = tracker.detect(image).worldLandmarks[0];
        return world && round(features(world.map((p): Point => [p.x, p.y, p.z])));
      };
      for (const [letter, shape] of Object.entries(SHAPES)) {
        if (letter === 'J') continue; // J is I that moves.
        const examples: number[][] = [];
        for (const [yaw = 0, pitch = 0] of sides) {
          scene.moveTo(scene.rig.pose(shape), 0);
          const turned = { yaw: (yaw * Math.PI) / 180, pitch: (pitch * Math.PI) / 180 };
          Object.assign(scene, turned, { yawGoal: turned.yaw, pitchGoal: turned.pitch });
          // Stand back: the tracker needs room around the hand.
          (scene as unknown as { camera: { position: { z: number } } }).camera.position.z = 8;
          scene.renderNow();
          const seen = await track(scene.canvas.toDataURL('image/jpeg', 0.9));
          if (seen) examples.push(seen);
        }
        const real = extra[letter] && (await track(extra[letter]));
        if (real) examples.push(real);
        if (examples.length === 0) examples.push(round(features(scene.rig.landmarks().map((p): Point => [p.x, p.y, p.z]))));
        found[letter] = examples;
      }
      return found;
    },
    /** Finds the hand in a picture: its 21 points in the picture and in space, and which hand it is. */
    async detect(url: string): Promise<unknown> {
      const image = new Image();
      image.src = url;
      await image.decode();
      const result = tracker.detect(image);
      return {
        image: result.landmarks[0]?.map((p) => [p.x, p.y, p.z]),
        world: result.worldLandmarks[0]?.map((p) => [p.x, p.y, p.z]),
        hand: result.handedness[0]?.[0]?.categoryName,
        score: result.handedness[0]?.[0]?.score,
      };
    },
    scene,
    /** Renders `shape` from the given side and returns the picture. */
    shot(shape: Shape, yaw = 0, pitch = 0): string {
      scene.moveTo(scene.rig.pose(shape), 0);
      Object.assign(scene, { yaw, pitch, yawGoal: yaw, pitchGoal: pitch });
      scene.renderNow();
      return scene.canvas.toDataURL('image/jpeg', 0.9);
    },
    landmarks(shape: Shape): number[][] {
      scene.moveTo(scene.rig.pose(shape), 0);
      return scene.rig.landmarks().map((point) => point.toArray());
    },
  },
});
