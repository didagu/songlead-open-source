import { useState } from 'react';
import { toast } from 'sonner';
import { Bookmark, ChevronDown, Download, Play, Share2, Trash2 } from 'lucide-react';
import { songsById } from '../data';
import { downloadSetText, formatSetText, type SavedSet } from '../lib/share';
import { shareOrCopy, useStored } from '../storage';
import { DRAFT_KEY, EMPTY_DRAFT, EMPTY_SETS, SETS_KEY, type Draft } from './draft';
import { EmptyState, SectionLabel } from './common';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export default function SetsView({ onOpenSong, onLoaded }: { onOpenSong: (id: number) => void; onLoaded: () => void }) {
  const [sets, setSets] = useStored<SavedSet[]>(SETS_KEY, EMPTY_SETS);
  const [, setDraft] = useStored<Draft>(DRAFT_KEY, EMPTY_DRAFT);
  const [open, setOpen] = useState<string | null>(null);
  const load = (s: SavedSet) => {
    setDraft((d) => ({
      ...d,
      seed: s.seed,
      slots: s.slots,
      count: ([10, 15, 20] as const).find((n) => n === s.slots.length) ?? d.count,
      swaps: 0,
    }));
    onLoaded();
  };

  const share = async (s: SavedSet) => {
    const r = await shareOrCopy(s.name, formatSetText(s, songsById));
    if (r === 'copied') toast.success('Copied to clipboard');
    if (r === 'failed') toast.error('Could not share');
  };

  const download = (s: SavedSet) => {
    downloadSetText(s, songsById);
  };

  const remove = (s: SavedSet) => {
    if (window.confirm(`Delete "${s.name}"?`)) setSets((prev) => prev.filter((x) => x.id !== s.id));
  };

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <div className="flex items-baseline justify-between px-1">
          <SectionLabel>Saved sets</SectionLabel>
          {sets.length > 0 && <span className="text-xs text-muted-foreground tabular-nums">{sets.length}</span>}
        </div>
        {sets.length === 0 ? (
          <EmptyState icon={Bookmark} title="No saved sets yet">
            Generate a set and tap Save to keep it here.
          </EmptyState>
        ) : (
          <ul className="space-y-2">
            {sets.map((s) => {
              const expanded = open === s.id;
              return (
                <li key={s.id}>
                  <Card className="gap-0 overflow-hidden p-0 shadow-xs">
                    <button
                      className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/50"
                      onClick={() => setOpen(expanded ? null : s.id)}
                      aria-expanded={expanded}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium">{s.name}</span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                          {new Date(s.createdAt).toLocaleDateString()} · {s.slots.length} songs ·{' '}
                          <span className="font-mono">{s.seed}</span>
                        </span>
                      </span>
                      <ChevronDown
                        className={cn(
                          'size-4 shrink-0 text-muted-foreground transition-transform duration-200',
                          expanded && 'rotate-180',
                        )}
                      />
                    </button>
                    {expanded && (
                      <ol className="animate-in fade-in-0 slide-in-from-top-1 space-y-0.5 border-t bg-muted/30 px-2 py-2 duration-150">
                        {s.slots.map((slot, i) => (
                          <li key={i}>
                            <button
                              className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                              onClick={() => onOpenSong(slot.songId)}
                            >
                              <span className="w-5 text-right text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                              <span className="min-w-0 flex-1 truncate">
                                <span className="text-muted-foreground tabular-nums">#{slot.songId}</span>{' '}
                                {songsById.get(slot.songId)?.title ?? '?'}
                              </span>
                              <span className="text-xs text-muted-foreground capitalize">{slot.block}</span>
                            </button>
                          </li>
                        ))}
                      </ol>
                    )}
                    <div className="flex items-center gap-2 border-t px-3 py-2.5">
                      <Button size="sm" onClick={() => load(s)}>
                        <Play /> Load
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => share(s)}>
                        <Share2 /> Share
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => download(s)}>
                        <Download /> Download text
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="ml-auto text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => remove(s)}
                      >
                        <Trash2 /> Delete
                      </Button>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>

    </div>
  );
}
