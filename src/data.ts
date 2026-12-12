import demoSongs from '../data/songs.demo.json';
import demoTags from '../data/tags.demo.json';
import { buildTagMap } from './lib/filters';
import type { Song, SongTags } from './types';

export const songs = demoSongs as Song[];
export const tags = demoTags as SongTags[];
export const tagMap = buildTagMap(tags);
export const songsById = new Map(songs.map((song) => [song.id, song]));
