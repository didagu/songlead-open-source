import { describe, expect, it } from 'vitest';
import { allThemes, buildTagMap, matchesLangMode, normalize, searchSongs, tagsFor } from './filters';
import { mkSong, mkTags } from './testData';

const songs = [
  { ...mkSong(1, 'G', ['en'], 'Light in the Attic'), lyrics: [{ lang: 'en' as const, text: 'the sun is rising' }] },
  mkSong(2, 'D', ['de'], 'Größer als der Garten'),
  mkSong(3, 'A', ['en', 'de'], 'Sparrows on the Sill'),
  mkSong(12, 'C', ['en'], 'Light under the Attic Door'),
];
const tags = buildTagMap([mkTags(1, 'praise', 'fast', ['joy']), mkTags(3, 'praise', 'fast', ['nations', 'joy'])]);

describe('language modes', () => {
  it.each([
    ['en', [1, 3, 12]],
    ['de', [2, 3]],
    ['mixed', [1, 2, 3, 12]],
    ['en-de', [3]],
  ] as const)('%s', (mode, ids) => {
    expect(songs.filter((s) => matchesLangMode(s, mode)).map((s) => s.id)).toEqual(ids);
  });
});

describe('search', () => {
  const ids = (q: string, theme?: string) => searchSongs(songs, tags, { text: q, theme }).map((h) => h.song.id);
  it('finds by number first', () => expect(ids('12')).toEqual([12]));
  it('accepts #number', () => expect(ids('#3')).toEqual([3]));
  it('finds by title, then lyrics', () => {
    expect(ids('light')).toEqual([1, 12]);
    expect(ids('rising')).toEqual([1]);
  });
  it('ignores umlauts and case', () => expect(ids('grosser')).toEqual([2]));
  it('filters by theme', () => {
    expect(ids('', 'joy')).toEqual([1, 3]);
    expect(ids('sparrows', 'joy')).toEqual([3]);
    expect(ids('nations')).toEqual([3]);
  });
  it('lists themes and default tags', () => {
    expect(allThemes(tags.values())).toEqual(['joy', 'nations']);
    expect(tagsFor(tags, 99)).toMatchObject({ type: 'worship', tempo: 'medium' });
    expect(normalize('Mohn, Korn und Klee!')).toBe('mohn korn und klee');
  });
});
