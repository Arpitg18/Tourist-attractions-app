import type { Currency, ParsedItem, ParsedReceipt } from '@/types';

// Unit base values for price-per-base-unit normalization
const UNIT_TO_BASE_GRAMS: Record<string, number> = {
  g: 1,
  gm: 1,
  gms: 1,
  gram: 1,
  grams: 1,
  kg: 1000,
  kgs: 1000,
  kilogram: 1000,
};

const UNIT_TO_BASE_ML: Record<string, number> = {
  ml: 1,
  mls: 1,
  milliliter: 1,
  l: 1000,
  ltr: 1000,
  litre: 1000,
  liter: 1000,
};

// Lines that indicate totals — skip these as items
const SKIP_PATTERNS = /\b(total|subtotal|sub-total|tax|gst|vat|discount|change|cash|card|credit|debit|rounding|saving|savings|member|points|balance|receipt|thank|visit|date|time|cashier|tel|fax|address|reg|pos|trn|rrn|approval)\b/i;

const PRICE_PATTERN = /\$?\s*(\d{1,4}(?:[.,]\d{3})*[.,]\d{2})/;
const DATE_PATTERNS = [
  /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/,
  /(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/,
  /(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+(\d{2,4})/i,
];

const QTY_PATTERNS = [
  /^(\d+(?:\.\d+)?)\s*[xX@]\s*/,        // 2x, 2 x, 2@
  /\s+(\d+(?:\.\d+)?)\s*[xX@]/,         // trailing qty
  /^(\d+(?:\.\d+)?)\s+(kg|g|ml|l|ltr|pcs?|nos?)\s+/i, // qty with unit at start
];

const UNIT_PATTERN = /\b(\d+(?:\.\d+)?)\s*(g|gm|gms|gram|grams|kg|kgs|ml|l|ltr|litre|liter|pcs?|nos?|pack|bottle|can|box|bag)\b/i;

function normalizeItemName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parsePrice(str: string): number | null {
  const match = str.match(PRICE_PATTERN);
  if (!match) return null;
  const cleaned = match[1].replace(/,/g, '');
  const value = parseFloat(cleaned);
  return isNaN(value) ? null : value;
}

function extractDate(lines: string[]): string | null {
  for (const line of lines) {
    for (const pattern of DATE_PATTERNS) {
      const match = line.match(pattern);
      if (match) {
        try {
          const candidate = new Date(line.match(pattern)![0]);
          if (!isNaN(candidate.getTime())) {
            return candidate.toISOString().split('T')[0];
          }
        } catch {
          // continue
        }
      }
    }
  }
  return null;
}

function extractBrand(name: string): { brand: string | null; cleanName: string } {
  // Common grocery brands — extend as needed
  const knownBrands = [
    'Amul', 'Nestle', 'Maggi', 'Kellogs', 'Heinz', 'Knorr',
    'Colgate', 'Dove', 'Pantene', "Lay's", 'Pringles', 'Coke',
    'Pepsi', 'Milo', 'Pokka', 'Meiji', 'F&N', 'Yeo', 'Tiger',
    'Panadol', 'Dettol', 'Fairprice', 'Cold Storage', 'Giant',
    'RedMart', 'Sheng Siong',
  ];

  for (const brand of knownBrands) {
    const re = new RegExp(`\\b${brand}\\b`, 'i');
    if (re.test(name)) {
      return { brand, cleanName: name.replace(re, '').trim() };
    }
  }

  // Heuristic: first ALL-CAPS word on a line may be a brand
  const capsMatch = name.match(/^([A-Z]{2,})\s+(.+)/);
  if (capsMatch) {
    return { brand: capsMatch[1], cleanName: capsMatch[2] };
  }

  return { brand: null, cleanName: name };
}

function computeUnitPricePerBase(
  unitPrice: number,
  quantity: number,
  unit: string | null
): number | null {
  if (!unit) return null;
  const lUnit = unit.toLowerCase();
  if (UNIT_TO_BASE_GRAMS[lUnit]) {
    return unitPrice / (quantity * UNIT_TO_BASE_GRAMS[lUnit]);
  }
  if (UNIT_TO_BASE_ML[lUnit]) {
    return unitPrice / (quantity * UNIT_TO_BASE_ML[lUnit]);
  }
  return null;
}

function detectCurrency(text: string): Currency {
  if (/₹|INR|Rs\.?\s/i.test(text)) return 'INR';
  if (/\$USD|USD/i.test(text)) return 'USD';
  return 'SGD'; // default for Singapore receipts
}

export function parseReceiptText(rawText: string): ParsedReceipt {
  const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);

  // Store name: first non-empty line that's not a number/date/address
  const storeName = lines.find((l) => /[a-zA-Z]{3,}/.test(l) && !DATE_PATTERNS.some((p) => p.test(l))) ?? 'Unknown Store';

  const date = extractDate(lines);
  const currency = detectCurrency(rawText);

  const items: ParsedItem[] = [];

  for (const line of lines) {
    // Skip header/footer/total lines
    if (SKIP_PATTERNS.test(line)) continue;

    const price = parsePrice(line);
    if (price === null) continue;

    // Remove the price from the line to get the item name
    let itemText = line.replace(PRICE_PATTERN, '').trim();

    // Extract quantity
    let quantity = 1;
    let unit: string | null = null;

    for (const qtyPat of QTY_PATTERNS) {
      const m = itemText.match(qtyPat);
      if (m) {
        quantity = parseFloat(m[1]);
        itemText = itemText.replace(qtyPat, '').trim();
        break;
      }
    }

    // Extract unit from item description (e.g. "500g", "1L")
    const unitMatch = itemText.match(UNIT_PATTERN);
    if (unitMatch) {
      quantity = parseFloat(unitMatch[1]);
      unit = unitMatch[2].toLowerCase();
      itemText = itemText.replace(UNIT_PATTERN, '').trim();
    }

    if (!itemText || itemText.length < 2) continue;

    const { brand, cleanName } = extractBrand(itemText);
    const unitPrice = quantity > 1 ? price / quantity : price;
    const unitPricePerBase = computeUnitPricePerBase(unitPrice, quantity, unit);

    items.push({
      name: cleanName || itemText,
      brand,
      quantity,
      unit,
      unitPrice,
      totalPrice: price,
      unitPricePerBase,
    });
  }

  return { storeName, date, items, currency };
}

export { normalizeItemName };
