import type { Currency } from '@/types';
import { createServerClient } from '@/lib/supabase/server';

const CURRENCIES: Currency[] = ['USD', 'INR', 'SGD'];
const CACHE_TTL_HOURS = 24;

export async function getFxRates(): Promise<Record<string, number>> {
  const db = createServerClient();

  // Check cache
  const { data: cached } = await db
    .from('fx_rates')
    .select('*')
    .gte('fetched_at', new Date(Date.now() - CACHE_TTL_HOURS * 3600 * 1000).toISOString());

  if (cached && cached.length >= CURRENCIES.length * (CURRENCIES.length - 1)) {
    const rates: Record<string, number> = {};
    for (const row of cached) {
      rates[`${row.base_currency}_${row.target_currency}`] = row.rate;
    }
    return rates;
  }

  // Fetch fresh rates (base: USD)
  const res = await fetch(
    `https://v6.exchangerate-api.com/v6/${process.env.EXCHANGERATE_API_KEY}/latest/USD`
  );
  if (!res.ok) throw new Error('Failed to fetch exchange rates');
  const data = await res.json();

  const pairs: { base_currency: string; target_currency: string; rate: number }[] = [];
  for (const base of CURRENCIES) {
    for (const target of CURRENCIES) {
      if (base === target) continue;
      const baseToUSD = base === 'USD' ? 1 : 1 / data.conversion_rates[base];
      const rate = baseToUSD * data.conversion_rates[target];
      pairs.push({ base_currency: base, target_currency: target, rate });
    }
  }

  await db.from('fx_rates').upsert(pairs);

  const rates: Record<string, number> = {};
  for (const p of pairs) {
    rates[`${p.base_currency}_${p.target_currency}`] = p.rate;
  }
  return rates;
}

export function convert(amount: number, from: Currency, to: Currency, rates: Record<string, number>): number {
  if (from === to) return amount;
  const key = `${from}_${to}`;
  const rate = rates[key];
  if (!rate) throw new Error(`No rate for ${key}`);
  return Math.round(amount * rate * 100) / 100;
}
