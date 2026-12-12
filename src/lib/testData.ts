import type { Song, SongKey, SongTags, Lang, SongType, Tempo } from '../types';

export function mkSong(id: number, key: SongKey | undefined, languages: Lang[] = ['en'], title = `Song ${id}`): Song {
  return {
    id,
    title,
    languages,
    hasTranslation: languages.length > 1,
    key,
    lyrics: languages.map((lang) => ({ lang, text: `${title} lyrics in ${lang}` })),
  };
}

export function mkTags(id: number, type: SongType, tempo: Tempo = 'medium', themes: string[] = []): SongTags {
  return { id, type, tempo, themes };
}
