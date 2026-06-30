'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Currency, PriceComparison } from '@/types';

export default function ComparePage() {
  const [product, setProduct] = useState('');
  const [brand, setBrand] = useState('');
  const [currency, setCurrency] = useState<Currency>('SGD');
  const [search, setSearch] = useState<{ product: string; brand: string; currency: Currency } | null>(null);

  const { data: results, isLoading } = useQuery<PriceComparison[]>({
    queryKey: ['compare', search],
    queryFn: () =>
      fetch(`/api/compare?product=${encodeURIComponent(search!.product)}&brand=${encodeURIComponent(search!.brand)}&currency=${search!.currency}`)
        .then((r) => r.json()),
    enabled: !!search,
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Price Comparison</h1>

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-6 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="text-xs font-medium text-gray-500">Product name</label>
            <input
              className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
              placeholder="e.g. Olive Oil, Milk, Bread"
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') setSearch({ product, brand, currency }); }}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Brand (optional)</label>
            <input
              className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
              placeholder="e.g. Amul, Nestle"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500">Currency</label>
            <select className="mt-1 w-full border rounded-lg px-3 py-2 text-sm" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              <option>SGD</option><option>USD</option><option>INR</option>
            </select>
          </div>
        </div>
        <button
          onClick={() => setSearch({ product, brand, currency })}
          disabled={!product}
          className="w-full bg-blue-600 text-white rounded-xl py-2.5 font-medium hover:bg-blue-700 disabled:opacity-40"
        >
          Compare
        </button>
      </div>

      {isLoading && <div className="text-center py-8 text-gray-400">Searching...</div>}

      {results && results.length === 0 && (
        <div className="text-center py-8 text-gray-400">No results found. Scan more receipts to build price history.</div>
      )}

      {results && results.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-3 border-b bg-gray-50">
            <p className="text-sm text-gray-500">{results.length} price records found</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs text-gray-400 uppercase">
                  <th className="text-left px-5 py-3">Store</th>
                  <th className="text-left px-5 py-3">Brand</th>
                  <th className="text-left px-5 py-3">Unit</th>
                  <th className="text-right px-5 py-3">Unit Price</th>
                  <th className="text-right px-5 py-3">{currency} Price</th>
                  <th className="text-left px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i} className={`border-b last:border-0 ${i === 0 ? 'bg-green-50' : ''}`}>
                    <td className="px-5 py-3 font-medium">
                      {i === 0 && <span className="inline-block mr-1 text-green-600 text-xs font-bold">BEST</span>}
                      {r.storeName}
                    </td>
                    <td className="px-5 py-3 text-gray-500">{r.brand ?? '—'}</td>
                    <td className="px-5 py-3 text-gray-500">{r.unit ?? '—'}</td>
                    <td className="px-5 py-3 text-right">{r.currency} {r.unitPrice.toFixed(2)}</td>
                    <td className="px-5 py-3 text-right font-medium">{currency} {r.convertedPrice.toFixed(2)}</td>
                    <td className="px-5 py-3 text-gray-400">{r.purchasedAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {results.some((r) => r.unitPricePerBase !== null) && (
            <p className="text-xs text-gray-400 px-5 py-2 border-t">
              Tip: Unit prices are normalized per gram/ml where available for a fair comparison.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
