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

export function downloadSetText(
  set: Pick<SavedSet, 'name' | 'seed' | 'slots'>,
  songsById: Map<number, Song>,
): void {
  const text = formatSetText(set, songsById);
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'songlead-set.txt';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
