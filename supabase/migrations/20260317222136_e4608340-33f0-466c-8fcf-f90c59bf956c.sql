
-- Add unit field to products
ALTER TABLE products ADD COLUMN IF NOT EXISTS unit text DEFAULT 'pièce';

-- Price history table
CREATE TABLE IF NOT EXISTS price_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  price_type text NOT NULL,
  price integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE price_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage price_history" ON price_history FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Stock entries (bons d'entrée)
CREATE TABLE IF NOT EXISTS stock_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_number text NOT NULL DEFAULT '',
  entry_date date NOT NULL DEFAULT CURRENT_DATE,
  supplier text DEFAULT '',
  comment text DEFAULT '',
  total_amount integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE stock_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage stock_entries" ON stock_entries FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE TABLE IF NOT EXISTS stock_entry_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id uuid NOT NULL REFERENCES stock_entries(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id),
  quantity integer NOT NULL DEFAULT 0,
  unit_price integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE stock_entry_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage stock_entry_items" ON stock_entry_items FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Stock exits (bons de sortie)
CREATE TABLE IF NOT EXISTS stock_exits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exit_number text NOT NULL DEFAULT '',
  exit_date date NOT NULL DEFAULT CURRENT_DATE,
  client text DEFAULT '',
  discount_percent numeric DEFAULT 0,
  comment text DEFAULT '',
  total_amount integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE stock_exits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage stock_exits" ON stock_exits FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE TABLE IF NOT EXISTS stock_exit_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exit_id uuid NOT NULL REFERENCES stock_exits(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id),
  quantity integer NOT NULL DEFAULT 0,
  unit_price integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE stock_exit_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage stock_exit_items" ON stock_exit_items FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Expenses
CREATE TABLE IF NOT EXISTS expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  amount integer NOT NULL DEFAULT 0,
  category text NOT NULL DEFAULT 'divers',
  description text DEFAULT '',
  attachment_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage expenses" ON expenses FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Enhance stock_movements
ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS order_id uuid REFERENCES orders(id);
ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS movement_type text DEFAULT 'manual';
ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS new_stock integer DEFAULT 0;
ALTER TABLE stock_movements ADD COLUMN IF NOT EXISTS unit_price integer DEFAULT 0;

-- Auto-generate entry numbers
CREATE OR REPLACE FUNCTION public.generate_entry_number()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.entry_number = 'BE-' || to_char(now(), 'YYYYMMDD') || '-' || LPAD(FLOOR(random() * 10000)::TEXT, 4, '0');
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS set_entry_number ON stock_entries;
CREATE TRIGGER set_entry_number BEFORE INSERT ON stock_entries FOR EACH ROW EXECUTE FUNCTION public.generate_entry_number();

-- Auto-generate exit numbers
CREATE OR REPLACE FUNCTION public.generate_exit_number()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.exit_number = 'BS-' || to_char(now(), 'YYYYMMDD') || '-' || LPAD(FLOOR(random() * 10000)::TEXT, 4, '0');
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS set_exit_number ON stock_exits;
CREATE TRIGGER set_exit_number BEFORE INSERT ON stock_exits FOR EACH ROW EXECUTE FUNCTION public.generate_exit_number();

-- Updated_at triggers
DROP TRIGGER IF EXISTS update_stock_entries_updated_at ON stock_entries;
CREATE TRIGGER update_stock_entries_updated_at BEFORE UPDATE ON stock_entries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_stock_exits_updated_at ON stock_exits;
CREATE TRIGGER update_stock_exits_updated_at BEFORE UPDATE ON stock_exits FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
DROP TRIGGER IF EXISTS update_expenses_updated_at ON expenses;
CREATE TRIGGER update_expenses_updated_at BEFORE UPDATE ON expenses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Storage bucket for expense attachments
INSERT INTO storage.buckets (id, name, public) VALUES ('expense-attachments', 'expense-attachments', true) ON CONFLICT DO NOTHING;
