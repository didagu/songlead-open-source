const PITCH: Record<string, number> = {
  C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6,
  G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11,
};

export interface ParsedKey {
  pc: number; // pitch class 0-11
  minor: boolean;
}

export function parseKey(key: string | undefined | null): ParsedKey | null {
  if (!key) return null;
  const minor = key.length > 1 && key.endsWith('m');
  const root = minor ? key.slice(0, -1) : key;
  const pc = PITCH[root];
  return pc === undefined ? null : { pc, minor };
}

export type KeyRelation =
  | 'same'
  | 'fifth-up'
  | 'fifth-down'
  | 'relative'
  | 'step-up'
  | 'step-down';

const mod12 = (n: number) => ((n % 12) + 12) % 12;

/** How `to` relates to `from` for a smooth transition, or null if not a "nearby" key. */
export function keyRelation(from: string | undefined, to: string | undefined): KeyRelation | null {
  const a = parseKey(from);
  const b = parseKey(to);
  if (!a || !b) return null;
  if (a.minor !== b.minor) {
    const relative = a.minor ? mod12(a.pc + 3) : mod12(a.pc + 9);
    return b.pc === relative ? 'relative' : null;
  }
  const d = mod12(b.pc - a.pc);
  if (d === 0) return 'same';
  if (d === 7) return 'fifth-up';
  if (d === 5) return 'fifth-down';
  if (d === 2) return 'step-up';
  if (d === 10) return 'step-down';
  return null;
}

export function isNearbyKey(from: string | undefined, to: string | undefined): boolean {
  return keyRelation(from, to) !== null;
}

/** Position on the circle of fifths of the key's relative major (0 = C, 1 = G, …). */
function fifthsIndex(k: ParsedKey): number {
  const majorPc = k.minor ? mod12(k.pc + 3) : k.pc;
  return mod12(majorPc * 7);
}

export const UNKNOWN_KEY_DISTANCE = 99;

/**
 * Transition cost between two keys: 0 same, 1 nearby, otherwise
 * 2 + circle-of-fifths distance (+1 if the mode changes without being relative).
 */
export function keyDistance(from: string | undefined, to: string | undefined): number {
  const a = parseKey(from);
  const b = parseKey(to);
  if (!a || !b) return UNKNOWN_KEY_DISTANCE;
  const rel = keyRelation(from, to);
  if (rel === 'same') return 0;
  if (rel) return 1;
  const diff = Math.abs(fifthsIndex(a) - fifthsIndex(b));
  return 2 + Math.min(diff, 12 - diff) + (a.minor !== b.minor ? 1 : 0);
}

export const RELATION_LABEL: Record<KeyRelation, string> = {
  same: 'same key',
  'fifth-up': '5th up',
  'fifth-down': '5th down',
  relative: 'relative',
  'step-up': 'step up',
  'step-down': 'step down',
};
