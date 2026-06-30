import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { generatePDF } from '@/lib/export/pdf';
import { generateReceiptItemsCSV, generateExpensesCSV } from '@/lib/export/csv';
import type { Currency } from '@/types';

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const type = searchParams.get('type') ?? 'pdf';
  const start = searchParams.get('start') ?? new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0];
  const end = searchParams.get('end') ?? new Date().toISOString().split('T')[0];
  const currency = (searchParams.get('currency') ?? 'SGD') as Currency;

  const db = createServerClient();

  const [{ data: receipts }, { data: expenses }] = await Promise.all([
    db.from('receipts').select('*, stores(*), receipt_items(*)')
      .eq('user_id', session.userId).gte('purchased_at', start).lte('purchased_at', end),
    db.from('expenses').select('*')
      .eq('user_id', session.userId).gte('expense_date', start).lte('expense_date', end),
  ]);

  if (type === 'csv') {
    const itemsCSV = generateReceiptItemsCSV(receipts ?? []);
    const expensesCSV = generateExpensesCSV(expenses ?? []);
    // Return a zip-like combined response as JSON with two CSV strings
    return NextResponse.json({ receipts: itemsCSV, expenses: expensesCSV });
  }

  const blob = generatePDF(receipts ?? [], expenses ?? [], currency, { start, end });
  const arrayBuffer = await blob.arrayBuffer();

  return new NextResponse(arrayBuffer, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="receipt-report-${start}-${end}.pdf"`,
    },
  });
}
