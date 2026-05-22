
-- Add variant columns to order_items
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS variant_id UUID REFERENCES public.product_variants(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS variant_size TEXT,
  ADD COLUMN IF NOT EXISTS variant_color TEXT,
  ADD COLUMN IF NOT EXISTS variant_color_hex TEXT,
  ADD COLUMN IF NOT EXISTS variant_gender TEXT,
  ADD COLUMN IF NOT EXISTS sale_price INTEGER,
  ADD COLUMN IF NOT EXISTS discount_percent INTEGER;

-- Update the handle_order_delivered trigger to also decrement variant stock
CREATE OR REPLACE FUNCTION public.handle_order_delivered()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.status = 'delivered' AND (OLD.status IS DISTINCT FROM 'delivered') THEN
    NEW.completed_at = now();
    
    -- Decrement variant stock for items with variant_id
    UPDATE product_variants SET 
      stock_quantity = GREATEST(stock_quantity - sub.qty, 0)
    FROM (
      SELECT variant_id, SUM(quantity) as qty 
      FROM order_items 
      WHERE order_id = NEW.id AND variant_id IS NOT NULL
      GROUP BY variant_id
    ) sub
    WHERE product_variants.id = sub.variant_id;
    
    -- Update parent product stock as SUM of variant stocks (for variant products)
    UPDATE products SET
      stock = COALESCE(vs.total_stock, 0),
      updated_at = now()
    FROM (
      SELECT pv.product_id, SUM(pv.stock_quantity) as total_stock
      FROM product_variants pv
      WHERE pv.product_id IN (
        SELECT DISTINCT oi.product_id FROM order_items oi 
        WHERE oi.order_id = NEW.id AND oi.variant_id IS NOT NULL AND oi.product_id IS NOT NULL
      )
      GROUP BY pv.product_id
    ) vs
    WHERE products.id = vs.product_id;
    
    -- Decrement stock for non-variant products (original logic)
    INSERT INTO stock_movements (product_id, quantity_change, movement_type, reason, order_id, new_stock)
    SELECT 
      oi.product_id, -oi.quantity, 'sale', 'vente', NEW.id,
      GREATEST(p.stock - oi.quantity, 0)
    FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = NEW.id AND oi.product_id IS NOT NULL AND oi.variant_id IS NULL;
    
    UPDATE products SET 
      stock = GREATEST(stock - sub.qty, 0), updated_at = now()
    FROM (
      SELECT product_id, SUM(quantity) as qty 
      FROM order_items WHERE order_id = NEW.id AND product_id IS NOT NULL AND variant_id IS NULL
      GROUP BY product_id
    ) sub
    WHERE products.id = sub.product_id;
    
    -- Stock movements for variant items too
    INSERT INTO stock_movements (product_id, quantity_change, movement_type, reason, order_id, new_stock)
    SELECT 
      oi.product_id, -oi.quantity, 'sale', 'vente (variante)', NEW.id,
      GREATEST(p.stock - oi.quantity, 0)
    FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = NEW.id AND oi.product_id IS NOT NULL AND oi.variant_id IS NOT NULL;
    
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
$function$;
