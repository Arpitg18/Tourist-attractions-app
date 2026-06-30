import { parseReceiptText } from './parser';

const NTUC_SAMPLE = `
NTUC FairPrice
Tampines Mall
Date: 15/06/2025

Amul Butter 500g          $4.95
Nescafe Gold 200g         $12.50
2x Bread Loaf             $3.80
Milk 1L                   $2.80

SUBTOTAL                  $24.05
GST 9%                    $2.16
TOTAL                     $26.21
CASH                      $30.00
CHANGE                    $3.79
`;

const COLD_STORAGE_SAMPLE = `
Cold Storage
VivoCity

Olive Oil 500ml   $8.99
Eggs 10pcs        $3.50
Chicken Breast 500g  $7.20

Total: $19.69
`;

describe('parseReceiptText', () => {
  it('parses store name from first line', () => {
    const result = parseReceiptText(NTUC_SAMPLE);
    expect(result.storeName).toMatch(/NTUC/i);
  });

  it('extracts date correctly', () => {
    const result = parseReceiptText(NTUC_SAMPLE);
    expect(result.date).toBe('2025-06-15');
  });

  it('skips TOTAL/SUBTOTAL/GST/CASH/CHANGE lines', () => {
    const result = parseReceiptText(NTUC_SAMPLE);
    const names = result.items.map((i) => i.name.toLowerCase());
    expect(names).not.toContain(expect.stringMatching(/total|gst|cash|change/i));
  });

  it('extracts items with prices', () => {
    const result = parseReceiptText(NTUC_SAMPLE);
    expect(result.items.length).toBeGreaterThanOrEqual(3);
  });

  it('detects Amul brand', () => {
    const result = parseReceiptText(NTUC_SAMPLE);
    const butterItem = result.items.find((i) => i.name.toLowerCase().includes('butter'));
    expect(butterItem?.brand).toBe('Amul');
  });

  it('computes unit_price_per_base for weighted items', () => {
    const result = parseReceiptText(COLD_STORAGE_SAMPLE);
    const oil = result.items.find((i) => i.name.toLowerCase().includes('olive oil'));
    // 500ml at $8.99 => price per ml = 8.99 / 500
    expect(oil?.unitPricePerBase).toBeCloseTo(8.99 / 500, 4);
  });

  it('defaults currency to SGD for Singapore receipts', () => {
    const result = parseReceiptText(NTUC_SAMPLE);
    expect(result.currency).toBe('SGD');
  });
});
