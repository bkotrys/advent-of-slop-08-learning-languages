// Fingerspells a word on the hand: one letter after another, with the pause, the slide and the two
// movements (J and Z) that real fingerspelling has.

import type { Pose, Shape } from './rig';
import type { HandScene } from './scene';
import { MOVES, REST, SHAPES } from './shapes';

interface Events {
  /** Letter `index` of the word is on the hand. -1 when nothing is. */
  step?: (index: number) => void;
  state?: (playing: boolean) => void;
  end?: () => void;
}

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export class Speller {
  /** Letters a second. */
  rate = 1.5;
  playing = false;
  private text = '';
  private index = -1;
  private timers: number[] = [];
  private slides = 0;
  private readonly poses = new Map<string, Pose>();
  private readonly rest: Pose;

  constructor(
    private readonly scene: HandScene,
    private readonly events: Events = {},
  ) {
    for (const [letter, shape] of Object.entries(SHAPES)) this.poses.set(letter, scene.rig.pose(shape));
    this.rest = scene.rig.pose(REST);
    scene.moveTo(this.rest, 0);
  }

  /** Takes a new word. Shows its first letter, or an open hand when the word is not to be given away. */
  load(text: string, reveal = true): void {
    this.stop();
    this.text = text;
    this.index = -1;
    if (reveal) this.show(text ? 0 : -1);
    else this.hold(null);
  }

  play(): void {
    if (this.playing || !this.text) return;
    this.playing = true;
    this.index = -1;
    this.events.state?.(true);
    this.next();
  }

  stop(): void {
    this.clear();
    if (!this.playing) return;
    this.playing = false;
    this.events.state?.(false);
  }

  toggle(): void {
    if (this.playing) this.stop();
    else this.play();
  }

  /** Holds letter `index` of the word on the hand. */
  show(index: number): void {
    this.stop();
    this.slide(0);
    const letter = this.text[index];
    this.form(letter && letter !== ' ' ? letter : null, 0.24, 900);
    this.events.step?.(letter && letter !== ' ' ? index : -1);
  }

  /** Holds a letter that need not be in the word. */
  hold(letter: string | null): void {
    this.stop();
    this.slide(0);
    this.form(letter, 0.24, 900);
    this.events.step?.(-1);
  }

  private clear(): void {
    for (const timer of this.timers) window.clearTimeout(timer);
    this.timers = [];
  }

  private later(run: () => void, milliseconds: number): void {
    this.timers.push(window.setTimeout(run, milliseconds));
  }

  private slide(count: number): void {
    this.slides = count;
    // The signer's right is the watcher's left.
    this.scene.placeGoal.x = -0.42 * count;
  }

  /** Makes the hand take the shape of `letter` in `seconds`, then run its movement over `span` milliseconds. */
  private form(letter: string | null, seconds: number, span: number): void {
    const instant = reducedMotion.matches;
    const pose = letter ? this.poses.get(letter) : this.rest;
    if (!pose) return;
    this.scene.moveTo(pose, instant ? 0 : seconds);
    const moves = letter ? MOVES[letter] : undefined;
    const shape = letter ? SHAPES[letter] : undefined;
    if (!moves || !shape || instant) return;
    // Form the handshape first, then move it.
    const start = seconds * 1000 + span * 0.08;
    const length = span - start;
    let before = 0;
    let moved: Shape = shape;
    for (const { until, change } of moves) {
      const target = (moved = { ...moved, ...change });
      const from = before;
      this.later(() => this.scene.moveTo(this.scene.rig.pose(target), ((until - from) * length) / 1000), start + from * length);
      before = until;
    }
  }

  private next = (): void => {
    this.timers = [];
    this.index += 1;
    const letter = this.text[this.index];
    if (letter === undefined) {
      this.playing = false;
      this.events.state?.(false);
      this.events.end?.();
      return;
    }
    const period = 1000 / this.rate;
    const seconds = Math.min(0.26, (0.55 * period) / 1000);
    let span = period;
    if (letter === ' ') {
      this.slide(0);
      this.form(null, seconds, period);
      this.events.step?.(-1);
    } else if (letter === this.text[this.index - 1] && !MOVES[letter]) {
      // A double letter is not made twice in place: the hand slides to the side.
      this.slide(this.slides + 1);
      this.events.step?.(this.index);
    } else {
      // J and Z need time to be drawn, however fast the rest goes.
      if (MOVES[letter]) span = Math.max(period, letter === 'Z' ? 950 : 750);
      this.slide(0);
      this.form(letter, seconds, span);
      this.events.step?.(this.index);
    }
    this.later(this.next, span);
  };
}
