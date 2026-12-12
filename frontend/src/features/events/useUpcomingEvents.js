import { useEffect, useState } from 'react';

import { getUpcomingEvents } from './events.service.js';

const loadingState = { status: 'loading', events: [] };

export function useUpcomingEvents({ filters = {}, initialEvents = null, enabled = true } = {}) {
  const [result, setResult] = useState(null);
  const [catalog, setCatalog] = useState(initialEvents);
  const [attempt, setAttempt] = useState(0);
  const query = new URLSearchParams(filters).toString();
  const requestKey = `${query}|${attempt}`;
  const skipRequest = !enabled || (!query && catalog !== null);
  const needsCategories = enabled && query !== '' && catalog === null;

  useEffect(() => {
    if (skipRequest) return;
    const controller = new AbortController();
    const { signal } = controller;

    getUpcomingEvents({ signal, filters: Object.fromEntries(new URLSearchParams(query)) })
      .then(events => {
        if (signal.aborted) return;
        if (!query) setCatalog(events);
        setResult({ status: 'ready', events, requestKey });
      })
      .catch(() => {
        if (!signal.aborted) setResult({ status: 'error', events: [], requestKey });
      });

    return () => controller.abort();
  }, [query, requestKey, skipRequest]);

  useEffect(() => {
    if (!needsCategories) return;
    const controller = new AbortController();
    getUpcomingEvents({ signal: controller.signal })
      .then(events => { if (!controller.signal.aborted) setCatalog(events); })
      .catch(() => { /* Category suggestions are optional; keep the search results usable. */ });
    return () => controller.abort();
  }, [needsCategories]);

  function retry() {
    setAttempt(previous => previous + 1);
  }

  const current = !enabled ? { status: 'idle', events: [] }
    : result?.requestKey === requestKey ? result
      : !query && catalog ? { status: 'ready', events: catalog } : loadingState;
  return { ...current, allEvents: catalog ?? current.events, retry };
}
