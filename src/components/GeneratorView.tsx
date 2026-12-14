import { useState } from 'react';
import { toast } from 'sonner';
import {
  ChevronDown,
  ChevronUp,
  Dices,
  HelpCircle,
  Lock,
  LockOpen,
  RefreshCw,
  Save,
  Share2,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { songs, songsById, tagMap } from '../data';
import { LANG_MODE_LABEL, tagsFor, type LangMode } from '../lib/filters';
import { generateSet, rerollSet, splitCount, swapSlot, toggleLock, moveSlot } from '../lib/generator';
import { keyRelation, RELATION_LABEL } from '../lib/keys';
import { normalizeSeed, randomSeed } from '../lib/prng';
import { formatSetText, type SavedSet } from '../lib/share';
import { shareOrCopy, useStored } from '../storage';
import { DRAFT_KEY, EMPTY_DRAFT, EMPTY_SETS, SETS_KEY, type Draft } from './draft';
import { Segmented, SectionLabel } from './common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { cn } from '@/lib/utils';

const SHARES = [0.3, 0.4, 0.5, 0.6, 0.7];
const COUNTS = [10, 15, 20] as const;

export default function GeneratorView({ onOpenSong }: { onOpenSong: (id: number) => void }) {
  const [draft, setDraft] = useStored<Draft>(DRAFT_KEY, EMPTY_DRAFT);
  const [, setSets] = useStored<SavedSet[]>(SETS_KEY, EMPTY_SETS);
  const [seedInput, setSeedInput] = useState(draft.seed);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [showKeyHelp, setShowKeyHelp] = useState(false);

  const praiseCount = splitCount(draft.count, draft.praiseShare);
  const hasSet = draft.slots.length > 0;

  const generate = (seed: string, keepLocks: boolean) => {
    const opts = { count: draft.count, praiseCount, langMode: draft.langMode, seed };
    const slots =
      keepLocks && draft.slots.some((s) => s.locked)
        ? rerollSet(songs, tagMap, draft.slots, opts)
        : generateSet(songs, tagMap, opts);
    setSeedInput(seed);
    setDraft({ ...draft, seed, slots, swaps: 0 });
    if (slots.length < draft.count) toast.warning(`Only ${slots.length} songs match these filters`);
  };

  const onGenerate = () => {
    generate(normalizeSeed(seedInput) || randomSeed(), false);
    setOptionsOpen(false);
  };
  const onReroll = () => generate(randomSeed(), true);

  const onSwap = (i: number) => {
    const next = swapSlot(songs, tagMap, draft.slots, i, {
      langMode: draft.langMode,
      seed: draft.seed,
      attempt: draft.swaps + 1,
    });
    if (!next) return void toast('No other song fits this slot');
    setDraft({ ...draft, slots: next, swaps: draft.swaps + 1 });
  };

  const setName = () =>
    `Set ${new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`;

  const openSave = () => {
    setSaveName(setName());
    setSaveOpen(true);
  };

  const onSave = () => {
    const name = saveName.trim();
    if (!name) return;
    const saved: SavedSet = {
      id: crypto.randomUUID?.() ?? String(Date.now()),
      name,
      createdAt: new Date().toISOString(),
      seed: draft.seed,
      slots: draft.slots,
    };
    setSets((prev) => [saved, ...prev]);
    setSaveOpen(false);
    toast.success('Saved');
  };

  const onShare = async () => {
    const text = formatSetText({ name: setName(), seed: draft.seed, slots: draft.slots }, songsById);
    const r = await shareOrCopy('Song set', text);
    if (r === 'copied') toast.success('Copied to clipboard');
    if (r === 'failed') toast.error('Could not share');
  };

  const options = (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label className="text-muted-foreground">Songs</Label>
        <Segmented
          label="Number of songs"
          value={draft.count}
          options={COUNTS.map((n) => ({ value: n, label: n }))}
          onChange={(n) => setDraft({ ...draft, count: n })}
        />
      </div>
      <div className="space-y-2">
        <Label className="flex justify-between text-muted-foreground">
          <span>Praise / worship</span>
          <span className="font-mono text-foreground tabular-nums">
            {praiseCount} / {draft.count - praiseCount}
          </span>
        </Label>
        <Segmented
          label="Praise share"
          value={draft.praiseShare}
          options={SHARES.map((s) => ({ value: s, label: `${Math.round(s * 100)}%` }))}
          onChange={(s) => setDraft({ ...draft, praiseShare: s })}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="lang-mode" className="text-muted-foreground">
            Language
          </Label>
          <Select value={draft.langMode} onValueChange={(v) => setDraft({ ...draft, langMode: v as LangMode })}>
            <SelectTrigger id="lang-mode" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(LANG_MODE_LABEL) as LangMode[]).map((m) => (
                <SelectItem key={m} value={m}>
                  {LANG_MODE_LABEL[m]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="seed" className="text-muted-foreground">
            Seed
          </Label>
          <div className="flex gap-1.5">
            <Input
              id="seed"
              className="min-w-0 font-mono tracking-wider uppercase placeholder:normal-case placeholder:tracking-normal"
              value={seedInput}
              placeholder="random"
              autoCapitalize="characters"
              onChange={(e) => setSeedInput(e.target.value)}
            />
            <Button
              variant="outline"
              size="icon"
              className="shrink-0"
              onClick={() => setSeedInput(randomSeed())}
              aria-label="New random seed"
            >
              <Dices />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {!hasSet ? (
        <Card className="gap-6 p-5 shadow-sm">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold tracking-tight">Build a set</h2>
            <p className="text-sm text-muted-foreground">
              Pick a size and balance, then generate. Lock songs you like and re-roll the rest.
            </p>
          </div>
          {options}
          <Button size="lg" className="w-full" onClick={onGenerate}>
            <Sparkles /> Generate set
          </Button>
        </Card>
      ) : (
        <>
          <Card className="gap-3 p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs text-muted-foreground">Seed</p>
                <p className="font-mono text-base font-semibold tracking-wider">{draft.seed}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {draft.slots.length} songs · {LANG_MODE_LABEL[draft.langMode]}
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setOptionsOpen(true)}>
                <SlidersHorizontal /> Options
              </Button>
            </div>
            <div className="grid grid-cols-[1fr_auto_auto] gap-2">
              <Button variant="secondary" onClick={onReroll}>
                <RefreshCw /> Re-roll unlocked
              </Button>
              <Button variant="outline" size="icon" onClick={onShare} aria-label="Share">
                <Share2 />
              </Button>
              <Button variant="outline" size="icon" onClick={openSave} aria-label="Save">
                <Save />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setShowKeyHelp((p) => !p)}
                aria-expanded={showKeyHelp}
                aria-controls="key-help"
                aria-label="Explain key transitions"
              >
                <HelpCircle />
              </Button>
            </div>
          </Card>

          {showKeyHelp && (
            <Card id="key-help" className="gap-3 p-4 shadow-sm">
              <SectionLabel>Key transitions</SectionLabel>
              <p className="text-sm text-muted-foreground">
                Praise songs chain through nearby keys. Each badge shows how a song&apos;s key relates to the
                previous praise song.
              </p>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc pl-5">
                {Object.values(RELATION_LABEL).map((label) => (
                  <li key={label}>{label}</li>
                ))}
              </ul>
              <p className="text-sm text-muted-foreground">
                <strong>key jump</strong> means the key changes outside these smooth steps. Songs without a
                known key show no badge.
              </p>
            </Card>
          )}

          <ol className="space-y-2">
            {draft.slots.map((slot, i) => {
              const song = songsById.get(slot.songId);
              const prev = draft.slots[i - 1];
              const showHeader = !prev || prev.block !== slot.block;
              const rel =
                slot.block === 'praise' && prev?.block === 'praise' && song?.key && songsById.get(prev.songId)?.key
                  ? keyRelation(songsById.get(prev.songId)?.key, song.key)
                  : undefined;
              const t = tagsFor(tagMap, slot.songId);
              const blockSize = draft.slots.filter((s) => s.block === slot.block).length;
              return (
                <li key={`${i}-${slot.songId}`}>
                  {showHeader && (
                    <div className={cn('flex items-baseline justify-between px-1 pb-2', i > 0 && 'pt-4')}>
                      <SectionLabel>{slot.block === 'praise' ? 'Praise' : 'Worship'}</SectionLabel>
                      <span className="text-xs text-muted-foreground tabular-nums">{blockSize}</span>
                    </div>
                  )}
                  <div
                    className={cn(
                      'flex items-center gap-1 rounded-xl border bg-card py-1.5 pr-1.5 pl-3 shadow-xs transition-colors',
                      slot.locked && 'border-primary/40 bg-primary/5',
                    )}
                  >
                    <span className="w-5 shrink-0 text-center text-xs font-medium text-muted-foreground tabular-nums">
                      {i + 1}
                    </span>
                    <button
                      className="min-w-0 flex-1 rounded-md px-2 py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                      onClick={() => onOpenSong(slot.songId)}
                    >
                      <span className="block truncate text-[15px] font-medium">
                        {song?.title ?? `Song ${slot.songId}`}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="tabular-nums">#{slot.songId}</span>
                        {song?.key && (
                          <Badge variant="secondary" className="px-1.5 py-0 font-mono">
                            {song.key}
                          </Badge>
                        )}
                        {rel !== undefined && (
                          <Badge
                            variant="outline"
                            className={cn(
                              'px-1.5 py-0',
                              rel ? 'border-success/40 text-success' : 'border-warning/50 text-warning',
                            )}
                          >
                            {rel ? RELATION_LABEL[rel] : 'key jump'}
                          </Badge>
                        )}
                        {slot.block === 'worship' && (
                          <Badge variant="outline" className="px-1.5 py-0 text-muted-foreground">
                            {t.tempo}
                          </Badge>
                        )}
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className={cn(slot.locked ? 'text-primary hover:text-primary' : 'text-muted-foreground')}
                      onClick={() => setDraft({ ...draft, slots: toggleLock(draft.slots, i) })}
                      aria-pressed={slot.locked}
                      aria-label={slot.locked ? 'Unlock' : 'Lock'}
                    >
                      {slot.locked ? <Lock /> : <LockOpen />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-muted-foreground"
                      onClick={() => onSwap(i)}
                      disabled={slot.locked}
                      aria-label="Swap"
                    >
                      <Shuffle />
                    </Button>
                    <div className="flex flex-col">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="h-5 text-muted-foreground"
                        aria-label="Move up"
                        disabled={i === 0 || prev?.block !== slot.block}
                        onClick={() => setDraft({ ...draft, slots: moveSlot(draft.slots, i, i - 1) })}
                      >
                        <ChevronUp />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="h-5 text-muted-foreground"
                        aria-label="Move down"
                        disabled={draft.slots[i + 1]?.block !== slot.block}
                        onClick={() => setDraft({ ...draft, slots: moveSlot(draft.slots, i, i + 1) })}
                      >
                        <ChevronDown />
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}

      <Drawer open={optionsOpen} onOpenChange={setOptionsOpen}>
        <DrawerContent>
          <div className="mx-auto w-full max-w-lg">
            <DrawerHeader className="text-left">
              <DrawerTitle>Set options</DrawerTitle>
              <DrawerDescription>Generating replaces the current set, including locked songs.</DrawerDescription>
            </DrawerHeader>
            <div className="px-4">{options}</div>
            <DrawerFooter className="pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <Button size="lg" onClick={onGenerate}>
                <Sparkles /> Generate new set
              </Button>
              <DrawerClose asChild>
                <Button variant="ghost">Cancel</Button>
              </DrawerClose>
            </DrawerFooter>
          </div>
        </DrawerContent>
      </Drawer>

      <Drawer open={saveOpen} onOpenChange={setSaveOpen}>
        <DrawerContent>
          <form
            className="mx-auto w-full max-w-lg"
            onSubmit={(e) => {
              e.preventDefault();
              onSave();
            }}
          >
            <DrawerHeader className="text-left">
              <DrawerTitle>Save set</DrawerTitle>
              <DrawerDescription>Saved sets live in this browser.</DrawerDescription>
            </DrawerHeader>
            <div className="space-y-2 px-4">
              <Label htmlFor="set-name">Name this set</Label>
              <Input id="set-name" value={saveName} onChange={(e) => setSaveName(e.target.value)} autoFocus />
            </div>
            <DrawerFooter className="pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <Button size="lg" type="submit" disabled={!saveName.trim()}>
                <Save /> Save
              </Button>
              <DrawerClose asChild>
                <Button variant="ghost" type="button">
                  Cancel
                </Button>
              </DrawerClose>
            </DrawerFooter>
          </form>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
