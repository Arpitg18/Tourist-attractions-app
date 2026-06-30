'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { Currency, ParsedItem, ParsedReceipt } from '@/types';

interface EditableItem extends ParsedItem {
  _key: string;
}

export default function UploadReceiptPage() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<'upload' | 'confirm' | 'saving'>('upload');
  const [parsed, setParsed] = useState<ParsedReceipt | null>(null);
  const [driveFileId, setDriveFileId] = useState('');
  const [driveUrl, setDriveUrl] = useState('');
  const [ocrRaw, setOcrRaw] = useState('');
  const [items, setItems] = useState<EditableItem[]>([]);
  const [storeName, setStoreName] = useState('');
  const [date, setDate] = useState('');
  const [currency, setCurrency] = useState<Currency>('SGD');
  const [personName, setPersonName] = useState('');
  const [comments, setComments] = useState('');
  const [ezLink, setEzLink] = useState('');
  const [error, setError] = useState('');

  async function handleFile(file: File) {
    setError('');
    setStep('upload');

    // 1. Upload to Drive
    const fd = new FormData();
    fd.append('file', file);
    const upRes = await fetch('/api/drive/upload', { method: 'POST', body: fd });
    if (!upRes.ok) { setError('Upload failed'); return; }
    const { fileId, webViewLink } = await upRes.json();
    setDriveFileId(fileId);
    setDriveUrl(webViewLink);

    // 2. OCR
    const ocrRes = await fetch('/api/ocr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileId }),
    });
    if (!ocrRes.ok) { setError('OCR failed'); return; }
    const { rawText, parsed: p } = await ocrRes.json();
    setOcrRaw(rawText);
    setParsed(p);
    setStoreName(p.storeName);
    setDate(p.date ?? new Date().toISOString().split('T')[0]);
    setCurrency(p.currency);
    setItems(p.items.map((item: ParsedItem, i: number) => ({ ...item, _key: String(i) })));
    setStep('confirm');
  }

  async function handleSave() {
    setStep('saving');
    const res = await fetch('/api/receipts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        storeName, purchasedAt: date, currency, driveFileId, driveUrl,
        ocrRawText: ocrRaw, personName, comments, ezLinkRef: ezLink,
        items: items.map(({ name, brand, quantity, unit, unitPrice, totalPrice, unitPricePerBase }) => ({
          name, brand, quantity, unit, unitPrice, totalPrice, unitPricePerBase,
        })),
      }),
    });
    if (res.ok) {
      router.push('/dashboard');
    } else {
      setError('Save failed');
      setStep('confirm');
    }
  }

  function updateItem(key: string, field: keyof ParsedItem, value: string | number | null) {
    setItems((prev) => prev.map((it) => it._key === key ? { ...it, [field]: value } : it));
  }

  function removeItem(key: string) {
    setItems((prev) => prev.filter((it) => it._key !== key));
  }

  function addItem() {
    setItems((prev) => [...prev, {
      _key: String(Date.now()), name: '', brand: null, quantity: 1, unit: null,
      unitPrice: 0, totalPrice: 0, unitPricePerBase: null,
    }]);
  }

  if (step === 'upload') {
    return (
      <div>
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Scan Receipt</h1>
        <div
          className="border-2 border-dashed border-blue-300 rounded-2xl p-12 text-center cursor-pointer hover:bg-blue-50 transition"
          onClick={() => fileRef.current?.click()}
        >
          <div className="text-5xl mb-4">📷</div>
          <p className="text-gray-600 font-medium">Tap to take a photo or upload an image</p>
          <p className="text-sm text-gray-400 mt-1">JPG, PNG, HEIC supported</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
          />
        </div>
        {error && <p className="mt-4 text-red-500 text-sm">{error}</p>}

        <p className="text-center text-gray-400 text-sm mt-4">Processing may take a few seconds...</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Confirm Receipt</h1>

      {/* Store + date */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-4 grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs font-medium text-gray-500">Store</label>
          <input
            className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
            value={storeName}
            onChange={(e) => setStoreName(e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-500">Date</label>
          <input
            type="date"
            className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
            value={date}
            onChange={(e) => setDate(e.target.value)}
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
        <div>
          <label className="text-xs font-medium text-gray-500">Person (optional)</label>
          <input
            className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
            placeholder="e.g. John"
            value={personName}
            onChange={(e) => setPersonName(e.target.value)}
          />
        </div>
        <div className="col-span-2">
          <label className="text-xs font-medium text-gray-500">EZ-Link card (optional)</label>
          <input
            className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
            placeholder="e.g. EZ-0001"
            value={ezLink}
            onChange={(e) => setEzLink(e.target.value)}
          />
        </div>
        <div className="col-span-2">
          <label className="text-xs font-medium text-gray-500">Comments</label>
          <textarea
            className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
            rows={2}
            value={comments}
            onChange={(e) => setComments(e.target.value)}
          />
        </div>
      </div>

      {/* Items table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-xs text-gray-400 uppercase">
              <th className="text-left px-4 py-3">Item</th>
              <th className="text-left px-4 py-3">Brand</th>
              <th className="text-right px-4 py-3">Qty</th>
              <th className="text-left px-4 py-3">Unit</th>
              <th className="text-right px-4 py-3">Unit Price</th>
              <th className="text-right px-4 py-3">Total</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item._key} className="border-b last:border-0">
                <td className="px-4 py-2">
                  <input className="border-b border-dashed border-gray-300 w-full focus:outline-none focus:border-blue-400 bg-transparent"
                    value={item.name} onChange={(e) => updateItem(item._key, 'name', e.target.value)} />
                </td>
                <td className="px-4 py-2">
                  <input className="border-b border-dashed border-gray-300 w-24 focus:outline-none focus:border-blue-400 bg-transparent"
                    value={item.brand ?? ''} onChange={(e) => updateItem(item._key, 'brand', e.target.value || null)} />
                </td>
                <td className="px-4 py-2 text-right">
                  <input type="number" className="border-b border-dashed border-gray-300 w-12 text-right focus:outline-none focus:border-blue-400 bg-transparent"
                    value={item.quantity} onChange={(e) => updateItem(item._key, 'quantity', parseFloat(e.target.value))} />
                </td>
                <td className="px-4 py-2">
                  <input className="border-b border-dashed border-gray-300 w-12 focus:outline-none focus:border-blue-400 bg-transparent"
                    value={item.unit ?? ''} onChange={(e) => updateItem(item._key, 'unit', e.target.value || null)} />
                </td>
                <td className="px-4 py-2 text-right">
                  <input type="number" step="0.01" className="border-b border-dashed border-gray-300 w-20 text-right focus:outline-none focus:border-blue-400 bg-transparent"
                    value={item.unitPrice} onChange={(e) => updateItem(item._key, 'unitPrice', parseFloat(e.target.value))} />
                </td>
                <td className="px-4 py-2 text-right font-medium">{item.totalPrice.toFixed(2)}</td>
                <td className="px-2 py-2">
                  <button onClick={() => removeItem(item._key)} className="text-red-400 hover:text-red-600 text-xs">✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button onClick={addItem} className="w-full py-3 text-blue-500 text-sm hover:bg-blue-50 rounded-b-2xl">
          + Add item
        </button>
      </div>

      {error && <p className="mb-4 text-red-500 text-sm">{error}</p>}

      <div className="flex gap-3">
        <button onClick={() => setStep('upload')} className="flex-1 border rounded-xl py-3 text-gray-600 hover:bg-gray-50">
          Re-scan
        </button>
        <button
          onClick={handleSave}
          disabled={step === 'saving'}
          className="flex-1 bg-blue-600 text-white rounded-xl py-3 font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {step === 'saving' ? 'Saving...' : 'Save Receipt'}
        </button>
      </div>
    </div>
  );
}
