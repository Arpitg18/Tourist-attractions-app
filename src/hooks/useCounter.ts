'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  type MantraKey,
  type HistoryEntry,
  loadCount,
  saveCount,
  loadHistory,
  saveHistory,
} from '@/lib/storage';

export function useCounter(key: MantraKey) {
  const [count, setCount] = useState(0);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setCount(loadCount(key));
    setHistory(loadHistory(key));
    setReady(true);
  }, [key]);

  useEffect(() => {
    if (ready) saveCount(key, count);
  }, [key, count, ready]);

  useEffect(() => {
    if (ready) saveHistory(key, history);
  }, [key, history, ready]);

  const increment = useCallback(() => {
    setCount((prev) => prev + 1);
    if (typeof window !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(15);
    }
  }, []);

  const restart = useCallback(() => {
    setHistory((prevHistory) =>
      count > 0 ? [{ count, endedAt: new Date().toISOString() }, ...prevHistory] : prevHistory
    );
    setCount(0);
  }, [count]);

  const lifetimeTotal = count + history.reduce((sum, entry) => sum + entry.count, 0);

  return { count, history, ready, increment, restart, lifetimeTotal };
}
