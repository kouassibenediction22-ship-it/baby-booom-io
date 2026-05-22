
-- 1. Add completed_at to orders
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS completed_at timestamptz;

-- 2. Create activity_logs table
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action_type text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  description text,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage activity_logs" ON public.activity_logs
  FOR ALL TO public USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "System can insert activity_logs" ON public.activity_logs
  FOR INSERT TO public WITH CHECK (true);

-- 3. Create erp_snapshots table
CREATE TABLE IF NOT EXISTS public.erp_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  snapshot_date date NOT NULL UNIQUE,
  total_revenue integer DEFAULT 0,
  total_expenses integer DEFAULT 0,
  gross_profit integer DEFAULT 0,
  net_profit integer DEFAULT 0,
  total_orders integer DEFAULT 0,
  completed_orders integer DEFAULT 0,
  cancelled_orders integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.erp_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage erp_snapshots" ON public.erp_snapshots
  FOR ALL TO public USING (has_role(auth.uid(), 'admin'));

-- 4. Trigger: auto stock decrement + activity log on delivered
CREATE OR REPLACE FUNCTION public.handle_order_delivered()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status = 'delivered' AND (OLD.status IS DISTINCT FROM 'delivered') THEN
    NEW.completed_at = now();
    
    INSERT INTO stock_movements (product_id, quantity_change, movement_type, reason, order_id, new_stock)
    SELECT 
      oi.product_id, -oi.quantity, 'sale', 'vente', NEW.id,
      GREATEST(p.stock - oi.quantity, 0)
    FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = NEW.id AND oi.product_id IS NOT NULL;
    
    UPDATE products SET 
      stock = GREATEST(stock - sub.qty, 0), updated_at = now()
    FROM (
      SELECT product_id, SUM(quantity) as qty 
      FROM order_items WHERE order_id = NEW.id AND product_id IS NOT NULL
      GROUP BY product_id
    ) sub
    WHERE products.id = sub.product_id;
    
    INSERT INTO activity_logs (action_type, entity_type, entity_id, description, metadata)
    VALUES ('order_delivered', 'order', NEW.id, 
      'Commande ' || NEW.order_number || ' effectuée',
      jsonb_build_object('total', NEW.total, 'customer', NEW.customer_name));
  END IF;
  
  IF OLD.status IS DISTINCT FROM NEW.status AND NEW.status != 'delivered' THEN
    INSERT INTO activity_logs (action_type, entity_type, entity_id, description, metadata)
    VALUES ('order_status_changed', 'order', NEW.id,
      'Commande ' || NEW.order_number || ': ' || OLD.status::text || ' → ' || NEW.status::text,
      jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status));
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_order_status_change ON public.orders;
CREATE TRIGGER on_order_status_change
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_order_delivered();

-- 5. Trigger for new order logging
CREATE OR REPLACE FUNCTION public.log_order_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO activity_logs (action_type, entity_type, entity_id, description, metadata)
  VALUES ('order_created', 'order', NEW.id,
    'Nouvelle commande ' || NEW.order_number || ' de ' || NEW.customer_name,
    jsonb_build_object('total', NEW.total, 'customer', NEW.customer_name, 'city', NEW.customer_city));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_order_created ON public.orders;
CREATE TRIGGER on_order_created
  AFTER INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.log_order_created();

-- 6. Trigger for expense logging
CREATE OR REPLACE FUNCTION public.log_expense_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO activity_logs (action_type, entity_type, entity_id, description, metadata)
    VALUES ('expense_added', 'expense', NEW.id,
      'Dépense: ' || COALESCE(NEW.description, NEW.category) || ' - ' || NEW.amount || ' FCFA',
      jsonb_build_object('amount', NEW.amount, 'category', NEW.category));
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO activity_logs (action_type, entity_type, entity_id, description, metadata)
    VALUES ('expense_updated', 'expense', NEW.id,
      'Dépense modifiée: ' || COALESCE(NEW.description, NEW.category),
      jsonb_build_object('amount', NEW.amount, 'old_amount', OLD.amount));
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO activity_logs (action_type, entity_type, entity_id, description, metadata)
    VALUES ('expense_deleted', 'expense', OLD.id,
      'Dépense supprimée: ' || COALESCE(OLD.description, OLD.category),
      jsonb_build_object('amount', OLD.amount));
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_expense_change ON public.expenses;
CREATE TRIGGER on_expense_change
  AFTER INSERT OR UPDATE OR DELETE ON public.expenses
  FOR EACH ROW
  EXECUTE FUNCTION public.log_expense_change();

-- 7. Enable realtime for activity_logs
ALTER PUBLICATION supabase_realtime ADD TABLE public.activity_logs;
