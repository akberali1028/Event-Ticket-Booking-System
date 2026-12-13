import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

/** Runs an async loader whenever `key` changes; ignores stale responses. `reload` re-runs it. */
export function useLoad<T>(load: () => Promise<T>, key: string) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true }));
    load().then(
      (data) => live && setState({ data, loading: false }),
      (e: Error) => live && setState((s) => ({ ...s, error: e.message, loading: false })),
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures everything `load` depends on
  }, [key, tick]);

  return { ...state, reload: useCallback(() => setTick((t) => t + 1), []) };
}

export function useDebounced<T>(value: T, ms = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

const mobileQuery = window.matchMedia('(max-width: 767px)');
/** Phones get their own layout, not a squeezed desktop one. */
export const useIsMobile = () =>
  useSyncExternalStore(
    (cb) => (mobileQuery.addEventListener('change', cb), () => mobileQuery.removeEventListener('change', cb)),
    () => mobileQuery.matches,
  );

/** Fire-and-forget toast; <Toaster/> listens for it. */
export const toast = (message: string) => window.dispatchEvent(new CustomEvent('toast', { detail: message }));
