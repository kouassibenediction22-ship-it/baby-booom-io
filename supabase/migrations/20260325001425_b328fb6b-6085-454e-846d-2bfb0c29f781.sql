
INSERT INTO subcategories (name, slug, category_id, sort_order)
VALUES
  ('Sèche-linge', 'seche-linge', (SELECT id FROM categories WHERE slug = 'bain'), 10),
  ('Sacs à langer', 'sacs-a-langer', (SELECT id FROM categories WHERE slug = 'promenade'), 10),
  ('Bonnets', 'bonnets', (SELECT id FROM categories WHERE slug = 'vetements'), 10),
  ('Chaussons', 'chaussons', (SELECT id FROM categories WHERE slug = 'vetements'), 11),
  ('Sorties de bain', 'sorties-de-bain', (SELECT id FROM categories WHERE slug = 'bain'), 11),
  ('Lits parapluies', 'lits-parapluies', (SELECT id FROM categories WHERE slug = 'sommeil'), 10),
  ('Draps & Couvertures', 'draps-couvertures', (SELECT id FROM categories WHERE slug = 'sommeil'), 11)
ON CONFLICT DO NOTHING;
