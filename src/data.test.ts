import { describe, expect, it } from 'vitest';
import { songs, tagMap, tags } from './data';
import type { LangMode } from './lib/filters';
import { generateSet } from './lib/generator';

describe('demo catalog', () => {
  it('has unique songs and exactly one tag record per song', () => {
    expect(new Set(songs.map((song) => song.id)).size).toBe(songs.length);
    expect(tags).toHaveLength(songs.length);
    expect([...tagMap.keys()].sort()).toEqual(songs.map((song) => song.id).sort());
    for (const song of songs) {
      expect(song.lyrics.map((block) => block.lang)).toEqual(song.languages);
      expect(song.lyrics.every((block) => block.text.trim().length > 0)).toBe(true);
      expect(song.hasTranslation).toBe(song.languages.length > 1);
    }
  });

  it.each<LangMode>(['en', 'de', 'mixed', 'en-de'])('fills a 20-song %s set without repeats', (langMode) => {
    const slots = generateSet(songs, tagMap, { count: 20, praiseCount: 10, langMode, seed: 'DEMO' });
    expect(slots).toHaveLength(20);
    expect(new Set(slots.map((slot) => slot.songId)).size).toBe(20);
  });
});
