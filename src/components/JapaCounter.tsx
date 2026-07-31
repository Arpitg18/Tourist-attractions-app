'use client';

import { useRef, useState } from 'react';
import { useCounter } from '@/hooks/useCounter';
import type { MantraKey } from '@/lib/storage';

function normalize(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

const MANTRAS: { key: MantraKey; label: string }[] = [
  { key: 'hare-krishna', label: 'Hare Krishna' },
  { key: 'radhe', label: 'Radhe' },
];

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function MantraCounter({
  mantraKey,
  label,
  visible,
}: {
  mantraKey: MantraKey;
  label: string;
  visible: boolean;
}) {
  const { count, history, increment, restart, lifetimeTotal } = useCounter(mantraKey);
  const [confirmingRestart, setConfirmingRestart] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [feedback, setFeedback] = useState<'idle' | 'success' | 'error'>('idle');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (normalize(inputValue) === normalize(label)) {
      increment();
      setFeedback('success');
    } else {
      setFeedback('error');
    }
    setInputValue('');
    window.setTimeout(() => setFeedback('idle'), 600);
  };

  return (
    <div className={`w-full max-w-sm flex-col items-center gap-6 ${visible ? 'flex' : 'hidden'}`}>
      <div className="flex h-40 w-40 flex-col items-center justify-center rounded-full border-8 border-amber-300 bg-gradient-to-b from-orange-500 to-red-700 text-white shadow-xl">
        <span className="text-5xl font-bold tabular-nums">{count}</span>
      </div>

      <form onSubmit={handleSubmit} className="flex w-full flex-col items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder={`Type "${label}"`}
          aria-label={`Type ${label}`}
          className={`w-full rounded-xl border-2 bg-white px-4 py-3 text-center text-lg font-medium text-neutral-900 shadow-inner outline-none transition dark:bg-neutral-900 dark:text-neutral-100 ${
            feedback === 'success'
              ? 'border-green-500'
              : feedback === 'error'
                ? 'border-red-500'
                : 'border-amber-200 focus:border-red-600 dark:border-neutral-700'
          }`}
        />
        <p className="h-4 text-xs text-amber-800/70 dark:text-amber-200/60">
          {feedback === 'error' ? `Type "${label}" exactly, then press Enter` : ' '}
        </p>
      </form>

      <p className="text-sm text-amber-900/80 dark:text-amber-200/80">
        Lifetime total: <span className="font-semibold">{lifetimeTotal}</span>
      </p>

      <div className="flex gap-3">
        <button
          onClick={() => setConfirmingRestart(true)}
          className="rounded-full bg-white/80 px-5 py-2 text-sm font-medium text-red-800 shadow ring-1 ring-red-200 hover:bg-white dark:bg-black/30 dark:text-red-200 dark:ring-red-900"
        >
          Restart count
        </button>
        <button
          onClick={() => setShowHistory(true)}
          className="rounded-full bg-white/80 px-5 py-2 text-sm font-medium text-amber-900 shadow ring-1 ring-amber-200 hover:bg-white dark:bg-black/30 dark:text-amber-100 dark:ring-amber-900"
        >
          History ({history.length})
        </button>
      </div>

      {confirmingRestart && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl dark:bg-neutral-900">
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              Restart {label} count?
            </h2>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
              Your current count of <span className="font-semibold">{count}</span> will be saved
              to your history, and the counter will reset to 0.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                onClick={() => setConfirmingRestart(false)}
                className="rounded-lg px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  restart();
                  setConfirmingRestart(false);
                }}
                className="rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
              >
                Restart
              </button>
            </div>
          </div>
        </div>
      )}

      {showHistory && (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/50 sm:items-center">
          <div className="max-h-[75vh] w-full max-w-sm overflow-y-auto rounded-t-2xl bg-white p-6 shadow-2xl dark:bg-neutral-900 sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
                {label} history
              </h2>
              <button
                onClick={() => setShowHistory(false)}
                className="rounded-full px-3 py-1 text-sm text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
              >
                Close
              </button>
            </div>
            {history.length === 0 ? (
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                No past sessions yet. Restart the counter to save your current count here.
              </p>
            ) : (
              <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {history.map((entry, i) => (
                  <li key={i} className="flex items-center justify-between py-3">
                    <span className="text-sm text-neutral-600 dark:text-neutral-400">
                      {formatDateTime(entry.endedAt)}
                    </span>
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {entry.count}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function JapaCounter() {
  const [active, setActive] = useState<MantraKey>('hare-krishna');

  return (
    <main className="flex min-h-screen flex-col items-center bg-gradient-to-b from-amber-50 to-orange-100 px-4 py-10 dark:from-neutral-950 dark:to-neutral-900">
      <h1 className="mb-1 text-2xl font-bold text-red-900 dark:text-amber-100">Japa Counter</h1>
      <p className="mb-8 text-sm text-amber-800/70 dark:text-amber-200/60">
        Type it through the day — a few now, a few later, it all adds up.
      </p>

      <div className="mb-8 flex rounded-full bg-white/70 p-1 shadow-inner dark:bg-black/30">
        {MANTRAS.map((m) => (
          <button
            key={m.key}
            onClick={() => setActive(m.key)}
            className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
              active === m.key
                ? 'bg-red-700 text-white shadow'
                : 'text-red-900/70 dark:text-amber-100/70'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {MANTRAS.map((m) => (
        <MantraCounter key={m.key} mantraKey={m.key} label={m.label} visible={m.key === active} />
      ))}
    </main>
  );
}
