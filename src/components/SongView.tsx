import { useEffect } from 'react';
import { AArrowDown, AArrowUp, ChevronLeft } from 'lucide-react';
import type { Lang, Song } from '../types';
import { tagMap } from '../data';
import { tagsFor } from '../lib/filters';
import { useStored } from '../storage';
import { Segmented } from './common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const LANG_NAME: Record<Lang, string> = { en: 'EN', de: 'DE', fr: 'FR', es: 'ES', other: 'Other' };
type View = Lang | 'both';

export default function SongView({ song, onBack }: { song: Song; onBack: () => void }) {
  const t = tagsFor(tagMap, song.id);
  const langs = [...new Set(song.lyrics.map((l) => l.lang))];
  const [preferred, setPreferred] = useStored<View>('lyricLang', 'en');
  const view: View = preferred === 'both' ? (langs.length > 1 ? 'both' : langs[0]) : langs.includes(preferred) ? preferred : langs[0];
  const blocks = view === 'both' ? song.lyrics : song.lyrics.filter((l) => l.lang === view);
  const [fontSize, setFontSize] = useStored('fontSize', 18);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [song.id]);

  return (
    <div className="animate-in fade-in-0 slide-in-from-right-2 duration-200">
      <header className="sticky top-0 z-30 border-b bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="flex h-14 items-center gap-2 px-2">
          <Button variant="ghost" className="gap-1 px-2 text-primary hover:text-primary" onClick={onBack} aria-label="Back">
            <ChevronLeft className="size-5" /> Back
          </Button>
          <span className="ml-auto font-mono text-sm text-muted-foreground tabular-nums">#{song.id}</span>
        </div>
      </header>
      <main className="space-y-6 px-4 pt-6 pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div className="space-y-3">
          <div className="space-y-1">
            <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance">{song.title}</h1>
            {song.altTitle && <p className="text-muted-foreground">{song.altTitle}</p>}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {song.key && (
              <Badge className="font-mono" variant="default">
                Key {song.key}
              </Badge>
            )}
            <Badge variant="secondary">{t.type}</Badge>
            <Badge variant="secondary">{t.tempo}</Badge>
            {t.themes.map((th) => (
              <Badge key={th} variant="outline" className="text-muted-foreground">
                {th}
              </Badge>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          {langs.length > 1 ? (
            <Segmented
              label="Lyrics language"
              className="w-auto flex-1 sm:max-w-xs"
              value={view}
              options={[...langs.map((l) => ({ value: l as View, label: LANG_NAME[l] })), { value: 'both' as View, label: 'Both' }]}
              onChange={setPreferred}
            />
          ) : (
            <span className="text-sm text-muted-foreground">{langs.map((l) => LANG_NAME[l]).join(', ')}</span>
          )}
          <div className="flex shrink-0 items-center rounded-lg border bg-card p-0.5 shadow-xs">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setFontSize(Math.max(12, fontSize - 2))}
              aria-label="Smaller text"
              disabled={fontSize <= 12}
            >
              <AArrowDown />
            </Button>
            <span className="w-7 text-center text-xs text-muted-foreground tabular-nums">{fontSize}</span>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setFontSize(Math.min(32, fontSize + 2))}
              aria-label="Larger text"
              disabled={fontSize >= 32}
            >
              <AArrowUp />
            </Button>
          </div>
        </div>

        <div className={cn('grid gap-4', view === 'both' && 'sm:grid-cols-2')} style={{ fontSize }}>
          {blocks.map((b, i) => (
            <div
              key={i}
              className="rounded-xl border bg-card p-4 shadow-xs"
              lang={b.lang === 'other' ? undefined : b.lang}
            >
              {view === 'both' && (
                <span className="mb-2 block text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {LANG_NAME[b.lang]}
                </span>
              )}
              <pre className="m-0 font-sans leading-relaxed whitespace-pre-wrap">{b.text}</pre>
            </div>
          ))}
          {blocks.length === 0 && <p className="text-sm text-muted-foreground">No lyrics.</p>}
        </div>
      </main>
    </div>
  );
}
