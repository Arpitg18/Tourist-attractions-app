import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { getFxRates, convert } from '@/lib/fx/rates';
import { normalizeItemName } from '@/lib/ocr/parser';
import type { Currency, PriceComparison } from '@/types';

export async function GET(req: NextRequest) {
  const session = await getServerSession();
  if (!session?.userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const product = searchParams.get('product');
  const brand = searchParams.get('brand');
  const currency = (searchParams.get('currency') ?? 'SGD') as Currency;

  if (!product) return NextResponse.json({ error: 'product required' }, { status: 400 });

  const db = createServerClient();
  const rates = await getFxRates();

  // Fuzzy match using pg_trgm similarity
  const normalizedProduct = normalizeItemName(product);
  let query = db
    .from('receipt_items')
    .select(`
      brand, unit, unit_price, unit_price_per_base, total_price,
      receipts!inner(currency, purchased_at, user_id, stores(name))
    `)
    .eq('receipts.user_id', session.userId)
    .gte('receipts.purchased_at', new Date(Date.now() - 180 * 86400000).toISOString().split('T')[0]);

  // Use trigram similarity filter via RPC or fallback to ilike
  // (Full trigram query requires an RPC function; using ilike here as a safe baseline)
  query = query.ilike('normalized_name', `%${normalizedProduct}%`);

  if (brand) {
    query = query.ilike('brand', `%${brand}%`);
  }

  const { data, error } = await query.order('unit_price', { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const results: PriceComparison[] = (data ?? []).map((row) => {
    // Supabase returns joined row as array when using !inner — normalise to single object
    const receipt = Array.isArray(row.receipts) ? row.receipts[0] : row.receipts;
    const store = Array.isArray(receipt?.stores) ? receipt.stores[0] : receipt?.stores;
    return {
    storeName: store?.name ?? 'Unknown',
    brand: row.brand,
    unit: row.unit,
    unitPrice: row.unit_price,
    unitPricePerBase: row.unit_price_per_base,
    currency: receipt?.currency as Currency,
    purchasedAt: receipt?.purchased_at,
    convertedPrice: convert(row.unit_price, receipt?.currency as Currency, currency, rates),
    displayCurrency: currency,
    };
  });

  return NextResponse.json(results);
}
