import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { normalizeItemName } from '@/lib/ocr/parser';
import type { Currency } from '@/types';

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const start = searchParams.get('start');
  const end = searchParams.get('end');

  const db = createServerClient();
  let query = db
    .from('receipts')
    .select('*, stores(*), receipt_items(*)')
    .eq('user_id', session.userId)
    .order('purchased_at', { ascending: false });

  if (start) query = query.gte('purchased_at', start);
  if (end) query = query.lte('purchased_at', end);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const {
    storeName,
    purchasedAt,
    currency,
    driveFileId,
    driveUrl,
    ocrRawText,
    personName,
    comments,
    ezLinkRef,
    items,
  } = body;

  const db = createServerClient();

  // Upsert store
  const normalizedStore = normalizeItemName(storeName);
  const { data: store } = await db
    .from('stores')
    .upsert({ name: storeName, normalized_name: normalizedStore }, { onConflict: 'normalized_name' })
    .select()
    .single();

  // Insert receipt
  const { data: receipt, error: receiptError } = await db
    .from('receipts')
    .insert({
      user_id: session.userId,
      store_id: store?.id,
      store_name_raw: storeName,
      purchased_at: purchasedAt,
      currency: currency as Currency,
      drive_file_id: driveFileId,
      drive_url: driveUrl,
      ocr_raw_text: ocrRawText,
      person_name: personName,
      comments,
      ez_link_ref: ezLinkRef,
    })
    .select()
    .single();

  if (receiptError) return NextResponse.json({ error: receiptError.message }, { status: 500 });

  // Insert items
  if (items?.length) {
    const itemRows = items.map((item: {
      name: string; brand?: string; quantity: number; unit?: string;
      unitPrice: number; totalPrice: number; unitPricePerBase?: number;
    }) => ({
      receipt_id: receipt.id,
      name: item.name,
      normalized_name: normalizeItemName(item.name),
      brand: item.brand ?? null,
      quantity: item.quantity,
      unit: item.unit ?? null,
      unit_price: item.unitPrice,
      unit_price_per_base: item.unitPricePerBase ?? null,
      total_price: item.totalPrice,
    }));
    await db.from('receipt_items').insert(itemRows);
  }

  return NextResponse.json(receipt, { status: 201 });
}
