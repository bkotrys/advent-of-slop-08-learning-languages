// The dark panel that shows one hand at a time, and the player that steps it through a word.

import { el, hand, setHand } from './hand';

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export class Stage {
  readonly root: HTMLElement;
  private readonly svg = hand(null);
  private readonly holder: HTMLElement;
  private readonly letter = el('span.stage-letter', { 'aria-hidden': 'true' });
  private readonly tiles = el('div.stage-word', { 'aria-hidden': 'true' });
  private text = '';
  /** When false the hand is not named to screen readers, so that a quiz does not give its answer away. */
  describe = true;

  constructor(empty = '') {
    this.holder = el('div.stage-hand', {}, this.svg);
    this.root = el('div.stage', {}, this.letter, this.holder, el('p.stage-empty', {}, empty), this.tiles);
  }

  /** Whether the letter is written next to the hand. */
  set captions(on: boolean) {
    this.root.classList.toggle('no-captions', !on);
  }

  setWord(text: string): void {
    this.text = text;
    this.tiles.replaceChildren(
      ...[...text].map((char) => (char === ' ' ? el('span.gap') : el('span.tile', {}, char))),
    );
    this.root.classList.toggle('is-empty', text.length === 0);
    this.root.classList.toggle('is-single', text.length === 1);
    this.show(text.length ? 0 : -1, false);
  }

  /** Shows the hand for character `index` of the word. A space shows no hand: the pause between words. */
  show(index: number, animate = true): void {
    const char = this.text[index];
    const isLetter = char !== undefined && char !== ' ';
    setHand(this.svg, isLetter ? char : null, isLetter && this.describe ? `Handshape for ${char}` : undefined);
    this.letter.textContent = isLetter ? char : '';
    [...this.tiles.children].forEach((tile, i) => tile.classList.toggle('on', i === index));

    // A double letter is not signed twice in place: the hand slides a little to the side.
    const doubled = isLetter && index > 0 && this.text[index - 1] === char;
    this.holder.classList.toggle('doubled', doubled);
    this.holder.classList.remove('arrive');
    if (animate && isLetter && !doubled && !reducedMotion.matches) {
      void this.holder.offsetWidth; // restart the animation
      this.holder.classList.add('arrive');
    }
  }
}

interface PlayerEvents {
  step?: (index: number) => void;
  state?: (playing: boolean) => void;
  end?: () => void;
}

export class Player {
  /** Letters per second. */
  rate = 1.5;
  repeat = false;
  playing = false;
  private text = '';
  private index = -1;
  private timer = 0;

  constructor(
    private readonly stage: Stage,
    private readonly events: PlayerEvents = {},
  ) {}

  load(text: string): void {
    this.stop();
    this.text = text;
    this.index = -1;
    this.stage.setWord(text);
  }

  play(): void {
    if (this.playing || !this.text) return;
    this.playing = true;
    this.index = -1;
    this.events.state?.(true);
    this.step();
  }

  stop(): void {
    window.clearTimeout(this.timer);
    if (!this.playing) return;
    this.playing = false;
    this.events.state?.(false);
  }

  toggle(): void {
    if (this.playing) this.stop();
    else this.play();
  }

  private step = (): void => {
    this.index += 1;
    if (this.index >= this.text.length) {
      if (this.repeat) {
        this.index = -1;
        this.timer = window.setTimeout(this.step, 900);
        return;
      }
      this.playing = false;
      this.events.state?.(false);
      this.events.end?.();
      return;
    }
    this.stage.show(this.index);
    this.events.step?.(this.index);
    this.timer = window.setTimeout(this.step, 1000 / this.rate);
  };
}
