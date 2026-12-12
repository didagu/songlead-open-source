import type { Song } from '../types';
import type { SetSlot } from './generator';

export interface SavedSet {
  id: string;
  name: string;
  createdAt: string; // ISO
  seed: string;
  slots: SetSlot[];
}

export function formatSetText(set: Pick<SavedSet, 'name' | 'seed' | 'slots'>, songsById: Map<number, Song>): string {
  const lines = [set.name, ''];
  let block: string | null = null;
  set.slots.forEach((slot, i) => {
    if (slot.block !== block) {
      if (block !== null) lines.push('');
      block = slot.block;
      lines.push(slot.block === 'praise' ? 'Praise' : 'Worship');
    }
    const song = songsById.get(slot.songId);
    const title = song ? song.title : `Song ${slot.songId}`;
    const key = song?.key ? ` (${song.key})` : '';
    lines.push(`${i + 1}. #${slot.songId} ${title}${key}`);
  });
  lines.push('', `Seed: ${set.seed}`);
  return lines.join('\n');
}
