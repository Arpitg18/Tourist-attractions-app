'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import type { Receipt } from '@/types';

export default function ReceiptDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const { data: receipt, isLoading } = useQuery<Receipt>({
    queryKey: ['receipt', id],
    queryFn: () => fetch(`/api/receipts/${id}`).then((r) => r.json()),
  });

  const [personName, setPersonName] = useState('');
  const [comments, setComments] = useState('');
  const [saved, setSaved] = useState(false);

  if (isLoading) return <div className="text-center py-12 text-gray-400">Loading...</div>;
  if (!receipt) return <div className="text-center py-12 text-red-400">Receipt not found</div>;

  async function handleUpdate() {
    await fetch(`/api/receipts/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ personName: personName || receipt!.person_name, comments: comments || receipt!.comments }),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  const total = receipt.receipt_items?.reduce((s, i) => s + i.total_price, 0) ?? 0;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">{receipt.stores?.name ?? receipt.store_name_raw}</h1>
      <p className="text-gray-400 text-sm mb-6">{receipt.purchased_at} · {receipt.currency}</p>

      {receipt.drive_url && (
        <a href={receipt.drive_url} target="_blank" rel="noreferrer" className="inline-block mb-4 text-blue-500 text-sm underline">
          View original in Google Drive
        </a>
      )}

      {/* Items */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-xs text-gray-400 uppercase">
              <th className="text-left px-5 py-3">Item</th>
              <th className="text-left px-5 py-3">Brand</th>
              <th className="text-right px-5 py-3">Qty</th>
              <th className="text-right px-5 py-3">Unit Price</th>
              <th className="text-right px-5 py-3">Total</th>
            </tr>
          </thead>
          <tbody>
            {receipt.receipt_items?.map((item) => (
              <tr key={item.id} className="border-b last:border-0">
                <td className="px-5 py-3">{item.name}</td>
                <td className="px-5 py-3 text-gray-500">{item.brand ?? '—'}</td>
                <td className="px-5 py-3 text-right">{item.quantity}{item.unit ? ` ${item.unit}` : ''}</td>
                <td className="px-5 py-3 text-right">{item.unit_price.toFixed(2)}</td>
                <td className="px-5 py-3 text-right font-medium">{item.total_price.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-gray-50">
              <td colSpan={4} className="px-5 py-3 font-semibold text-right">Total</td>
              <td className="px-5 py-3 font-bold">{receipt.currency} {total.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Editable metadata */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 space-y-3">
        <div>
          <label className="text-xs font-medium text-gray-500">Person</label>
          <input
            className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
            defaultValue={receipt.person_name ?? ''}
            onChange={(e) => setPersonName(e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-500">Comments</label>
          <textarea
            className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
            rows={2}
            defaultValue={receipt.comments ?? ''}
            onChange={(e) => setComments(e.target.value)}
          />
        </div>
        <button
          onClick={handleUpdate}
          className="w-full bg-blue-600 text-white rounded-xl py-2.5 font-medium hover:bg-blue-700"
        >
          {saved ? 'Saved!' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}
