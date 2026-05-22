import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type BundleItemRow = {
  id: string;
  bundle_id: string;
  product_id: string;
  variant_id: string | null;
  quantity: number;
  sort_order: number;
  is_required: boolean;
  product?: {
    id: string;
    name: string;
    price: number;
    sale_price: number | null;
    images: string[] | null;
    stock: number;
    has_variants: boolean;
    description: string | null;
    category_id: string | null;
    subcategory_id: string | null;
    parcel_size?: string | null;
  } | null;
  variant?: {
    id: string;
    size: string | null;
    age?: string | null;
    color: string | null;
    color_hex: string | null;
    gender: string | null;
    price_override: number | null;
    sale_price_override: number | null;
    image_url: string | null;
    stock_quantity: number;
  } | null;
};

export type BundleRow = {
  id: string;
  name: string;
  slug: string;
  description: string;
  cover_image: string | null;
  price: number;
  original_price: number | null;
  is_active: boolean;
  is_customizable: boolean;
  sort_order: number | null;
  tags: string[] | null;
  collage_layout?: string | null;
  bundle_category_id?: string | null;
  created_at: string;
  updated_at: string;
  items?: BundleItemRow[];
};

const ITEM_SELECT = `
  id, bundle_id, product_id, variant_id, quantity, sort_order, is_required,
  product:products!bundle_items_product_id_fkey (
    id, name, price, sale_price, images, stock, has_variants, description, category_id, subcategory_id, parcel_size
  ),
  variant:product_variants!bundle_items_variant_id_fkey (
    id, size, age, color, color_hex, gender, price_override, sale_price_override, image_url, stock_quantity
  )
`;

export const usePublicBundles = () =>
  useQuery({
    queryKey: ["bundles-public"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bundles")
        .select(`*, items:bundle_items(${ITEM_SELECT})`)
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = (data ?? []) as unknown as BundleRow[];
      // sort items inside each bundle
      rows.forEach((b) => {
        b.items = (b.items ?? []).sort(
          (a, c) => (a.sort_order ?? 0) - (c.sort_order ?? 0),
        );
      });
      return rows;
    },
  });

export const useAdminBundles = () =>
  useQuery({
    queryKey: ["bundles-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bundles")
        .select(`*, items:bundle_items(${ITEM_SELECT})`)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = (data ?? []) as unknown as BundleRow[];
      rows.forEach((b) => {
        b.items = (b.items ?? []).sort(
          (a, c) => (a.sort_order ?? 0) - (c.sort_order ?? 0),
        );
      });
      return rows;
    },
  });

export const useBundle = (slug: string) =>
  useQuery({
    queryKey: ["bundle", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bundles")
        .select(`*, items:bundle_items(${ITEM_SELECT})`)
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();
      if (error) throw error;
      if (data) {
        const row = data as unknown as BundleRow;
        row.items = (row.items ?? []).sort(
          (a, c) => (a.sort_order ?? 0) - (c.sort_order ?? 0),
        );
        return row;
      }
      return null;
    },
    enabled: !!slug,
  });

/** Compute the implicit "original" price by summing each item's effective unit price × quantity */
export const computeBundleSum = (b: BundleRow): number => {
  if (!b.items?.length) return 0;
  return b.items.reduce((acc, it) => {
    const p = it.product;
    if (!p) return acc;
    const variantPrice =
      it.variant?.sale_price_override ??
      it.variant?.price_override ??
      null;
    const productPrice = p.sale_price ?? p.price;
    const unit = variantPrice ?? productPrice;
    return acc + unit * (it.quantity || 1);
  }, 0);
};

export type BundleCategoryRow = {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
};

export const useBundleCategories = (onlyActive = true) =>
  useQuery({
    queryKey: ["bundle-categories", onlyActive],
    queryFn: async () => {
      let q = supabase
        .from("bundle_categories" as any)
        .select("id, name, slug, sort_order, is_active")
        .order("sort_order", { ascending: true });
      if (onlyActive) q = q.eq("is_active", true);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as BundleCategoryRow[];
    },
  });
