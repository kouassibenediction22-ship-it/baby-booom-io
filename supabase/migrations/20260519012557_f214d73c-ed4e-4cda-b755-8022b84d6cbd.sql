INSERT INTO public.product_sections (slug, label, icon, color_hex, is_active, display_order)
VALUES ('livraison_gratuite', 'Livraison gratuite', 'Truck', '#FFD700', true, 8)
ON CONFLICT (slug) DO UPDATE SET label = EXCLUDED.label, icon = EXCLUDED.icon, color_hex = EXCLUDED.color_hex, is_active = true;