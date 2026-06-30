export type Currency = 'USD' | 'INR' | 'SGD';

export interface Store {
  id: string;
  name: string;
  normalized_name: string;
  created_at: string;
}

export interface Receipt {
  id: string;
  user_id: string;
  store_id: string | null;
  store_name_raw: string | null;
  purchased_at: string;
  currency: Currency;
  drive_file_id: string | null;
  drive_url: string | null;
  ocr_raw_text: string | null;
  person_name: string | null;
  comments: string | null;
  ez_link_ref: string | null;
  created_at: string;
  stores?: Store;
  receipt_items?: ReceiptItem[];
}

export interface ReceiptItem {
  id: string;
  receipt_id: string;
  name: string;
  normalized_name: string;
  brand: string | null;
  quantity: number;
  unit: string | null;
  unit_price: number;
  unit_price_per_base: number | null;
  total_price: number;
  created_at: string;
}

export interface Expense {
  id: string;
  user_id: string;
  category: string;
  amount: number;
  currency: Currency;
  description: string | null;
  person_name: string | null;
  comments: string | null;
  ez_link_ref: string | null;
  expense_date: string;
  created_at: string;
}

export interface ExpenseTemplate {
  id: string;
  user_id: string;
  label: string;
  category: string;
  amount: number;
  currency: Currency;
  description: string | null;
  ez_link_ref: string | null;
}

export interface Budget {
  id: string;
  user_id: string;
  category: string;
  monthly_limit: number;
  currency: Currency;
}

export interface UserProfile {
  id: string;
  drive_folder_id: string | null;
  display_currency: Currency;
}

export interface FxRate {
  base_currency: Currency;
  target_currency: Currency;
  rate: number;
  fetched_at: string;
}

// OCR parsing result
export interface ParsedReceipt {
  storeName: string;
  date: string | null;
  items: ParsedItem[];
  currency: Currency;
}

export interface ParsedItem {
  name: string;
  brand: string | null;
  quantity: number;
  unit: string | null;
  unitPrice: number;
  totalPrice: number;
  unitPricePerBase: number | null;
}

// Summary API response
export interface SpendSummary {
  totalAmount: number;
  currency: Currency;
  byCategory: { category: string; amount: number }[];
  byStore: { storeName: string; amount: number }[];
  receiptCount: number;
  expenseCount: number;
}

// Price comparison
export interface PriceComparison {
  storeName: string;
  brand: string | null;
  unit: string | null;
  unitPrice: number;
  unitPricePerBase: number | null;
  currency: Currency;
  purchasedAt: string;
  convertedPrice: number;
  displayCurrency: Currency;
}

export const EXPENSE_CATEGORIES = [
  'Groceries',
  'Commute',
  'Transport',
  'Dining',
  'Healthcare',
  'Utilities',
  'Entertainment',
  'Shopping',
  'Travel',
  'Other',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];
