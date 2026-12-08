// "Practice": name single handshapes, then read whole words.

import { clean, el, hand, tidy } from './hand';
import { LETTERS, NOTES, TEACHING_ORDER, WORDS } from './letters';
import type { Panel } from './panel';
import { Player, Stage, reducedMotion } from './stage';
import { clearProgress, loadProgress, saveProgress, type Progress } from './store';

interface Drill {
  root: HTMLElement;
  start(): void;
  stop(): void;
  key(event: KeyboardEvent): boolean;
}

type Mode = 'letters' | 'words';

const pick = <T>(items: T[]): T | undefined => items[Math.floor(Math.random() * items.length)];

/** Shows one hand and asks for its letter. New letters come in a few at a time. */
function lettersDrill(stage: Stage, progress: Progress): Drill {
  let target = '';
  let streak = 0;
  let phase: 'intro' | 'ask' | 'right' | 'wrong' = 'ask';
  let timer = 0;
  /** Letters that wait to be shown before they are asked. */
  const waiting: string[] = [];

  const prompt = el('h2.drill-prompt');
  const note = el('p.drill-note');
  const compare = el('div.compare');
  const next = el('button.primary', { type: 'button' }, 'Next');
  const feedback = el('div.feedback', { 'aria-live': 'polite' }, prompt, note, compare);
  const keys = el('div.keys', { role: 'group', 'aria-label': 'Your answer' });
  const keyOf = new Map<string, HTMLButtonElement>();
  const status = el('p.drill-status');
  const all = el('button.link', { type: 'button' }, 'Use all 26 letters');
  const reset = el('button.link', { type: 'button' }, 'Start over');

  for (const letter of LETTERS) {
    const key = el('button.key', { type: 'button' }, letter);
    key.addEventListener('click', () => answer(letter));
    keyOf.set(letter, key);
    keys.append(key);
  }

  const root = el(
    'div.drill',
    {},
    feedback,
    next,
    keys,
    status,
    el('p.drill-tools', {}, all, reset),
    el('p.aside', {}, 'Answer with the buttons or with the keyboard. A new letter joins when you know the ones in play.'),
  );

  const inPlay = (): string[] => LETTERS.filter((letter) => progress.strength[letter] !== undefined);
  const strength = (letter: string): number => progress.strength[letter] ?? 0;

  function render(): void {
    const playing = inPlay();
    for (const [letter, key] of keyOf) {
      const active = progress.strength[letter] !== undefined;
      key.disabled = phase !== 'ask' || !active;
      key.classList.toggle('out', !active);
      key.dataset.strength = String(strength(letter));
      key.classList.remove('good', 'bad');
    }
    next.hidden = phase === 'ask' || phase === 'right';
    all.hidden = playing.length === LETTERS.length;
    status.textContent = `Streak ${streak} · Best ${progress.bestLetters} · ${playing.length} of 26 letters in play`;
  }

  function advance(): void {
    window.clearTimeout(timer);
    const playing = inPlay();
    if (waiting.length === 0) {
      const unseen = TEACHING_ORDER.filter((letter) => progress.strength[letter] === undefined);
      if (playing.length === 0) waiting.push(...unseen.slice(0, 3));
      else if (playing.every((letter) => strength(letter) >= 2)) waiting.push(...unseen.slice(0, 2));
    }
    const fresh = waiting.shift();
    if (fresh) introduce(fresh);
    else ask(playing);
  }

  function introduce(letter: string): void {
    phase = 'intro';
    target = letter;
    stage.captions = true;
    stage.setWord(letter);
    stage.show(0);
    prompt.textContent = `New letter: ${letter}`;
    note.textContent = NOTES[letter]?.how ?? '';
    compare.replaceChildren();
    next.textContent = 'Got it';
    render();
    next.focus({ preventScroll: true });
  }

  function ask(playing: string[]): void {
    // Weak letters come up more often, and never the same letter twice in a row.
    const pool = playing.length > 1 ? playing.filter((letter) => letter !== target) : playing;
    const bag = pool.flatMap((letter) => Array<string>((5 - strength(letter)) ** 2).fill(letter));
    phase = 'ask';
    target = pick(bag) ?? 'A';
    stage.captions = false;
    stage.setWord(target);
    stage.show(0);
    prompt.textContent = 'Which letter is this?';
    note.textContent = '';
    compare.replaceChildren();
    render();
  }

  function answer(letter: string): boolean {
    if (phase !== 'ask' || progress.strength[letter] === undefined) return false;
    stage.captions = true;
    if (letter === target) {
      phase = 'right';
      progress.strength[target] = Math.min(4, strength(target) + 1);
      streak += 1;
      progress.bestLetters = Math.max(progress.bestLetters, streak);
      prompt.textContent = `Yes, that is ${target}.`;
      render();
      keyOf.get(letter)?.classList.add('good');
      timer = window.setTimeout(advance, 800);
    } else {
      phase = 'wrong';
      progress.strength[target] = Math.max(0, strength(target) - 2);
      progress.strength[letter] = Math.max(0, strength(letter) - 1);
      streak = 0;
      prompt.textContent = `That is ${target}, not ${letter}.`;
      note.textContent = NOTES[target]?.tip ?? '';
      compare.replaceChildren(hand(letter, `Handshape for ${letter}`), el('span', {}, `This is ${letter}.`));
      next.textContent = 'Next';
      render();
      keyOf.get(letter)?.classList.add('bad');
      keyOf.get(target)?.classList.add('good');
      next.focus({ preventScroll: true });
    }
    saveProgress(progress);
    return true;
  }

  next.addEventListener('click', () => {
    if (phase === 'intro') {
      progress.strength[target] = 0;
      saveProgress(progress);
    }
    advance();
  });
  all.addEventListener('click', () => {
    waiting.length = 0;
    for (const letter of LETTERS) progress.strength[letter] ??= 0;
    saveProgress(progress);
    advance();
  });
  reset.addEventListener('click', () => {
    Object.assign(progress, clearProgress());
    waiting.length = 0;
    streak = 0;
    target = '';
    advance();
  });

  return {
    root,
    start() {
      // A letter that was being shown when the section was left is shown again, not skipped.
      if (phase === 'intro' && target) waiting.unshift(target);
      advance();
    },
    stop: () => window.clearTimeout(timer),
    key(event) {
      if (/^[a-z]$/i.test(event.key)) return answer(event.key.toUpperCase());
      if (event.key === 'Enter' && !next.hidden) {
        next.click();
        return true;
      }
      return false;
    },
  };
}

/** Fingerspells a word without captions and asks what it was. Words get longer as the streak grows. */
function wordsDrill(stage: Stage, progress: Progress): Drill {
  let word = '';
  let streak = 0;
  let phase: 'ask' | 'right' | 'wrong' = 'ask';
  let timer = 0;

  const watch = el('button.ghost', { type: 'button' }, 'Watch again');
  const player = new Player(stage, {
    state: (playing) => (watch.disabled = playing),
    // Do not leave the last letter on show: it would be half of the answer.
    end: () => phase === 'ask' && stage.show(-1),
  });

  const prompt = el('h2.drill-prompt');
  const note = el('p.drill-note');
  const review = el('ol.strip.small');
  const feedback = el('div.feedback', { 'aria-live': 'polite' }, prompt, note);
  const input = el('input', {
    id: 'word-answer',
    type: 'text',
    maxlength: 8,
    autocomplete: 'off',
    autocapitalize: 'characters',
    spellcheck: 'false',
    enterkeyhint: 'done',
    'aria-label': 'The word you read',
  });
  const form = el('form.answer', {}, el('div.field', {}, input), el('button.primary', { type: 'submit' }, 'Check'));
  const next = el('button.primary', { type: 'button' }, 'Next word');
  const status = el('p.drill-status');

  const rates: [number, string][] = [
    [1, 'Slow'],
    [2, 'Medium'],
    [3, 'Fast'],
  ];
  const speedButtons = rates.map(([rate, label]) => {
    const button = el('button', { type: 'button' }, label);
    button.addEventListener('click', () => {
      progress.wordRate = rate;
      saveProgress(progress);
      render();
      if (phase === 'ask') replay();
    });
    return [rate, button] as const;
  });
  const speed = el('div.segmented', { role: 'group', 'aria-label': 'Speed' }, ...speedButtons.map(([, button]) => button));

  const root = el(
    'div.drill',
    {},
    feedback,
    form,
    review,
    next,
    el('div.controls', {}, watch, speed),
    status,
    el('p.aside', {}, 'Read the whole word as one shape, as you read print. Three right answers in a row add a letter.'),
  );

  function render(): void {
    for (const [rate, button] of speedButtons) button.setAttribute('aria-pressed', String(rate === progress.wordRate));
    form.hidden = phase !== 'ask';
    next.hidden = phase !== 'wrong';
    watch.hidden = phase !== 'ask';
    status.textContent = `Streak ${streak} · Best ${progress.bestWords} · ${word.length} letters`;
  }

  function replay(): void {
    player.stop();
    player.rate = progress.wordRate;
    player.play();
  }

  function newWord(): void {
    window.clearTimeout(timer);
    const length = 3 + Math.min(3, Math.floor(streak / 3));
    word = pick((WORDS[length] ?? []).filter((candidate) => candidate !== word)) ?? 'HAND';
    phase = 'ask';
    stage.captions = false;
    player.load(word);
    stage.show(-1);
    prompt.textContent = 'Which word is this?';
    note.textContent = '';
    review.replaceChildren();
    input.value = '';
    render();
    if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
    if (reducedMotion.matches) {
      watch.textContent = 'Watch';
      watch.disabled = false;
    } else {
      timer = window.setTimeout(replay, 500);
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const guess = clean(input.value).trim();
    if (phase !== 'ask' || !guess) return;
    window.clearTimeout(timer);
    player.stop();
    stage.captions = true;
    if (guess === word) {
      phase = 'right';
      streak += 1;
      progress.bestWords = Math.max(progress.bestWords, streak);
      prompt.textContent = `Yes: ${word}.`;
      stage.show(word.length - 1, false);
      timer = window.setTimeout(newWord, 900);
    } else {
      phase = 'wrong';
      streak = 0;
      prompt.textContent = `The word was ${word}.`;
      note.textContent = `You typed ${guess}. Here it is again, slowly, with its letters.`;
      stage.show(0, false);
      if (!reducedMotion.matches) {
        player.rate = 1;
        player.play();
      }
      review.replaceChildren(
        ...[...word].map((char) =>
          el('li', {}, el('div.card', {}, hand(char), el('span.card-letter', { 'aria-hidden': 'true' }, char))),
        ),
      );
    }
    saveProgress(progress);
    render();
    if (phase === 'wrong') next.focus({ preventScroll: true });
  });
  input.addEventListener('input', () => tidy(input, 8));
  watch.addEventListener('click', () => {
    watch.textContent = 'Watch again';
    replay();
  });
  next.addEventListener('click', newWord);

  return {
    root,
    start: newWord,
    stop() {
      window.clearTimeout(timer);
      player.stop();
    },
    key(event) {
      if (event.key === 'Enter' && phase === 'wrong') {
        newWord();
        return true;
      }
      return false;
    },
  };
}

export function practicePanel(changed: () => void): Panel {
  const progress = loadProgress();
  const stage = new Stage();
  stage.describe = false;
  const drills: Record<Mode, Drill> = {
    letters: lettersDrill(stage, progress),
    words: wordsDrill(stage, progress),
  };
  let mode: Mode = 'letters';
  let open = false;

  const labels: [Mode, string][] = [
    ['letters', 'Name the letter'],
    ['words', 'Read the word'],
  ];
  const modeButtons = labels.map(([name, label]) => {
    const button = el('button', { type: 'button' }, label);
    button.addEventListener('click', () => setMode(name));
    return [name, button] as const;
  });
  const slot = el('div.rest');
  const root = el(
    'section.panel.split.three.practice',
    {},
    stage.root,
    el(
      'div.top',
      {},
      el('div.segmented.wide', { role: 'group', 'aria-label': 'Exercise' }, ...modeButtons.map(([, button]) => button)),
    ),
    slot,
  );

  function setMode(next: Mode): void {
    drills[mode].stop();
    mode = next;
    for (const [name, button] of modeButtons) button.setAttribute('aria-pressed', String(name === mode));
    slot.replaceChildren(drills[mode].root);
    if (open) drills[mode].start();
    changed();
  }
  setMode(mode);

  return {
    root,
    open(arg) {
      open = true;
      setMode(arg === 'words' || arg === 'letters' ? arg : mode);
    },
    close() {
      open = false;
      drills[mode].stop();
    },
    key: (event) => drills[mode].key(event),
    hash: () => `practice=${mode}`,
  };
}
