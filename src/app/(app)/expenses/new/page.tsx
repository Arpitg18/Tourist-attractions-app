'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import type { Currency, ExpenseTemplate } from '@/types';
import { EXPENSE_CATEGORIES } from '@/types';

export default function NewExpensePage() {
  const router = useRouter();
  const [category, setCategory] = useState('Commute');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('SGD');
  const [description, setDescription] = useState('');
  const [personName, setPersonName] = useState('');
  const [comments, setComments] = useState('');
  const [ezLink, setEzLink] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const { data: templates } = useQuery<ExpenseTemplate[]>({
    queryKey: ['expense-templates'],
    queryFn: () => fetch('/api/expense-templates').then((r) => r.json()),
  });

  function applyTemplate(t: ExpenseTemplate) {
    setCategory(t.category);
    setAmount(String(t.amount));
    setCurrency(t.currency);
    setDescription(t.description ?? '');
    setEzLink(t.ez_link_ref ?? '');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category, amount: parseFloat(amount), currency,
        description, personName, comments, ezLinkRef: ezLink, expenseDate: date,
      }),
    });
    if (res.ok) {
      router.push('/dashboard');
    } else {
      setError('Failed to save expense');
      setSaving(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Add Expense</h1>

      {/* Quick templates */}
      {templates && templates.length > 0 && (
        <div className="mb-6">
          <p className="text-xs font-medium text-gray-500 mb-2">Quick templates</p>
          <div className="flex gap-2 flex-wrap">
            {templates.map((t) => (
              <button
                key={t.id}
                onClick={() => applyTemplate(t)}
                className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm hover:bg-blue-100"
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-gray-500">Category</label>
            <select
              className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            >
              {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Date</label>
            <input
              type="date"
              className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Amount</label>
            <input
              type="number"
              step="0.01"
              min="0"
              className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Currency</label>
            <select
              className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
            >
              <option>SGD</option><option>USD</option><option>INR</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-gray-500">Description</label>
          <input
            className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
            placeholder="e.g. MRT to work"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-gray-500">Person (optional)</label>
            <input
              className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
              placeholder="Name"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">EZ-Link card (optional)</label>
            <input
              className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
              placeholder="e.g. EZ-0001"
              value={ezLink}
              onChange={(e) => setEzLink(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-gray-500">Comments</label>
          <textarea
            className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
            rows={2}
            value={comments}
            onChange={(e) => setComments(e.target.value)}
          />
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-blue-600 text-white rounded-xl py-3 font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Expense'}
        </button>
      </form>
    </div>
  );
}
