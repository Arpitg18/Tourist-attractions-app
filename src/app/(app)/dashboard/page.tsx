'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import type { Currency, SpendSummary } from '@/types';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

const CURRENCIES: Currency[] = ['SGD', 'USD', 'INR'];

export default function DashboardPage() {
  const [currency, setCurrency] = useState<Currency>('SGD');

  const { data: summary, isLoading } = useQuery<SpendSummary>({
    queryKey: ['summary', 'last30', currency],
    queryFn: () =>
      fetch(`/api/summary?currency=${currency}`).then((r) => r.json()),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value as Currency)}
          className="border rounded-lg px-3 py-1.5 text-sm text-gray-700 bg-white"
        >
          {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-400">Loading...</div>
      ) : summary ? (
        <div className="space-y-6">
          {/* Total spend card */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <p className="text-sm text-gray-500">Total spend (last 30 days)</p>
            <p className="text-4xl font-bold text-gray-900 mt-1">
              {currency} {summary.totalAmount.toFixed(2)}
            </p>
            <p className="text-sm text-gray-400 mt-1">
              {summary.receiptCount} receipts · {summary.expenseCount} expenses
            </p>
          </div>

          {/* Category breakdown */}
          {summary.byCategory.length > 0 && (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h2 className="font-semibold text-gray-700 mb-4">By Category</h2>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={summary.byCategory} dataKey="amount" nameKey="category" cx="50%" cy="50%" outerRadius={80} label={(props) => props.name as string}>
                    {summary.byCategory.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${currency} ${Number(v).toFixed(2)}`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* By store */}
          {summary.byStore.length > 0 && (
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <h2 className="font-semibold text-gray-700 mb-4">By Store</h2>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={summary.byStore}>
                  <XAxis dataKey="storeName" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => `${currency} ${Number(v).toFixed(2)}`} />
                  <Bar dataKey="amount" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {summary.totalAmount === 0 && (
            <div className="text-center py-12 text-gray-400">
              No data yet. Scan a receipt or add an expense to get started.
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
