// Practice progress, kept in this browser only.

const KEY = 'twenty-six-hands:v1';

export interface Progress {
  /** How well each letter in play is known, 0 to 4. A letter that is not in play yet has no entry. */
  strength: Record<string, number>;
  bestLetters: number;
  bestWords: number;
  /** Letters per second in "Read the word". */
  wordRate: number;
}

const fresh = (): Progress => ({ strength: {}, bestLetters: 0, bestWords: 0, wordRate: 1 });

export function loadProgress(): Progress {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (saved && typeof saved === 'object') return { ...fresh(), ...(saved as Partial<Progress>) };
  } catch {
    // Private windows and blocked storage: practice still works, it only starts over next time.
  }
  return fresh();
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // See above.
  }
}

export function clearProgress(): Progress {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // See above.
  }
  return fresh();
}
