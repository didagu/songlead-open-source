import { describe, expect, it } from 'vitest';
import { formatSetText } from './share';
import { mkSong } from './testData';

describe('formatSetText', () => {
  it('lists blocks, numbers and keys', () => {
    const byId = new Map([mkSong(1, 'G', ['en'], 'One'), mkSong(2, undefined, ['en'], 'Two')].map((s) => [s.id, s]));
    const text = formatSetText(
      { name: 'Sunday', seed: 'ABC', slots: [{ songId: 1, block: 'praise', locked: false }, { songId: 2, block: 'worship', locked: false }] },
      byId,
    );
    expect(text).toBe('Sunday\n\nPraise\n1. #1 One (G)\n\nWorship\n2. #2 Two\n\nSeed: ABC');
  });
});
