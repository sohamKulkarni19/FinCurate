import { useSyncExternalStore } from 'react';

const emptySubscribe = () => () => {};

/** Returns true on the client after hydration without triggering effect-based re-renders. */
export function useIsMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
