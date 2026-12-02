import { useEffect, useState } from 'react';

const RETRY_MS = 20_000;

// Runs `fetcher` now, then again every `everyMs`, tracking data / error / loading.
// Each card uses one of these, so a slow or broken feed only affects its own card.
// After a failure it retries sooner (20 s) instead of waiting a full cycle.
//
// `deps` means "start over when this changes": the bus card restarts polling
// when you pick a different stop.
export function useFeed(fetcher, everyMs, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });

  useEffect(() => {
    let cancelled = false; // stops a late response from an old stop overwriting a new one
    let timer = null;

    // A chain of setTimeouts instead of setInterval, so each wait can differ
    // (normal cycle after success, short retry after failure).
    const schedule = (ms) => {
      // setTimeout(fn, Infinity) would fire immediately, so "load once" feeds
      // (everyMs = Infinity) simply never schedule a refresh.
      if (!cancelled && Number.isFinite(ms)) timer = setTimeout(run, ms);
    };

    async function run() {
      try {
        const data = await fetcher();
        if (cancelled) return;
        setState({ data, error: null, loading: false });
        schedule(everyMs);
      } catch (error) {
        if (cancelled) return;
        // Keep showing the last good data alongside the error.
        setState((s) => ({ ...s, error, loading: false }));
        schedule(Math.min(RETRY_MS, everyMs));
      }
    }

    setState((s) => ({ ...s, loading: true }));
    run();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
