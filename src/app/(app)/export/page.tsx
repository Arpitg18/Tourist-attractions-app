'use client';

import { useState } from 'react';
import type { Currency } from '@/types';

function today() { return new Date().toISOString().split('T')[0]; }
function daysAgo(n: number) { return new Date(Date.now() - n * 86400000).toISOString().split('T')[0]; }

export default function ExportPage() {
  const [start, setStart] = useState(daysAgo(30));
  const [end, setEnd] = useState(today());
  const [currency, setCurrency] = useState<Currency>('SGD');
  const [exporting, setExporting] = useState(false);

  async function handleExport(type: 'pdf' | 'csv') {
    setExporting(true);
    const url = `/api/export?type=${type}&start=${start}&end=${end}&currency=${currency}`;
    const res = await fetch(url);
    if (!res.ok) { setExporting(false); return; }

    if (type === 'pdf') {
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `receipt-report-${start}-${end}.pdf`;
      a.click();
    } else {
      const { receipts, expenses } = await res.json();
      downloadText(receipts, `receipt-items-${start}-${end}.csv`, 'text/csv');
      downloadText(expenses, `expenses-${start}-${end}.csv`, 'text/csv');
    }
    setExporting(false);
  }

  function downloadText(content: string, name: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Export</h1>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-gray-500">From</label>
            <input type="date" className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">To</label>
            <input type="date" className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className="text-xs font-medium text-gray-500">Display currency</label>
            <select className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              <option>SGD</option><option>USD</option><option>INR</option>
            </select>
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            onClick={() => handleExport('pdf')}
            disabled={exporting}
            className="flex-1 bg-blue-600 text-white rounded-xl py-3 font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            Export PDF
          </button>
          <button
            onClick={() => handleExport('csv')}
            disabled={exporting}
            className="flex-1 bg-emerald-600 text-white rounded-xl py-3 font-medium hover:bg-emerald-700 disabled:opacity-50"
          >
            Export CSV
          </button>
        </div>

        <p className="text-xs text-gray-400 text-center">
          CSV exports two files: receipt line items and manual expenses.
        </p>
      </div>
    </div>
  );
}
