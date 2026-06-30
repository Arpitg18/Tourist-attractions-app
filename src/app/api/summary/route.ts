import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { getFxRates, convert } from '@/lib/fx/rates';
import type { Currency, SpendSummary } from '@/types';

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const start = searchParams.get('start') ?? new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
  const end = searchParams.get('end') ?? new Date().toISOString().split('T')[0];
  const currency = (searchParams.get('currency') ?? 'SGD') as Currency;

  const db = createServerClient();
  const rates = await getFxRates();

  // Fetch receipts with items
  const { data: receipts } = await db
    .from('receipts')
    .select('*, stores(name), receipt_items(total_price)')
    .eq('user_id', session.userId)
    .gte('purchased_at', start)
    .lte('purchased_at', end);

  // Fetch expenses
  const { data: expenses } = await db
    .from('expenses')
    .select('*')
    .eq('user_id', session.userId)
    .gte('expense_date', start)
    .lte('expense_date', end);

  let totalAmount = 0;
  const byStore: Record<string, number> = {};
  const byCategory: Record<string, number> = {};

  for (const receipt of receipts ?? []) {
    const receiptTotal = (receipt.receipt_items ?? []).reduce(
      (sum: number, item: { total_price: number }) => sum + item.total_price, 0
    );
    const converted = convert(receiptTotal, receipt.currency as Currency, currency, rates);
    totalAmount += converted;

    const storeName = receipt.stores?.name ?? receipt.store_name_raw ?? 'Unknown';
    byStore[storeName] = (byStore[storeName] ?? 0) + converted;
    byCategory['Groceries'] = (byCategory['Groceries'] ?? 0) + converted;
  }

  for (const expense of expenses ?? []) {
    const converted = convert(expense.amount, expense.currency as Currency, currency, rates);
    totalAmount += converted;
    byCategory[expense.category] = (byCategory[expense.category] ?? 0) + converted;
  }

  const summary: SpendSummary = {
    totalAmount: Math.round(totalAmount * 100) / 100,
    currency,
    byCategory: Object.entries(byCategory).map(([category, amount]) => ({ category, amount: Math.round(amount * 100) / 100 })),
    byStore: Object.entries(byStore).map(([storeName, amount]) => ({ storeName, amount: Math.round(amount * 100) / 100 })),
    receiptCount: receipts?.length ?? 0,
    expenseCount: expenses?.length ?? 0,
  };

  return NextResponse.json(summary);
}
