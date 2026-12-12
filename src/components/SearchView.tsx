import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, SearchX, X } from 'lucide-react';
import { songs, tagMap, tags } from '../data';
import { allThemes, searchSongs, tagsFor } from '../lib/filters';
import { EmptyState } from './common';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export default function SearchView({
  onOpenSong,
  focusNonce = 0,
}: {
  onOpenSong: (id: number) => void;
  focusNonce?: number;
}) {
  const [text, setText] = useState('');
  const [theme, setTheme] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const themes = useMemo(() => allThemes(tags), []);
  const hits = useMemo(() => searchSongs(songs, tagMap, { text, theme }), [text, theme]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [focusNonce]);

  return (
    <div className="space-y-4">
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 -mx-4 -mt-5 space-y-3 bg-background/85 px-4 pt-4 pb-3 backdrop-blur-xl">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={inputRef}
            type="search"
            className="h-11 rounded-xl bg-card pr-10 pl-9 text-base shadow-xs [&::-webkit-search-cancel-button]:hidden"
            placeholder="Number, title or lyrics"
            aria-label="Search songs"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {text && (
            <button
              className="absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
              onClick={() => setText('')}
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        {themes.length > 0 && (
          <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
            {themes.map((t) => (
              <button
                key={t}
                aria-pressed={theme === t}
                onClick={() => setTheme(theme === t ? null : t)}
                className={cn(
                  'h-8 shrink-0 rounded-full border px-3 text-[13px] font-medium whitespace-nowrap capitalize transition-colors',
                  theme === t
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'bg-card text-muted-foreground hover:text-foreground',
                )}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="px-1 text-xs text-muted-foreground tabular-nums">{hits.length} songs</p>

      {hits.length === 0 ? (
        <EmptyState icon={SearchX} title="No songs match">
          Try a different number, title or lyric, or clear the theme.
        </EmptyState>
      ) : (
        <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-xs">
          {hits.slice(0, 200).map(({ song, match }) => {
            const t = tagsFor(tagMap, song.id);
            return (
              <li key={song.id}>
                <button
                  className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60 active:bg-muted"
                  onClick={() => onOpenSong(song.id)}
                >
                  <span className="min-w-[3ch] pt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                    {song.id}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{song.title}</span>
                    {song.altTitle && (
                      <span className="block truncate text-sm text-muted-foreground">{song.altTitle}</span>
                    )}
                    <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      {song.key && (
                        <Badge variant="secondary" className="px-1.5 py-0 font-mono">
                          {song.key}
                        </Badge>
                      )}
                      <Badge variant="outline" className="px-1.5 py-0 text-muted-foreground">
                        {t.type}
                      </Badge>
                      {song.languages.map((l) => (
                        <Badge key={l} variant="outline" className="px-1.5 py-0 text-muted-foreground">
                          {l.toUpperCase()}
                        </Badge>
                      ))}
                      {match === 'lyrics' && (
                        <Badge variant="outline" className="border-success/40 px-1.5 py-0 text-success">
                          lyrics match
                        </Badge>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
