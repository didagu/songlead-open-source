import { useCallback, useEffect, useState } from 'react';
import { Bookmark, ListMusic, Moon, Music2, Search, Sun } from 'lucide-react';
import GeneratorView from './components/GeneratorView';
import SearchView from './components/SearchView';
import SetsView from './components/SetsView';
import SongView from './components/SongView';
import { songsById } from './data';
import { shouldOpenSearch } from './lib/shortcuts';
import { useTheme } from './theme';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { cn } from '@/lib/utils';

type Tab = 'set' | 'search' | 'saved';

const TABS = [
  { id: 'set', label: 'Set', icon: ListMusic },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'saved', label: 'Saved', icon: Bookmark },
] as const;

const songFromHash = (): number | null => {
  const m = location.hash.match(/^#song\/(\d+)$/);
  return m ? Number(m[1]) : null;
};

export default function App() {
  const [tab, setTab] = useState<Tab>('set');
  const [theme, toggleTheme] = useTheme();
  const [songId, setSongId] = useState<number | null>(songFromHash);
  const [searchFocus, setSearchFocus] = useState(0);

  useEffect(() => {
    if (songId !== null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const dialogOpen = document.querySelector('[role="dialog"]') !== null;
      if (!shouldOpenSearch(e, { target: e.target, dialogOpen })) return;
      e.preventDefault();
      setTab('search');
      setSearchFocus((n) => n + 1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [songId]);

  useEffect(() => {
    const onHash = () => setSongId(songFromHash());
    window.addEventListener('popstate', onHash);
    window.addEventListener('hashchange', onHash);
    return () => {
      window.removeEventListener('popstate', onHash);
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  const openSong = useCallback((id: number) => {
    history.pushState({ songleadSong: true }, '', `#song/${id}`);
    setSongId(id);
  }, []);
  const closeSong = useCallback(() => {
    if (history.state?.songleadSong === true) {
      history.back();
    } else {
      history.replaceState(null, '', location.pathname + location.search);
      setSongId(null);
    }
  }, []);

  const song = songId !== null ? songsById.get(songId) : undefined;

  return (
    <div className="mx-auto min-h-dvh max-w-2xl">
      {song ? (
        <SongView song={song} onBack={closeSong} />
      ) : (
        <>
          <header className="sticky top-0 z-30 border-b bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
            <div className="flex h-14 items-center gap-2.5 px-4">
              <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                <Music2 className="size-4" />
              </div>
              <h1 className="text-[17px] font-semibold tracking-tight">SongLead</h1>
              <Button
                variant="ghost"
                size="icon"
                className="ml-auto rounded-full text-muted-foreground"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light background' : 'Switch to dark background'}
              >
                {theme === 'dark' ? <Sun /> : <Moon />}
              </Button>
            </div>
          </header>
          <main className="px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))]">
            <div key={tab} className="animate-in fade-in-0 slide-in-from-bottom-1 duration-200">
              {tab === 'set' && <GeneratorView onOpenSong={openSong} />}
              {tab === 'search' && <SearchView onOpenSong={openSong} focusNonce={searchFocus} />}
              {tab === 'saved' && <SetsView onOpenSong={openSong} onLoaded={() => setTab('set')} />}
            </div>
          </main>
          <nav
            aria-label="Main"
            className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
          >
            <div className="mx-auto flex max-w-2xl">
              {TABS.map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    onClick={() => setTab(id)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group flex flex-1 flex-col items-center gap-1 pt-2 pb-2.5 text-[11px] font-medium transition-colors',
                      active ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-7 w-14 items-center justify-center rounded-full transition-all duration-200',
                        active ? 'bg-primary/12' : 'group-active:bg-muted',
                      )}
                    >
                      <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} />
                    </span>
                    {label}
                  </button>
                );
              })}
            </div>
          </nav>
        </>
      )}
      <Toaster
        theme={theme}
        position="bottom-center"
        offset={{ bottom: song ? 24 : 88 }}
        mobileOffset={{ bottom: song ? 24 : 88 }}
        toastOptions={{ duration: 2000 }}
      />
    </div>
  );
}
