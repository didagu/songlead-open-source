import { useCallback, useEffect, useState } from 'react';

const PREFIX = 'songlead-demo.';

export function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStore<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage full or unavailable */
  }
}

/** useState backed by localStorage, synced across tabs and components. */
export function useStored<T>(key: string, fallback: T): [T, (v: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => readStore(key, fallback));

  useEffect(() => {
    const onChange = (e: Event) => {
      const k = e instanceof StorageEvent ? e.key : (e as CustomEvent<string>).detail;
      if (k === PREFIX + key) setValue(readStore(key, fallback));
    };
    window.addEventListener('storage', onChange);
    window.addEventListener('songlead-demo-store', onChange);
    return () => {
      window.removeEventListener('storage', onChange);
      window.removeEventListener('songlead-demo-store', onChange);
    };
    // fallback is intentionally not a dependency (callers pass literals)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = useCallback(
    (v: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const next = typeof v === 'function' ? (v as (p: T) => T)(prev) : v;
        writeStore(key, next);
        queueMicrotask(() => window.dispatchEvent(new CustomEvent('songlead-demo-store', { detail: PREFIX + key })));
        return next;
      });
    },
    [key],
  );

  return [value, set];
}

export async function shareOrCopy(title: string, text: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share) {
      await navigator.share({ title, text });
      return 'shared';
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'failed';
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}
