// What to say about each letter of the ASL manual alphabet: how the hand forms it,
// one thing that helps to remember it, and the letters it is most often mixed up with.

export interface LetterNote {
  how: string;
  tip: string;
  confuse: string[];
  /** J and Z are traced in the air. Every other letter is held still. */
  moves?: boolean;
}

export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const NOTES: Record<string, LetterNote> = {
  A: {
    how: 'Make a fist with the palm facing forward. Rest the thumb upright against the side of the index finger.',
    tip: 'The thumb stays beside the fist, not across it.',
    confuse: ['S', 'T', 'E'],
  },
  B: {
    how: 'Hold the four fingers straight up and pressed together. Fold the thumb across the palm.',
    tip: 'A flat, tall hand, like the upright back of a printed B.',
    confuse: [],
  },
  C: {
    how: 'Curve the four fingers together and curve the thumb below them, so that the hand forms a C.',
    tip: 'Seen from the side, the hand is the letter.',
    confuse: ['O'],
  },
  D: {
    how: 'Point the index finger straight up. Curl the other three fingers down to meet the tip of the thumb.',
    tip: 'One upright finger with a round shape under it, like a lowercase d.',
    confuse: ['F', 'X'],
  },
  E: {
    how: 'Bend the four fingers down until the fingertips rest on the thumb. The thumb lies tucked across the palm.',
    tip: 'The fingertips touch the thumb, so no hole shows. In O it does.',
    confuse: ['S', 'O'],
  },
  F: {
    how: 'Touch the tips of the index finger and thumb to make a circle. Hold the other three fingers up and apart.',
    tip: 'The reverse of D: here three fingers stand and one closes the circle.',
    confuse: ['D'],
  },
  G: {
    how: 'Turn the hand sideways. Point the index finger to the side with the thumb parallel to it. Curl the other fingers into the palm.',
    tip: 'Index finger and thumb leave a narrow gap between them.',
    confuse: ['H', 'Q'],
  },
  H: {
    how: 'Turn the hand sideways. Point the index and middle fingers to the side, pressed together. The thumb holds the other fingers down.',
    tip: 'G with a second finger.',
    confuse: ['G', 'U'],
  },
  I: {
    how: 'Make a fist and raise the little finger straight up. The thumb lies across the closed fingers.',
    tip: 'The thinnest finger for the thinnest letter.',
    confuse: ['J', 'Y'],
  },
  J: {
    how: 'Form the letter I. Then trace a J in the air with the little finger by turning the wrist.',
    tip: 'One of the two letters that move. The other is Z.',
    confuse: ['I'],
    moves: true,
  },
  K: {
    how: 'Raise the index finger straight up and angle the middle finger forward. Rest the tip of the thumb against the middle of the middle finger.',
    tip: 'The same handshape pointed down is P.',
    confuse: ['P', 'V'],
  },
  L: {
    how: 'Point the index finger straight up and hold the thumb straight out to the side. Curl the other fingers into the palm.',
    tip: 'Index finger and thumb form a capital L.',
    confuse: [],
  },
  M: {
    how: 'Fold the index, middle and ring fingers down over the thumb. The thumb tip rests under them, toward the little finger.',
    tip: 'Three fingers over the thumb, like the three downstrokes of a lowercase m.',
    confuse: ['N', 'T'],
  },
  N: {
    how: 'Fold the index and middle fingers down over the thumb. The thumb tip sits between the middle and ring fingers.',
    tip: 'Two fingers over the thumb, like the two downstrokes of a lowercase n.',
    confuse: ['M', 'T'],
  },
  O: {
    how: 'Curve all four fingers down to meet the tip of the thumb, so that the hand forms a round O.',
    tip: 'Look for the open hole through the hand.',
    confuse: ['C', 'E'],
  },
  P: {
    how: 'Form the letter K, then tip the hand forward and down. The index finger points ahead and the middle finger points at the floor.',
    tip: 'K, pointed down.',
    confuse: ['K', 'Q'],
  },
  Q: {
    how: 'Form the letter G, then turn the hand so that the index finger and thumb point at the floor.',
    tip: 'G, pointed down.',
    confuse: ['G', 'P'],
  },
  R: {
    how: 'Raise the index and middle fingers and cross them. The thumb holds the other fingers down.',
    tip: 'Crossed fingers, as when wishing for luck.',
    confuse: ['U', 'V'],
  },
  S: {
    how: 'Make a fist. Wrap the thumb across the front of the closed fingers.',
    tip: 'A plain fist. In A the thumb stands beside the fist. In S it lies across it.',
    confuse: ['A', 'T', 'E'],
  },
  T: {
    how: 'Make a fist with the thumb tucked between the index and middle fingers. Only the tip of the thumb shows.',
    tip: 'One finger over the thumb. N has two and M has three.',
    confuse: ['N', 'M', 'S'],
  },
  U: {
    how: 'Raise the index and middle fingers straight up, pressed together. The thumb holds the other fingers down.',
    tip: 'Two fingers side by side, like the two uprights of a U.',
    confuse: ['V', 'R', 'H'],
  },
  V: {
    how: 'Raise the index and middle fingers and spread them apart. The thumb holds the other fingers down.',
    tip: 'The two fingers form a V.',
    confuse: ['U', 'K'],
  },
  W: {
    how: 'Raise the index, middle and ring fingers and spread them apart. The thumb holds the little finger down.',
    tip: 'Three spread fingers form a W.',
    confuse: ['V'],
  },
  X: {
    how: 'Make a fist, then raise the index finger and bend it into a hook.',
    tip: 'Look for the hook. No other letter bends a single finger this way.',
    confuse: ['D'],
  },
  Y: {
    how: 'Hold the thumb and the little finger out to the sides. Fold the three middle fingers into the palm.',
    tip: 'Thumb and little finger are the two arms of a Y.',
    confuse: ['I'],
  },
  Z: {
    how: 'Point the index finger and trace a Z in the air: across, diagonally down, and across again.',
    tip: 'One of the two letters that move. The other is J.',
    confuse: ['D', 'X'],
    moves: true,
  },
};

/** The order in which practice brings letters in: the ones that look like their printed letter first. */
export const TEACHING_ORDER = 'COLVWYIBUASDFEXKRTMNGHPQJZ'.split('');

/** Words for reading practice, by length. */
export const WORDS: Record<number, string[]> = {
  3: 'CAT DOG SUN HAT CUP BOX KEY MAP PEN BUS ICE JAM OWL FOX TEA SKY RED ZIP JOY ELF EGG ARM BED COW'.split(' '),
  4: 'SNOW GIFT STAR BELL TREE HAND SIGN WORD BOOK FISH MOON MILK RAIN WIND FIRE LAMP DOOR CAKE BIRD FROG JAZZ QUIZ YARN WAVE KITE LEAF NAME HOME PLAY TIME'.split(
    ' ',
  ),
  5: 'HELLO WATER BREAD HOUSE LIGHT MUSIC PIZZA QUIET SMILE THANK WORLD YOUNG ZEBRA APPLE CHAIR DREAM EARTH HAPPY JUICE LEMON NIGHT OCEAN RIVER SLEEP TRAIN VOICE ANGEL CANDY HOLLY MERRY'.split(
    ' ',
  ),
  6: 'WINTER FRIEND SCHOOL FAMILY ORANGE YELLOW PURPLE CANDLE ADVENT SLEIGH COOKIE GARDEN LETTER SILVER WINDOW FINGER'.split(
    ' ',
  ),
};
