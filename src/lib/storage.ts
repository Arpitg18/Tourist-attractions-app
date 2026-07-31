export type MantraKey = 'hare-krishna' | 'radhe';

export interface HistoryEntry {
  count: number;
  endedAt: string; // ISO timestamp
}

const NAMESPACE = 'japa-counter';

function countKey(key: MantraKey) {
  return `${NAMESPACE}:${key}:count`;
}

function historyKey(key: MantraKey) {
  return `${NAMESPACE}:${key}:history`;
}

export function loadCount(key: MantraKey): number {
  if (typeof window === 'undefined') return 0;
  const raw = window.localStorage.getItem(countKey(key));
  const parsed = raw ? parseInt(raw, 10) : 0;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function saveCount(key: MantraKey, count: number): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(countKey(key), String(count));
}

export function loadHistory(key: MantraKey): HistoryEntry[] {
  if (typeof window === 'undefined') return [];
  const raw = window.localStorage.getItem(historyKey(key));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    return [];
  } catch {
    return [];
  }
}

export function saveHistory(key: MantraKey, history: HistoryEntry[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(historyKey(key), JSON.stringify(history));
}
