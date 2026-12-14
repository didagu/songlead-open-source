import { describe, expect, it } from 'vitest';
import { downloadSetText, formatSetText } from './share';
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

  it('downloads UTF-8 text under the fixed filename', () => {
    const byId = new Map([mkSong(1, 'G', ['en'], 'One')].map((s) => [s.id, s]));
    const created: string[] = [];
    const revoked: string[] = [];
    const anchor: Record<string, unknown> = { click: () => {} };
    const origURL = globalThis.URL;
    const origDocument = globalThis.document;
    try {
      globalThis.URL = {
        createObjectURL: () => {
          const u = 'blob:mock';
          created.push(u);
          return u;
        },
        revokeObjectURL: (u: string) => revoked.push(u),
      } as unknown as typeof URL;
      globalThis.document = {
        createElement: () => anchor,
        body: { appendChild: () => {}, removeChild: () => {} },
      } as unknown as Document;
      downloadSetText({ name: 'Sunday', seed: 'ABC', slots: [{ songId: 1, block: 'praise', locked: false }] }, byId);
      expect(anchor.download).toBe('songlead-set.txt');
      expect(anchor.href).toBe('blob:mock');
      expect(created).toHaveLength(1);
      expect(revoked).toEqual(created);
    } finally {
      globalThis.URL = origURL;
      globalThis.document = origDocument;
    }
  });
});
