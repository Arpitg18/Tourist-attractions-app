import Papa from 'papaparse';
import type { Receipt, Expense } from '@/types';

export function generateReceiptItemsCSV(receipts: Receipt[]): string {
  const rows: Record<string, unknown>[] = [];
  for (const receipt of receipts) {
    for (const item of receipt.receipt_items ?? []) {
      rows.push({
        date: receipt.purchased_at,
        store: receipt.stores?.name ?? receipt.store_name_raw ?? '',
        item_name: item.name,
        brand: item.brand ?? '',
        quantity: item.quantity,
        unit: item.unit ?? '',
        unit_price: item.unit_price,
        total_price: item.total_price,
        currency: receipt.currency,
        person: receipt.person_name ?? '',
        ez_link: receipt.ez_link_ref ?? '',
        comments: receipt.comments ?? '',
      });
    }
  }
  return Papa.unparse(rows);
}

export function generateExpensesCSV(expenses: Expense[]): string {
  const rows = expenses.map((e) => ({
    date: e.expense_date,
    category: e.category,
    description: e.description ?? '',
    amount: e.amount,
    currency: e.currency,
    person: e.person_name ?? '',
    ez_link: e.ez_link_ref ?? '',
    comments: e.comments ?? '',
  }));
  return Papa.unparse(rows);
}
