import { useMemo } from 'react';
import { derive, type Derived } from '@/engine/derive';
import type { Session } from './schema';
import { useApp } from './store';

const cache = new WeakMap<Session, Derived>();
export function deriveCached(s: Session): Derived {
  let d = cache.get(s);
  if (!d) {
    d = derive(s);
    cache.set(s, d);
  }
  return d;
}

/** All computed numbers for the current session (memoized per session snapshot). */
export function useDerived(): Derived {
  const session = useApp((s) => s.session);
  return useMemo(() => deriveCached(session), [session]);
}

export const useSession = () => useApp((s) => s.session);
export const useMutate = () => useApp((s) => s.mutate);
export const useMode = () => useApp((s) => s.ui.mode);
