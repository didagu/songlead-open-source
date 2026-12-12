import type { Song, SongTags } from '../types';

export type LangMode = 'en' | 'de' | 'mixed' | 'en-de';

export const LANG_MODE_LABEL: Record<LangMode, string> = {
  en: 'English only',
  de: 'German only',
  mixed: 'Mixed EN/DE',
  'en-de': 'EN with DE translation',
};

export function matchesLangMode(song: Song, mode: LangMode): boolean {
  const en = song.languages.includes('en');
  const de = song.languages.includes('de');
  switch (mode) {
    case 'en':
      return en;
    case 'de':
      return de;
    case 'mixed':
      return en || de;
    case 'en-de':
      return en && de;
  }
}

export type TagMap = Map<number, SongTags>;

export function buildTagMap(tags: SongTags[]): TagMap {
  return new Map(tags.map((t) => [t.id, t]));
}

/** Untagged songs default to a medium worship song with no themes. */
export function tagsFor(map: TagMap, id: number): SongTags {
  return map.get(id) ?? { id, type: 'worship', tempo: 'medium', themes: [] };
}

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function allThemes(tags: Iterable<SongTags>): string[] {
  const set = new Set<string>();
  for (const t of tags) for (const th of t.themes) set.add(th);
  return [...set].sort((a, b) => a.localeCompare(b));
}

export interface SearchQuery {
  text: string;
  theme?: string | null;
}

export interface SearchHit {
  song: Song;
  match: 'number' | 'title' | 'theme' | 'lyrics' | 'all';
}

/**
 * Search by number (exact song id), title/alt title, theme tag, and lyric text.
 * Results are ranked: number, then title, then theme, then lyrics.
 */
export function searchSongs(songs: Song[], tagMap: TagMap, query: SearchQuery): SearchHit[] {
  const theme = query.theme || null;
  const pool = theme ? songs.filter((s) => tagsFor(tagMap, s.id).themes.includes(theme)) : songs;
  const raw = query.text.trim();
  if (!raw) return pool.map((song) => ({ song, match: 'all' }));

  const rank = { number: 0, title: 1, theme: 2, lyrics: 3, all: 4 } as const;
  const q = normalize(raw);
  const num = /^#?\d+$/.test(raw) ? Number(raw.replace('#', '')) : null;
  const hits: SearchHit[] = [];
  for (const song of pool) {
    if (num !== null && song.id === num) {
      hits.push({ song, match: 'number' });
      continue;
    }
    if (!q) continue;
    const titles = normalize(`${song.title} ${song.altTitle ?? ''}`);
    if (titles.includes(q)) {
      hits.push({ song, match: 'title' });
      continue;
    }
    if (tagsFor(tagMap, song.id).themes.some((t) => normalize(t).includes(q))) {
      hits.push({ song, match: 'theme' });
      continue;
    }
    if (song.lyrics.some((l) => normalize(l.text).includes(q))) hits.push({ song, match: 'lyrics' });
  }
  return hits.sort((a, b) => rank[a.match] - rank[b.match] || a.song.id - b.song.id);
}
