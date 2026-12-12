import { useEffect, useState } from 'react';

import { getUpcomingEvents } from './events.service.js';

const loadingState = { status: 'loading', events: [] };

export function useUpcomingEvents() {
  const [result, setResult] = useState(loadingState);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    getUpcomingEvents({ signal })
      .then(events => {
        if (!signal.aborted) setResult({ status: 'ready', events });
      })
      .catch(() => {
        if (!signal.aborted) setResult({ status: 'error', events: [] });
      });

    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setResult(loadingState);
    setAttempt(previous => previous + 1);
  }

  return { ...result, retry };
}
