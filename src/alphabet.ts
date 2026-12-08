// "Alphabet": the chart of all 26 letters, with notes on the one that is selected.

import { el, hand } from './hand';
import { LETTERS, NOTES } from './letters';
import type { Panel } from './panel';
import { Stage, reducedMotion } from './stage';

export function alphabetPanel(changed: () => void): Panel {
  let current = 'A';

  const stage = new Stage();
  const title = el('h2.detail-title');
  const moves = el('p.moves', {}, 'This letter moves. The arrow shows the path.');
  const how = el('p');
  const tip = el('p');
  const mix = el('div.samples');
  const mixBlock = el('div', {}, el('h3', {}, 'Easy to mix up with'), mix);
  const previous = el('button.ghost', { type: 'button' });
  const next = el('button.ghost', { type: 'button' });

  const cards = new Map<string, HTMLButtonElement>();
  const grid = el('div.grid', { role: 'group', 'aria-label': 'The alphabet' });
  for (const letter of LETTERS) {
    const card = el(
      'button.card',
      { type: 'button', 'aria-label': `Letter ${letter}`, 'aria-pressed': 'false' },
      hand(letter),
      el('span.card-letter', { 'aria-hidden': 'true' }, letter),
    );
    card.addEventListener('click', () => select(letter, true));
    cards.set(letter, card);
    grid.append(card);
  }

  const detail = el(
    'div.detail',
    {},
    stage.root,
    el(
      'div.notes',
      { 'aria-live': 'polite' },
      title,
      moves,
      el('h3', {}, 'How to form it'),
      how,
      el('h3', {}, 'To remember it'),
      tip,
      mixBlock,
      el('div.pager', {}, previous, next),
    ),
  );
  const root = el('section.panel.split', {}, detail, grid);

  const neighbour = (step: number): string =>
    LETTERS[(LETTERS.indexOf(current) + step + LETTERS.length) % LETTERS.length] ?? 'A';

  function select(letter: string, byUser: boolean): void {
    const note = NOTES[letter];
    if (!note) return;
    current = letter;
    stage.setWord(letter);
    stage.show(0, byUser);
    title.textContent = `The letter ${letter}`;
    moves.hidden = !note.moves;
    how.textContent = note.how;
    tip.textContent = note.tip;
    mixBlock.hidden = note.confuse.length === 0;
    mix.replaceChildren(
      ...note.confuse.map((other) => {
        const chip = el('button.chip.with-hand', { type: 'button', 'aria-label': `Letter ${other}` }, hand(other), other);
        chip.addEventListener('click', () => select(other, true));
        return chip;
      }),
    );
    previous.textContent = `← ${neighbour(-1)}`;
    previous.setAttribute('aria-label', `Previous letter, ${neighbour(-1)}`);
    next.textContent = `${neighbour(1)} →`;
    next.setAttribute('aria-label', `Next letter, ${neighbour(1)}`);
    for (const [name, card] of cards) card.setAttribute('aria-pressed', String(name === letter));
    changed();
    // On a narrow window the notes are above the chart: bring them back into view.
    if (byUser && stage.root.getBoundingClientRect().bottom < 80) {
      detail.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    }
  }

  previous.addEventListener('click', () => select(neighbour(-1), true));
  next.addEventListener('click', () => select(neighbour(1), true));
  select(current, false);

  return {
    root,
    open(arg) {
      const letter = arg.toUpperCase();
      if (NOTES[letter] && letter !== current) select(letter, false);
    },
    close() {},
    key(event) {
      if (event.key === 'ArrowLeft') select(neighbour(-1), true);
      else if (event.key === 'ArrowRight') select(neighbour(1), true);
      else if (/^[a-z]$/i.test(event.key)) select(event.key.toUpperCase(), true);
      else return false;
      return true;
    },
    hash: () => `alphabet=${current}`,
  };
}
