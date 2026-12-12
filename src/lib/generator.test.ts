import { describe, expect, it } from 'vitest';
import type { SongKey, Tempo } from '../types';
import { buildTagMap, type LangMode } from './filters';
import { generateSet, moveSlot, rerollSet, splitCount, swapSlot, TEMPO_ORDER, toggleLock } from './generator';
import { isNearbyKey } from './keys';
import { mkSong, mkTags } from './testData';

const KEYS: SongKey[] = ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Am', 'Em', 'Dm', 'Eb', 'Ab'];
const TEMPOS: Tempo[] = ['slow', 'medium', 'fast'];
const songs = Array.from({ length: 60 }, (_, i) =>
  mkSong(i + 1, KEYS[i % KEYS.length], i % 5 === 0 ? ['de'] : i % 3 === 0 ? ['en', 'de'] : ['en']),
);
const tags = buildTagMap(songs.map((s, i) => mkTags(s.id, i % 2 ? 'praise' : 'worship', TEMPOS[i % 3])));
const byId = new Map(songs.map((s) => [s.id, s]));
const base = { count: 15, praiseCount: 7, langMode: 'mixed' as LangMode, seed: 'SEED01' };

describe('splitCount', () => {
  it('keeps at least one of each block', () => {
    expect(splitCount(10, 0.5)).toBe(5);
    expect(splitCount(10, 0)).toBe(1);
    expect(splitCount(10, 1)).toBe(9);
    expect(splitCount(15, 0.4)).toBe(6);
  });
});

describe('generateSet', () => {
  it('is deterministic for a seed', () => {
    expect(generateSet(songs, tags, base)).toEqual(generateSet(songs, tags, base));
    expect(generateSet(songs, tags, base)).not.toEqual(generateSet(songs, tags, { ...base, seed: 'OTHER' }));
  });

  it.each([10, 15, 20])('returns %i unique songs with the right split', (count) => {
    const set = generateSet(songs, tags, { ...base, count, praiseCount: splitCount(count, 0.5) });
    expect(set).toHaveLength(count);
    expect(new Set(set.map((s) => s.songId)).size).toBe(count);
    const p = set.filter((s) => s.block === 'praise');
    expect(p).toHaveLength(splitCount(count, 0.5));
    expect(set.slice(0, p.length).every((s) => s.block === 'praise')).toBe(true);
  });

  it('chains praise keys', () => {
    for (const seed of ['A', 'B', 'C', 'D', 'E']) {
      const set = generateSet(songs, tags, { ...base, seed });
      const praise = set.filter((s) => s.block === 'praise').map((s) => byId.get(s.songId)!);
      for (let i = 1; i < praise.length; i++) expect(isNearbyKey(praise[i - 1].key, praise[i].key)).toBe(true);
      praise.forEach((s) => expect(tags.get(s.id)!.type).toBe('praise'));
    }
  });

  it('groups worship by tempo', () => {
    const set = generateSet(songs, tags, base);
    const tempos = set.filter((s) => s.block === 'worship').map((s) => TEMPO_ORDER[tags.get(s.songId)!.tempo]);
    expect(tempos).toEqual([...tempos].sort((a, b) => a - b));
  });

  it.each(['en', 'de', 'en-de'] as const)('respects language mode %s', (langMode) => {
    const set = generateSet(songs, tags, { ...base, count: 10, praiseCount: 5, langMode });
    for (const slot of set) {
      const langs = byId.get(slot.songId)!.languages;
      if (langMode === 'en') expect(langs).toContain('en');
      if (langMode === 'de') expect(langs).toContain('de');
      if (langMode === 'en-de') expect(langs).toEqual(expect.arrayContaining(['en', 'de']));
    }
  });

  it('keeps locked songs in place across re-rolls', () => {
    const set = toggleLock(toggleLock(generateSet(songs, tags, base), 2), 10);
    const rolled = rerollSet(songs, tags, set, { ...base, seed: 'NEW' });
    expect(rolled[2]).toEqual(set[2]);
    expect(rolled[10]).toEqual(set[10]);
    expect(rolled.filter((s) => s.locked)).toHaveLength(2);
    expect(new Set(rolled.map((s) => s.songId)).size).toBe(rolled.length);
  });

  it('returns fewer songs when the pool is small', () => {
    const few = songs.slice(0, 4);
    expect(generateSet(few, tags, { ...base, count: 10, praiseCount: 5 })).toHaveLength(4);
  });
});

describe('swapSlot', () => {
  it('replaces one slot with an unused song of the same block', () => {
    const set = generateSet(songs, tags, base);
    const swapped = swapSlot(songs, tags, set, 3, { langMode: 'mixed', seed: 'S' })!;
    expect(swapped[3].songId).not.toBe(set[3].songId);
    expect(swapped[3].block).toBe(set[3].block);
    expect(tags.get(swapped[3].songId)!.type).toBe('praise');
    expect(swapped.filter((_, i) => i !== 3)).toEqual(set.filter((_, i) => i !== 3));
    expect(new Set(swapped.map((s) => s.songId)).size).toBe(set.length);
  });
  it('returns null when nothing is left', () => {
    const tiny = songs.slice(0, 2);
    const set = generateSet(tiny, tags, { ...base, count: 2, praiseCount: 1 });
    expect(swapSlot(tiny, tags, set, 0, { langMode: 'mixed', seed: 'S' })).toBeNull();
  });
  it('moves slots', () => {
    const set = generateSet(songs, tags, base);
    expect(moveSlot(set, 0, 1)[1]).toEqual(set[0]);
    expect(moveSlot(set, 0, -1)).toBe(set);
  });
});

describe('keyless songs', () => {
  it('starts the praise chain on a keyed song when available', () => {
    const mixed = [...Array.from({ length: 20 }, (_, i) => mkSong(100 + i, undefined)), ...songs];
    for (const seed of ['A', 'B', 'C']) {
      const set = generateSet(mixed, tags, { ...base, seed });
      expect(new Map(mixed.map((s) => [s.id, s])).get(set[0].songId)!.key).toBeDefined();
    }
  });
});
