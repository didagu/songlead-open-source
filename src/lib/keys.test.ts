import { describe, expect, it } from 'vitest';
import { isNearbyKey, keyDistance, keyRelation, parseKey } from './keys';

describe('keys', () => {
  it('parses keys', () => {
    expect(parseKey('C#m')).toEqual({ pc: 1, minor: true });
    expect(parseKey('Bb')).toEqual({ pc: 10, minor: false });
    expect(parseKey(undefined)).toBeNull();
    expect(parseKey('H')).toBeNull();
  });
  it.each([
    ['G', 'G', 'same'],
    ['G', 'D', 'fifth-up'],
    ['G', 'C', 'fifth-down'],
    ['G', 'Em', 'relative'],
    ['Em', 'G', 'relative'],
    ['G', 'A', 'step-up'],
    ['G', 'F', 'step-down'],
    ['Am', 'Em', 'fifth-up'],
    ['Db', 'C#m', null],
    ['G', 'Eb', null],
    ['G', 'Am', null],
  ] as const)('%s → %s is %s', (a, b, rel) => {
    expect(keyRelation(a, b)).toBe(rel);
    expect(isNearbyKey(a, b)).toBe(rel !== null);
  });
  it('treats enharmonics as equal', () => {
    expect(keyRelation('Gb', 'F#m'.replace('m', ''))).toBe('same');
  });
  it('orders distances sensibly', () => {
    expect(keyDistance('C', 'C')).toBe(0);
    expect(keyDistance('C', 'G')).toBe(1);
    expect(keyDistance('C', 'E')).toBeGreaterThan(keyDistance('C', 'G'));
    expect(keyDistance('C', 'Gb')).toBeGreaterThan(keyDistance('C', 'E'));
    expect(keyDistance('C', undefined)).toBe(99);
  });
});
