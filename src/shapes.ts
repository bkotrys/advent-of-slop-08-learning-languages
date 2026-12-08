// The 26 handshapes of the American Sign Language manual alphabet, as joint angles of a right hand.
// They were set by eye against two public-domain references on Wikimedia Commons: the photo chart
// "ABC pict just hands.png" and the WPClipart drawings "Sign language A.svg" to "Z.svg".

import type { Finger, Shape } from './rig';

/** A finger curled into the fist. */
const FIST: Finger = [88, 100, 65];
/** The thumb folded over curled fingers. */
const OVER: Shape['thumb'] = [60, 36, 0, 30, 30];
/** G and H point to the signer's other side, palm toward the signer: the watcher sees the back of the hand. */
const SIDEWAYS: Shape['turn'] = [180, 0, 90];

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

/** An open, relaxed hand: between words, and when there is nothing to spell. */
export const REST: Shape = {
  thumb: [8, 18, 0, 8, 12],
  index: [14, 22, 12, 2],
  middle: [16, 24, 12],
  ring: [18, 26, 14, 2],
  pinky: [20, 28, 14, 4],
};

export const SHAPES: Record<string, Shape> = {
  A: { thumb: [38, 8, 0, 0, 0], index: [90, 95, 60], middle: [90, 95, 60], ring: [90, 95, 60], pinky: [90, 95, 60] },
  B: { thumb: [65, 12, 0, 35, 25], index: [0, 0, 0, -4], middle: [0, 0, 0], ring: [0, 0, 0, -3], pinky: [0, 0, 0, -6] },
  C: {
    thumb: [10, 45, 0, 15, 25],
    index: [35, 45, 30],
    middle: [35, 45, 30],
    ring: [35, 45, 30],
    pinky: [35, 45, 30],
    turn: [0, 55, 0],
  },
  D: {
    thumb: [35, 45, 0, 20, 30],
    index: [0, 0, 0],
    middle: [55, 70, 40],
    ring: [55, 70, 40],
    pinky: [55, 70, 40],
    turn: [0, 30, 0],
  },
  E: {
    thumb: [68, 22, 0, 30, 40],
    index: [55, 110, 75],
    middle: [55, 110, 75],
    ring: [55, 110, 75],
    pinky: [55, 110, 75],
  },
  F: { thumb: [30, 40, 0, 15, 30], index: [50, 65, 35], middle: [0, 0, 0], ring: [0, 0, 0, 8], pinky: [0, 0, 0, 14] },
  G: { thumb: [30, 14, 0, 0, 0], index: [8, 0, 0], middle: FIST, ring: FIST, pinky: FIST, turn: SIDEWAYS },
  H: { thumb: [55, 35, 0, 25, 25], index: [5, 0, 0, -4], middle: [5, 0, 0, 3], ring: FIST, pinky: FIST, turn: SIDEWAYS },
  I: { thumb: OVER, index: FIST, middle: FIST, ring: FIST, pinky: [0, 0, 0, 5] },
  // J starts as I. Its movement is in MOVES.
  J: { thumb: OVER, index: FIST, middle: FIST, ring: FIST, pinky: [0, 0, 0, 5] },
  K: { thumb: [25, 35, 0, 5, 0], index: [0, 0, 0, 3], middle: [55, 5, 0], ring: FIST, pinky: FIST },
  L: { thumb: [-35, 0, 0, 0, 0], index: [0, 0, 0], middle: FIST, ring: FIST, pinky: FIST },
  M: { thumb: [78, 25, 0, 35, 15], index: [78, 92, 50], middle: [78, 92, 50], ring: [78, 92, 50], pinky: FIST },
  N: { thumb: [66, 25, 0, 30, 15], index: [78, 92, 50], middle: [78, 92, 50], ring: FIST, pinky: FIST },
  O: {
    thumb: [30, 50, 0, 15, 30],
    index: [50, 60, 35],
    middle: [50, 60, 35],
    ring: [50, 60, 35],
    pinky: [50, 60, 35],
    turn: [0, 55, 0],
  },
  // P is K tipped over: palm down, the middle finger toward the floor.
  P: {
    thumb: [25, 35, 0, 5, 0],
    index: [0, 0, 0, 3],
    middle: [55, 5, 0],
    ring: FIST,
    pinky: FIST,
    turn: [90, 60, 0],
  },
  // Q is G pointed at the floor.
  Q: {
    thumb: [30, 14, 0, 0, 0],
    index: [8, 0, 0],
    middle: FIST,
    ring: FIST,
    pinky: FIST,
    turn: [150, 0, 0],
    shift: [0, 0.25],
  },
  R: { thumb: OVER, index: [12, 0, 0, -14], middle: [0, 0, 0, 14], ring: FIST, pinky: FIST },
  S: { thumb: [55, 40, 0, 35, 40], index: [90, 100, 65], middle: [90, 100, 65], ring: [90, 100, 65], pinky: [90, 100, 65] },
  T: { thumb: [45, 30, 0, 10, 0], index: [80, 95, 45], middle: FIST, ring: FIST, pinky: FIST },
  U: { thumb: OVER, index: [0, 0, 0, -5], middle: [0, 0, 0, 3], ring: FIST, pinky: FIST },
  V: { thumb: OVER, index: [0, 0, 0, 10], middle: [0, 0, 0, -10], ring: FIST, pinky: FIST },
  W: { thumb: [70, 35, 0, 30, 30], index: [0, 0, 0, 12], middle: [0, 0, 0], ring: [0, 0, 0, 12], pinky: FIST },
  X: { thumb: [55, 40, 0, 35, 40], index: [10, 80, 60], middle: FIST, ring: FIST, pinky: FIST },
  Y: { thumb: [-30, 0, 0, 0, 0], index: FIST, middle: FIST, ring: FIST, pinky: [0, 0, 0, 25] },
  // Z is the pointing hand. Its movement is in MOVES.
  Z: {
    thumb: [55, 40, 0, 35, 40],
    index: [0, 0, 0],
    middle: FIST,
    ring: FIST,
    pinky: FIST,
    turn: [18, 0, 0],
    shift: [0.24, 0.16],
  },
};

/**
 * The two letters that move, as steps after the handshape is formed: how far through the letter each step
 * ends (0 to 1), and what changes by then. A shift is in hand lengths, as the watcher sees it.
 */
export const MOVES: Record<string, { until: number; change: Partial<Shape> }[]> = {
  // The little finger hooks down and toward the signer as the wrist turns.
  J: [
    { until: 0.45, change: { turn: [28, 50, 0], shift: [0, -0.1] } },
    { until: 1, change: { turn: [20, 140, 0], shift: [0.05, -0.05] } },
  ],
  // The index finger writes a Z. The signer writes it the right way round, so the watcher sees it mirrored.
  Z: [
    { until: 0.3, change: { shift: [-0.24, 0.16] } },
    { until: 0.66, change: { shift: [0.24, -0.16] } },
    { until: 1, change: { shift: [-0.24, -0.16] } },
  ],
};

/**
 * Words to learn, in the order that the arrows beside the word go through them: greetings, people, places and
 * things, food, animals, the letters that are met least, everyday words, then names and places, which is what
 * fingerspelling is mostly used for. Together they use all 26 letters.
 */
export const LEARN =
  'HELLO|THANK YOU|PLEASE|SORRY|YES|NO|OK|NAME|FRIEND|FAMILY|MOTHER|FATHER|SISTER|BROTHER|BABY|HOME|SCHOOL|WORK|JOB|BANK|BUS|CAR|TAXI|EXIT|WATER|COFFEE|TEA|MILK|BREAD|APPLE|PIZZA|CAT|DOG|FOX|ZEBRA|JAZZ|QUIZ|QUEEN|JUMP|LOVE|HAPPY|GOOD|LEARN|SIGN|HAND|WORD|TODAY|MONDAY|FRIDAY|WINTER|SNOW|ADVENT|GIFT|STAR|MERRY|ANNA|JOHN|MARIA|ZOE|WARSAW|POLAND|PARIS|TEXAS|NEW YORK|GOODBYE'.split(
    '|',
  );

/** Words for the quiz, by length. */
export const WORDS: Record<number, string[]> = {
  3: 'CAT DOG SUN HAT CUP BOX KEY MAP PEN BUS ICE OWL FOX TEA SKY RED JOY ELF EGG ARM BED COW'.split(' '),
  4: 'SNOW GIFT STAR BELL TREE HAND SIGN WORD BOOK FISH MOON MILK RAIN WIND FIRE LAMP DOOR CAKE BIRD FROG YARN WAVE KITE LEAF NAME HOME PLAY TIME'.split(
    ' ',
  ),
  5: 'HELLO WATER BREAD HOUSE LIGHT MUSIC QUIET SMILE THANK WORLD YOUNG APPLE CHAIR DREAM EARTH HAPPY LEMON NIGHT OCEAN RIVER SLEEP TRAIN VOICE ANGEL CANDY HOLLY MERRY'.split(
    ' ',
  ),
  6: 'WINTER FRIEND SCHOOL FAMILY ORANGE YELLOW PURPLE CANDLE ADVENT SLEIGH COOKIE GARDEN LETTER SILVER WINDOW FINGER'.split(
    ' ',
  ),
};
