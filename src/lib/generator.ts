import type { Song, SongType, Tempo } from '../types';
import { keyDistance, isNearbyKey, parseKey } from './keys';
import { matchesLangMode, tagsFor, type LangMode, type TagMap } from './filters';
import { createRng, type Rng } from './prng';

export type SetSize = 10 | 15 | 20;

export interface GenerateOptions {
  count: number;
  /** Number of praise songs (they open the set); the rest are worship. */
  praiseCount: number;
  langMode: LangMode;
  seed: string;
  /** Song id per slot to keep in place (null/undefined = free slot). */
  locked?: ReadonlyArray<number | null | undefined>;
}

export interface SetSlot {
  songId: number;
  block: SongType;
  locked: boolean;
}

/** Praise share presets, e.g. 0.5 → half praise. Always at least one of each when count ≥ 2. */
export function splitCount(count: number, praiseShare: number): number {
  const p = Math.round(count * praiseShare);
  if (count < 2) return Math.min(count, p);
  return Math.max(1, Math.min(count - 1, p));
}

export const TEMPO_ORDER: Record<Tempo, number> = { fast: 0, medium: 1, slow: 2 };

interface Ctx {
  songsById: Map<number, Song>;
  tagMap: TagMap;
  eligible: Song[];
  used: Set<number>;
  rng: Rng;
}

const blockOf = (ctx: Ctx, id: number): SongType => tagsFor(ctx.tagMap, id).type;

/** Unused songs for a block, borrowing from the other block (then anything) if empty. */
function poolFor(ctx: Ctx, block: SongType): Song[] {
  const free = ctx.eligible.filter((s) => !ctx.used.has(s.id));
  const own = free.filter((s) => blockOf(ctx, s.id) === block);
  return own.length ? own : free;
}

/** Choose the next praise song so the key chains smoothly from `prev` (and into `next` if locked). */
function pickChained(ctx: Ctx, prev: Song | undefined, next: Song | undefined): Song | undefined {
  const pool = poolFor(ctx, 'praise');
  if (pool.length === 0) return undefined;
  if (!parseKey(prev?.key) && !parseKey(next?.key)) {
    // Start the chain on a song with a known key so later steps can chain from it.
    const keyed = pool.filter((s) => parseKey(s.key));
    return ctx.rng.pick(keyed.length ? keyed : pool);
  }
  const score = (s: Song) =>
    (prev?.key ? keyDistance(prev.key, s.key) : 0) + (next?.key ? keyDistance(s.key, next.key) : 0);
  const both = pool.filter(
    (s) => (!prev?.key || isNearbyKey(prev.key, s.key)) && (!next?.key || isNearbyKey(s.key, next.key)),
  );
  if (both.length) return ctx.rng.pick(both);
  const best = Math.min(...pool.map(score));
  return ctx.rng.pick(pool.filter((s) => score(s) === best));
}

/**
 * Builds a set: a praise block whose keys chain (same/nearby key each step),
 * then a worship block grouped by tempo (fast → medium → slow).
 * Deterministic for the same songs, tags and options.
 */
export function generateSet(songs: Song[], tagMap: TagMap, opts: GenerateOptions): SetSlot[] {
  const songsById = new Map(songs.map((s) => [s.id, s]));
  const eligible = songs.filter((s) => matchesLangMode(s, opts.langMode));
  const count = Math.max(0, opts.count);
  const praiseCount = Math.max(0, Math.min(count, opts.praiseCount));
  const locked = Array.from({ length: count }, (_, i) => {
    const id = opts.locked?.[i];
    return id != null && songsById.has(id) ? id : null;
  });
  const ctx: Ctx = {
    songsById,
    tagMap,
    eligible,
    used: new Set(locked.filter((id): id is number => id !== null)),
    rng: createRng(`${opts.seed}|${count}|${praiseCount}|${opts.langMode}`),
  };

  // Praise block: walk forward, chaining keys.
  const praise: (number | null)[] = locked.slice(0, praiseCount);
  for (let i = 0; i < praise.length; i++) {
    if (praise[i] !== null) continue;
    const prev = i > 0 && praise[i - 1] !== null ? songsById.get(praise[i - 1]!) : undefined;
    const next = praise[i + 1] != null ? songsById.get(praise[i + 1]!) : undefined;
    const song = pickChained(ctx, prev, next);
    if (!song) break;
    praise[i] = song.id;
    ctx.used.add(song.id);
  }

  // Worship block: pick songs, then order free slots by tempo.
  const worship: (number | null)[] = locked.slice(praiseCount);
  const freeSlots = worship.flatMap((id, i) => (id === null ? [i] : []));
  const picked: Song[] = [];
  for (let n = 0; n < freeSlots.length; n++) {
    const pool = poolFor(ctx, 'worship');
    if (pool.length === 0) break;
    const s = ctx.rng.pick(pool);
    picked.push(s);
    ctx.used.add(s.id);
  }
  picked.sort((a, b) => TEMPO_ORDER[tagsFor(tagMap, a.id).tempo] - TEMPO_ORDER[tagsFor(tagMap, b.id).tempo]);
  freeSlots.forEach((slot, i) => {
    if (picked[i]) worship[slot] = picked[i].id;
  });

  const slots: SetSlot[] = [];
  praise.forEach((id, i) => id !== null && slots.push({ songId: id, block: 'praise', locked: locked[i] !== null }));
  worship.forEach(
    (id, i) => id !== null && slots.push({ songId: id, block: 'worship', locked: locked[praiseCount + i] !== null }),
  );
  return slots;
}

/** Re-roll: new seed, locked slots stay in place. */
export function rerollSet(
  songs: Song[],
  tagMap: TagMap,
  slots: SetSlot[],
  opts: Omit<GenerateOptions, 'locked' | 'count'> & { count?: number },
): SetSlot[] {
  const count = opts.count ?? slots.length;
  return generateSet(songs, tagMap, {
    ...opts,
    count,
    locked: Array.from({ length: count }, (_, i) => (slots[i]?.locked ? slots[i].songId : null)),
  });
}

/**
 * Replace one slot with another song of the same block that is not already in the set.
 * Praise swaps keep the key chain with both neighbours when possible; worship swaps prefer
 * the same tempo. Returns null when no alternative exists.
 */
export function swapSlot(
  songs: Song[],
  tagMap: TagMap,
  slots: SetSlot[],
  index: number,
  opts: { langMode: LangMode; seed: string; attempt?: number },
): SetSlot[] | null {
  const current = slots[index];
  if (!current) return null;
  const songsById = new Map(songs.map((s) => [s.id, s]));
  const inSet = new Set(slots.map((s) => s.songId));
  const rng = createRng(`${opts.seed}|swap|${index}|${opts.attempt ?? 0}`);
  const candidates = songs.filter(
    (s) => !inSet.has(s.id) && matchesLangMode(s, opts.langMode) && tagsFor(tagMap, s.id).type === current.block,
  );
  if (candidates.length === 0) return null;

  let choice: Song;
  if (current.block === 'praise') {
    const prev = slots[index - 1]?.block === 'praise' ? songsById.get(slots[index - 1].songId) : undefined;
    const next = slots[index + 1]?.block === 'praise' ? songsById.get(slots[index + 1].songId) : undefined;
    const ctx: Ctx = { songsById, tagMap, eligible: candidates, used: new Set(), rng };
    choice = pickChained(ctx, prev, next)!;
  } else {
    const tempo = tagsFor(tagMap, current.songId).tempo;
    const sameTempo = candidates.filter((s) => tagsFor(tagMap, s.id).tempo === tempo);
    choice = rng.pick(sameTempo.length ? sameTempo : candidates);
  }
  return slots.map((s, i) => (i === index ? { ...s, songId: choice.id, locked: false } : s));
}

export function toggleLock(slots: SetSlot[], index: number): SetSlot[] {
  return slots.map((s, i) => (i === index ? { ...s, locked: !s.locked } : s));
}

export function moveSlot(slots: SetSlot[], from: number, to: number): SetSlot[] {
  if (to < 0 || to >= slots.length || from === to) return slots;
  const next = [...slots];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
