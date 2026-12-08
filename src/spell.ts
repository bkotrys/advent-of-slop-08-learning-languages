// "Spell": type a word and watch it fingerspelled.

import { clean, el, hand, tidy } from './hand';
import type { Panel } from './panel';
import { Player, Stage, reducedMotion } from './stage';

const SAMPLES = ['HELLO', 'THANK YOU', 'MERRY CHRISTMAS', 'JAZZ QUIZ'];

export function spellPanel(changed: () => void): Panel {
  let text = '';
  let opened = false;
  let autoplay = 0;

  const stage = new Stage('Type a word to see it spelled.');
  const strip = el('ol.strip', { 'aria-label': 'The word, one hand for each letter' });
  const play = el('button.primary', { type: 'button' }, 'Play');
  const player = new Player(stage, {
    step: mark,
    state: (playing) => (play.textContent = playing ? 'Pause' : 'Play'),
  });

  const input = el('input', {
    id: 'spell-input',
    type: 'text',
    maxlength: 28,
    autocomplete: 'off',
    autocapitalize: 'characters',
    spellcheck: 'false',
    enterkeyhint: 'go',
    'aria-describedby': 'spell-hint',
  });
  const samples = el(
    'div.samples',
    { role: 'group', 'aria-label': 'Examples' },
    ...SAMPLES.map((sample) => {
      const chip = el('button.chip', { type: 'button' }, sample);
      chip.addEventListener('click', () => setText(sample, true));
      return chip;
    }),
  );

  const speed = el('input', { id: 'spell-speed', type: 'range', min: 0.5, max: 4, step: 0.5, value: player.rate });
  const speedOut = el('output', { for: 'spell-speed' });
  const letters = el('input', { id: 'spell-letters', type: 'checkbox', checked: true });
  const repeat = el('input', { id: 'spell-repeat', type: 'checkbox' });
  const copy = el('button.ghost', { type: 'button' }, 'Copy link');

  // Three blocks, so that a narrow window can put the field above the stage, where a phone keyboard leaves it in view.
  const root = el(
    'section.panel.split.three',
    {},
    stage.root,
    el(
      'div.top',
      {},
      el('div.field', {}, el('label', { for: 'spell-input' }, 'Type a word or a name'), input),
      el('p.hint', { id: 'spell-hint' }, 'Letters A to Z and spaces. Select a hand below to hold it on the stage.'),
      samples,
    ),
    el(
      'div.rest',
      {},
      el(
        'div.controls',
        {},
        play,
        el('div.range', {}, el('label', { for: 'spell-speed' }, 'Speed'), speed, speedOut),
        el('label.check', { for: 'spell-letters' }, letters, 'Show the letters'),
        el('label.check', { for: 'spell-repeat' }, repeat, 'Repeat'),
        copy,
      ),
      strip,
      el(
        'p.aside',
        {},
        'Hold the hand still, at about shoulder height, and change only its shape. For a double letter, slide the hand a little to the side.',
      ),
    ),
  );

  function mark(index: number): void {
    [...strip.children].forEach((item, i) => item.classList.toggle('on', i === index));
  }

  function setText(next: string, thenPlay: boolean): void {
    text = next;
    if (input.value !== next) input.value = next;
    const shown = next.trimEnd();
    player.load(shown);
    strip.replaceChildren(
      ...[...shown].map((char, index) => {
        if (char === ' ') return el('li.gap', { 'aria-hidden': 'true' });
        const card = el(
          'button.card',
          { type: 'button', 'aria-label': `${char}: hold this hand` },
          hand(char),
          el('span.card-letter', { 'aria-hidden': 'true' }, char),
        );
        card.addEventListener('click', () => {
          player.stop();
          stage.show(index);
          mark(index);
        });
        return el('li', {}, card);
      }),
    );
    mark(shown ? 0 : -1);
    play.disabled = !shown;
    changed();
    window.clearTimeout(autoplay);
    if (thenPlay && shown && !reducedMotion.matches) autoplay = window.setTimeout(() => player.play(), 450);
  }

  function showSpeed(): void {
    player.rate = Number(speed.value);
    speedOut.textContent = player.rate === 1 ? '1 letter a second' : `${player.rate} letters a second`;
  }

  input.addEventListener('input', () => setText(tidy(input), true));
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      player.stop();
      player.play();
    }
  });
  play.addEventListener('click', () => {
    window.clearTimeout(autoplay);
    player.toggle();
  });
  speed.addEventListener('input', showSpeed);
  letters.addEventListener('change', () => {
    stage.captions = letters.checked;
    root.classList.toggle('no-captions', !letters.checked);
  });
  repeat.addEventListener('change', () => (player.repeat = repeat.checked));
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      copy.textContent = 'Link copied';
    } catch {
      copy.textContent = 'Copy the address bar';
    }
    window.setTimeout(() => (copy.textContent = 'Copy link'), 1800);
  });
  showSpeed();

  return {
    root,
    open(arg) {
      const next = arg ? clean(arg) : opened ? text : 'HELLO';
      if (!opened || next !== text) setText(next, true);
      opened = true;
    },
    close() {
      window.clearTimeout(autoplay);
      player.stop();
    },
    key: () => false,
    hash: () => (text.trim() ? `spell=${encodeURIComponent(text.trim())}` : 'spell'),
  };
}
