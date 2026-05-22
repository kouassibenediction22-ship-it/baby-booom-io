
ALTER TABLE public.product_variants ADD COLUMN IF NOT EXISTS image_url text DEFAULT NULL;
COMMENT ON COLUMN public.product_variants.image_url IS 'Per-variant product image URL';

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS favorites_count integer DEFAULT 0;
COMMENT ON COLUMN public.products.favorites_count IS 'Number of times this product has been favorited';

-- Function to increment favorites_count on insert
CREATE OR REPLACE FUNCTION public.increment_favorites_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  UPDATE products SET favorites_count = favorites_count + 1 WHERE id = NEW.product_id;
  RETURN NEW;
END;
$$;

-- Function to decrement favorites_count on delete
CREATE OR REPLACE FUNCTION public.decrement_favorites_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  UPDATE products SET favorites_count = GREATEST(favorites_count - 1, 0) WHERE id = OLD.product_id;
  RETURN OLD;
END;
$$;

-- Triggers on favorites table
CREATE TRIGGER on_favorite_added
  AFTER INSERT ON public.favorites
  FOR EACH ROW
  EXECUTE FUNCTION public.increment_favorites_count();

CREATE TRIGGER on_favorite_removed
  AFTER DELETE ON public.favorites
  FOR EACH ROW
  EXECUTE FUNCTION public.decrement_favorites_count();
