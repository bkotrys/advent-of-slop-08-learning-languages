import '@fontsource-variable/fraunces/opsz.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-700.css';
import './style.css';

import type { Sighting, Watcher } from './camera';
import { HandScene } from './scene';
import { LEARN, LETTERS, WORDS } from './shapes';
import { reducedMotion, Speller } from './speller';

type Mode = 'watch' | 'sign' | 'quiz';

function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing #${id} in index.html`);
  return found as T;
}

const app = $('app');
const stage = $('stage');
const letterOut = $('letter');
const input = $<HTMLInputElement>('word');
const echo = $('echo');
const note = $('note');
const keys = $('keys');
const play = $<HTMLButtonElement>('play');
const speed = $<HTMLInputElement>('speed');
const flip = $<HTMLButtonElement>('flip');
const act = $<HTMLButtonElement>('act');
const cam = $('cam');
const video = $<HTMLVideoElement>('video');
const trace = $<HTMLCanvasElement>('trace');
const meter = $('meter');
const like = $('like');
const modeButtons = [...document.querySelectorAll<HTMLButtonElement>('.modes button')];

/** Keeps the letters A to Z and single spaces, in capitals. */
function clean(value: string): string {
  return value
    .normalize('NFD')
    .toUpperCase()
    .replace(/[^A-Z ]+/g, '')
    .replace(/ +/g, ' ')
    .trimStart()
    .slice(0, input.maxLength);
}

/** Rewrites the field to what `clean` keeps, and leaves the caret where it was. */
function tidy(): string {
  const value = clean(input.value);
  if (value !== input.value) {
    const caret = clean(input.value.slice(0, input.selectionStart ?? input.value.length)).length;
    input.value = value;
    input.setSelectionRange(caret, caret);
  }
  return value;
}

let scene: HandScene;
try {
  scene = await HandScene.create(stage);
} catch (error) {
  app.dataset.mode = 'off';
  note.textContent = 'This page needs WebGL to show the hand.';
  throw error;
}
scene.still = reducedMotion.matches;

let mode: Mode = 'watch';
/** The word of Watch and Sign. */
let text = 'HELLO';
/** Where the visitor is in the words to learn. */
let place = 0;
/** Which letter of the word is on the hand, or -1. */
let shown = -1;
/** The letter that is on the hand, or ''. */
let face = '';
let auto = 0;

const quiz = { word: '', streak: 0, asking: false };
const sign = { index: 0, since: 0, seen: 0, lost: false, watcher: null as Watcher | null, starting: false };
let eye: typeof import('./camera') | undefined;

const spelled = (): string => (mode === 'quiz' ? quiz.word : text.trimEnd());

const speller = new Speller(scene, {
  step(index) {
    shown = index;
    face = index >= 0 ? (spelled()[index] ?? '') : '';
    paint();
  },
  state(playing) {
    play.classList.toggle('playing', playing);
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play');
  },
  end() {
    // Do not leave the last letter of a quiz word on the hand.
    if (mode === 'quiz' && quiz.asking) speller.hold(null);
  },
});

for (const letter of LETTERS) {
  const key = document.createElement('button');
  key.type = 'button';
  key.textContent = letter;
  key.addEventListener('click', () => hold(letter));
  keys.append(key);
}

/** Shows what is on the hand: the big letter, the letter of the word, the key. */
function paint(): void {
  const hidden = mode === 'quiz' && quiz.asking;
  letterOut.textContent = hidden ? '' : face;
  [...keys.children].forEach((key) => key.classList.toggle('on', !hidden && key.textContent === face));
  echo.parentElement?.style.setProperty('--n', String(Math.max(6, input.value.length)));
  echo.replaceChildren(
    ...[...input.value].map((char, index) => {
      const span = document.createElement('span');
      span.textContent = char === ' ' ? ' ' : char;
      if (mode === 'sign') span.className = index < sign.index ? 'done' : index === sign.index ? 'on' : '';
      else if (!hidden && index === shown) span.className = 'on';
      return span;
    }),
  );
}

function hold(letter: string): void {
  window.clearTimeout(auto);
  speller.hold(letter);
  face = letter;
  paint();
}

function setText(next: string, thenPlay: boolean): void {
  text = next;
  if (input.value !== next) input.value = next;
  const word = next.trim();
  const listed = LEARN.indexOf(word);
  if (listed >= 0) place = listed;
  history.replaceState(null, '', word ? `#spell=${encodeURIComponent(word)}` : location.pathname + location.search);
  window.clearTimeout(auto);
  if (mode === 'sign') {
    signStart();
    return;
  }
  speller.load(next.trimEnd());
  if (thenPlay && word && !reducedMotion.matches) auto = window.setTimeout(() => speller.play(), 500);
  paint();
}

/** Goes to the next or the previous word to learn. */
function step(by: 1 | -1): void {
  // From a word of the visitor's own, "previous" goes back to the list where they left it.
  if (by > 0 || LEARN.includes(text.trim())) place = (place + by + LEARN.length) % LEARN.length;
  setText(LEARN[place] ?? 'HELLO', true);
}

// Quiz: the hand spells a word that is not shown.

function quizNext(): void {
  window.clearTimeout(auto);
  const length = 3 + Math.min(3, Math.floor(quiz.streak / 3));
  const pool = (WORDS[length] ?? []).filter((word) => word !== quiz.word);
  quiz.word = pool[Math.floor(Math.random() * pool.length)] ?? 'HAND';
  quiz.asking = true;
  input.value = '';
  speller.rate = Number(speed.value);
  speller.load(quiz.word, false);
  note.textContent = quiz.streak ? `${quiz.streak} in a row` : 'Which word is this?';
  act.hidden = true;
  if (!reducedMotion.matches) auto = window.setTimeout(() => speller.play(), 600);
  if (matchMedia('(pointer: fine)').matches) input.focus({ preventScroll: true });
  paint();
}

function quizAnswer(): void {
  if (!quiz.asking) {
    quizNext();
    return;
  }
  const guess = clean(input.value).trim();
  if (!guess) return;
  window.clearTimeout(auto);
  speller.stop();
  quiz.asking = false;
  if (guess === quiz.word) {
    quiz.streak += 1;
    note.textContent = `Yes, ${quiz.word}.`;
    speller.load(quiz.word);
    auto = window.setTimeout(quizNext, 1000);
  } else {
    quiz.streak = 0;
    note.textContent = `It was ${quiz.word}. You typed ${guess}.`;
    // Show it again, slowly, with its letters.
    input.value = quiz.word;
    speller.rate = Math.min(Number(speed.value), 1.5);
    speller.load(quiz.word);
    if (!reducedMotion.matches) speller.play();
    act.textContent = 'Next word';
    act.hidden = false;
  }
  paint();
}

// Sign: the visitor makes each letter of the word, and the camera checks it.

function signStart(): void {
  sign.index = [...text.trimEnd()].findIndex((char) => char !== ' ');
  if (sign.index < 0) sign.index = 0;
  signShow();
}

function signShow(message = ''): void {
  const word = text.trimEnd();
  const letter = word[sign.index];
  sign.since = 0;
  sign.lost = false;
  speller.hold(letter ?? null);
  face = letter ?? '';
  note.textContent = message || (letter ? '' : word ? 'Done.' : '');
  act.textContent = !sign.watcher ? 'Turn on camera' : letter ? 'Skip' : 'Next word';
  act.hidden = !word;
  paint();
}

function signPass(): void {
  const word = text.trimEnd();
  let next = sign.index + 1;
  while (word[next] === ' ') next += 1;
  sign.index = next;
  signShow();
}

function draw(sighting: Sighting | null): void {
  const context = trace.getContext('2d');
  if (!context || !eye) return;
  if (trace.width !== video.videoWidth) {
    trace.width = video.videoWidth;
    trace.height = video.videoHeight;
  }
  context.clearRect(0, 0, trace.width, trace.height);
  if (!sighting) return;
  const at = (index: number): [number, number] => {
    const point = sighting.points[index];
    return point ? [point[0] * trace.width, point[1] * trace.height] : [0, 0];
  };
  context.lineWidth = Math.max(2, trace.width / 200);
  context.lineCap = 'round';
  context.strokeStyle = '#f6ecd6';
  context.beginPath();
  for (const [from, to] of eye.BONES) {
    context.moveTo(...at(from));
    context.lineTo(...at(to));
  }
  context.stroke();
  context.fillStyle = '#e2ab2f';
  for (let index = 0; index < sighting.points.length; index++) {
    context.beginPath();
    context.arc(...at(index), context.lineWidth * 1.2, 0, Math.PI * 2);
    context.fill();
  }
}

function sight(sighting: Sighting | null): void {
  draw(sighting);
  const target = text.trimEnd()[sign.index];
  like.textContent = sighting?.like ?? '';
  const now = performance.now();
  if (sighting) sign.seen = now;
  // Say so when there has been no hand in the picture for a moment.
  const lost = target !== undefined && now - sign.seen > 900;
  if (lost !== sign.lost) {
    sign.lost = lost;
    note.textContent = lost ? 'Show one hand to the camera.' : '';
  }
  if (!sighting || !target || !eye) {
    meter.style.width = '0%';
    sign.since = 0;
    return;
  }
  meter.style.width = `${Math.round(eye.closeness(sighting, target) * 100)}%`;
  if (!eye.shows(sighting, target)) {
    sign.since = 0;
    return;
  }
  // The shape has to hold for a moment, so that a hand passing through it does not count.
  sign.since ||= now;
  if (now - sign.since > 350) signPass();
}

async function cameraOn(): Promise<void> {
  if (sign.watcher || sign.starting) return;
  sign.starting = true;
  act.disabled = true;
  note.textContent = 'Starting the camera…';
  let message = '';
  try {
    eye = await import('./camera');
    const watcher = await eye.Watcher.start(video);
    if (mode === 'sign') {
      sign.watcher = watcher;
      sign.seen = performance.now();
      watcher.onSight = sight;
      cam.hidden = false;
    } else {
      watcher.stop();
    }
  } catch {
    message = 'The camera is not available.';
  }
  sign.starting = false;
  act.disabled = false;
  if (mode === 'sign') signShow(message);
}

function cameraOff(): void {
  sign.watcher?.stop();
  sign.watcher = null;
  cam.hidden = true;
}

function setMode(next: Mode): void {
  if (mode === 'sign' && next !== 'sign') cameraOff();
  mode = next;
  app.dataset.mode = next;
  for (const button of modeButtons) button.setAttribute('aria-pressed', String(button.dataset.mode === next));
  window.clearTimeout(auto);
  speller.stop();
  speller.rate = Number(speed.value);
  // In Sign the hand is a mirror: it shows the visitor's own right hand as the camera picture does.
  scene.mirrored = next === 'sign';
  if (next === 'sign') {
    scene.look('watcher');
    flip.setAttribute('aria-pressed', 'false');
  }
  note.textContent = '';
  act.hidden = true;
  input.placeholder = next === 'quiz' ? 'YOUR ANSWER' : 'TYPE A WORD';
  input.setAttribute('aria-label', next === 'quiz' ? 'The word you read' : next === 'sign' ? 'Word to sign' : 'Word to spell');
  if (next === 'quiz') {
    quizNext();
  } else {
    input.value = text;
    if (next === 'sign') signStart();
    else speller.load(text.trimEnd());
  }
  paint();
}

for (const button of modeButtons) {
  button.addEventListener('click', () => {
    const next = button.dataset.mode as Mode;
    if (next !== mode) setMode(next);
  });
}

input.addEventListener('input', () => {
  const value = tidy();
  if (mode === 'quiz') paint();
  else setText(value, true);
});
input.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  if (mode === 'quiz') quizAnswer();
  else if (mode === 'watch') {
    window.clearTimeout(auto);
    speller.stop();
    speller.play();
  }
});

play.addEventListener('click', () => {
  window.clearTimeout(auto);
  if (mode === 'quiz') {
    speller.stop();
    speller.play();
  } else {
    speller.toggle();
  }
});
speed.addEventListener('input', () => (speller.rate = Number(speed.value)));
flip.addEventListener('click', () => {
  const side = scene.side === 'watcher' ? 'signer' : 'watcher';
  scene.look(side);
  flip.setAttribute('aria-pressed', String(side === 'signer'));
});
act.addEventListener('click', () => {
  if (mode === 'quiz') quizNext();
  else if (mode !== 'sign') return;
  else if (!sign.watcher) void cameraOn();
  else if (text.trimEnd()[sign.index]) signPass();
  else step(1);
});
$('prev').addEventListener('click', () => step(-1));
$('next').addEventListener('click', () => step(1));

// Outside the field, the arrow keys change the word, a letter key holds that letter and the space bar plays.
document.addEventListener('keydown', (event) => {
  if (mode === 'quiz' || event.ctrlKey || event.metaKey || event.altKey) return;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest('input, button, summary, a, advent-badge')) return;
  if (event.key === 'ArrowRight') step(1);
  else if (event.key === 'ArrowLeft') step(-1);
  else if (mode !== 'watch') return;
  else if (/^[a-z]$/i.test(event.key)) hold(event.key.toUpperCase());
  else if (event.key === ' ') speller.toggle();
  else return;
  event.preventDefault();
});

reducedMotion.addEventListener('change', () => (scene.still = reducedMotion.matches));

/** Opens the word that the address names: #spell=HELLO. */
function route(): void {
  let word = '';
  try {
    word = clean(decodeURIComponent(location.hash.replace(/^#(spell=)?/, '')));
  } catch {
    // An address that does not decode opens the page with its usual word.
  }
  if (mode !== 'watch') setMode('watch');
  setText(word || text, true);
}
window.addEventListener('hashchange', route);
route();
