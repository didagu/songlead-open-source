import { describe, expect, it } from 'vitest';
import { createRng, hashString, normalizeSeed, randomSeed } from './prng';

describe('prng', () => {
  it('is deterministic per seed', () => {
    const a = createRng('ABC123');
    const b = createRng('ABC123');
    expect(Array.from({ length: 5 }, () => a.next())).toEqual(Array.from({ length: 5 }, () => b.next()));
  });
  it('differs across seeds', () => {
    expect(createRng('A').next()).not.toEqual(createRng('B').next());
  });
  it('int stays in range and shuffle is a permutation', () => {
    const r = createRng('x');
    for (let i = 0; i < 100; i++) expect(r.int(7)).toBeGreaterThanOrEqual(0);
    expect(r.shuffle([1, 2, 3, 4, 5]).sort()).toEqual([1, 2, 3, 4, 5]);
  });
  it('hashes and formats seeds', () => {
    expect(hashString('a')).toBe(hashString('a'));
    expect(randomSeed()).toMatch(/^[A-Z2-9]{6}$/);
    expect(normalizeSeed(' ab c ')).toBe('ABC');
  });
});
