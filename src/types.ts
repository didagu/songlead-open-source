export type Lang = 'en' | 'de' | 'fr' | 'es' | 'other';

export type SongKey =
  | 'C' | 'Db' | 'D' | 'Eb' | 'E' | 'F' | 'Gb' | 'G' | 'Ab' | 'A' | 'Bb' | 'B'
  | 'Cm' | 'C#m' | 'Dm' | 'Ebm' | 'Em' | 'Fm' | 'F#m' | 'Gm' | 'G#m' | 'Am' | 'Bbm' | 'Bm';

export interface LyricsBlock {
  lang: Lang;
  text: string;
}

export interface Song {
  id: number;
  title: string;
  altTitle?: string;
  languages: Lang[];
  hasTranslation: boolean;
  key?: SongKey;
  lyrics: LyricsBlock[];
}

export type SongType = 'worship' | 'praise';
export type Tempo = 'slow' | 'medium' | 'fast';

export interface SongTags {
  id: number;
  type: SongType;
  tempo: Tempo;
  themes: string[];
}
