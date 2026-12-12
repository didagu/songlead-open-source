import type { LangMode } from '../lib/filters';
import type { SetSlot } from '../lib/generator';
import type { SavedSet } from '../lib/share';

export interface Draft {
  seed: string;
  count: 10 | 15 | 20;
  praiseShare: number;
  langMode: LangMode;
  slots: SetSlot[];
  swaps: number;
}

export const DRAFT_KEY = 'draft';
export const SETS_KEY = 'sets';

export const EMPTY_DRAFT: Draft = { seed: '', count: 15, praiseShare: 0.5, langMode: 'mixed', slots: [], swaps: 0 };
export const EMPTY_SETS: SavedSet[] = [];
