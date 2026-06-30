-- Enable trigram extension for fuzzy product name matching
create extension if not exists pg_trgm;

-- Stores
create table stores (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  normalized_name text not null unique,
  created_at timestamptz default now()
);
create index stores_normalized_name_trgm on stores using gin (normalized_name gin_trgm_ops);

-- Receipts
create table receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  store_id uuid references stores,
  store_name_raw text,
  purchased_at date not null,
  currency text not null default 'SGD',
  drive_file_id text,
  drive_url text,
  ocr_raw_text text,
  person_name text,
  comments text,
  ez_link_ref text,
  created_at timestamptz default now()
);
create index receipts_user_id on receipts (user_id);
create index receipts_purchased_at on receipts (purchased_at);

-- Receipt line items
create table receipt_items (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid references receipts on delete cascade not null,
  name text not null,
  normalized_name text not null,
  brand text,
  quantity numeric not null default 1,
  unit text,                           -- g, ml, pcs, kg, L, etc.
  unit_price numeric not null,
  unit_price_per_base numeric,         -- price per base unit (per g or per ml) for fair comparison
  total_price numeric not null,
  created_at timestamptz default now()
);
create index receipt_items_receipt_id on receipt_items (receipt_id);
create index receipt_items_normalized_name_trgm on receipt_items using gin (normalized_name gin_trgm_ops);
create index receipt_items_normalized_name on receipt_items (normalized_name);

-- Manual expenses
create table expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  category text not null,
  amount numeric not null,
  currency text not null default 'SGD',
  description text,
  person_name text,
  comments text,
  ez_link_ref text,
  expense_date date not null,
  created_at timestamptz default now()
);
create index expenses_user_id on expenses (user_id);
create index expenses_expense_date on expenses (expense_date);

-- Expense templates (recurring expenses)
create table expense_templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  label text not null,
  category text not null,
  amount numeric not null,
  currency text not null default 'SGD',
  description text,
  ez_link_ref text,
  created_at timestamptz default now()
);

-- Budgets
create table budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  category text not null,
  monthly_limit numeric not null,
  currency text not null default 'SGD',
  created_at timestamptz default now(),
  unique (user_id, category)
);

-- User profiles (Drive folder per user, display currency preference)
create table user_profiles (
  id uuid primary key references auth.users,
  drive_folder_id text,
  display_currency text not null default 'SGD',
  created_at timestamptz default now()
);

-- FX rate cache
create table fx_rates (
  base_currency text not null,
  target_currency text not null,
  rate numeric not null,
  fetched_at timestamptz default now(),
  primary key (base_currency, target_currency)
);

-- Row Level Security
alter table receipts enable row level security;
alter table receipt_items enable row level security;
alter table expenses enable row level security;
alter table expense_templates enable row level security;
alter table budgets enable row level security;
alter table user_profiles enable row level security;

create policy "users_own_receipts" on receipts for all using (auth.uid() = user_id);
create policy "users_own_receipt_items" on receipt_items for all
  using (exists (select 1 from receipts r where r.id = receipt_id and r.user_id = auth.uid()));
create policy "users_own_expenses" on expenses for all using (auth.uid() = user_id);
create policy "users_own_templates" on expense_templates for all using (auth.uid() = user_id);
create policy "users_own_budgets" on budgets for all using (auth.uid() = user_id);
create policy "users_own_profile" on user_profiles for all using (auth.uid() = id);

-- fx_rates is public read (no user data)
alter table fx_rates enable row level security;
create policy "fx_rates_public_read" on fx_rates for select using (true);
create policy "fx_rates_service_write" on fx_rates for all using (auth.role() = 'service_role');
