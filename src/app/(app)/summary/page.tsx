'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import type { Currency, SpendSummary } from '@/types';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316'];

function today() { return new Date().toISOString().split('T')[0]; }
function daysAgo(n: number) { return new Date(Date.now() - n * 86400000).toISOString().split('T')[0]; }

export default function SummaryPage() {
  const [start, setStart] = useState(daysAgo(30));
  const [end, setEnd] = useState(today());
  const [currency, setCurrency] = useState<Currency>('SGD');

  const { data: summary, isLoading, refetch } = useQuery<SpendSummary>({
    queryKey: ['summary', start, end, currency],
    queryFn: () => fetch(`/api/summary?start=${start}&end=${end}&currency=${currency}`).then((r) => r.json()),
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Spend Summary</h1>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-6 grid grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label className="text-xs text-gray-500">From</label>
          <input type="date" className="mt-1 w-full border rounded-lg px-2 py-1.5 text-sm" value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div>
          <label className="text-xs text-gray-500">To</label>
          <input type="date" className="mt-1 w-full border rounded-lg px-2 py-1.5 text-sm" value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
        <div>
          <label className="text-xs text-gray-500">Currency</label>
          <select className="mt-1 w-full border rounded-lg px-2 py-1.5 text-sm" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
            <option>SGD</option><option>USD</option><option>INR</option>
          </select>
        </div>
        <div className="flex items-end">
          <button onClick={() => refetch()} className="w-full bg-blue-600 text-white rounded-lg py-1.5 text-sm hover:bg-blue-700">Apply</button>
        </div>

        {/* Quick presets */}
        <div className="col-span-2 md:col-span-4 flex gap-2 flex-wrap">
          {[
            { label: 'Last 7 days', start: daysAgo(7) },
            { label: 'Last 30 days', start: daysAgo(30) },
            { label: 'Last 90 days', start: daysAgo(90) },
          ].map(({ label, start: s }) => (
            <button key={label} onClick={() => { setStart(s); setEnd(today()); }} className="text-xs px-3 py-1 bg-gray-100 rounded-full hover:bg-gray-200">{label}</button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : summary ? (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Total spend</p>
            <p className="text-4xl font-bold text-gray-900 mt-1">{currency} {summary.totalAmount.toFixed(2)}</p>
            <p className="text-sm text-gray-400 mt-1">{summary.receiptCount} receipts · {summary.expenseCount} expenses</p>
          </div>

          {summary.byCategory.length > 0 && (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h2 className="font-semibold text-gray-700 mb-4">By Category</h2>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={summary.byCategory} dataKey="amount" nameKey="category" cx="50%" cy="50%" outerRadius={90}
                    label={(props) => `${props.name} ${((props.percent ?? 0) * 100).toFixed(0)}%`} labelLine={false}>
                    {summary.byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v) => `${currency} ${Number(v).toFixed(2)}`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {summary.byStore.length > 0 && (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h2 className="font-semibold text-gray-700 mb-4">By Store</h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={summary.byStore} layout="vertical">
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="storeName" tick={{ fontSize: 11 }} width={100} />
                  <Tooltip formatter={(v) => `${currency} ${Number(v).toFixed(2)}`} />
                  <Bar dataKey="amount" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
