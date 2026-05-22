import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type DbProduct = Tables<"products">;
export type DbCategory = Tables<"categories">;
export type DbSubcategory = Tables<"subcategories">;

// Shared resilient query options.
// - retry 3x with exponential backoff (covers transient network/CDN blips).
// - 30s freshness, 5min GC: avoids stale UI but keeps fast back-nav.
// - refetch on focus/reconnect: invalidates cache when the user returns.
const RESILIENT_QUERY_OPTS = {
  retry: 3,
  retryDelay: (attempt: number) => Math.min(1000 * 2 ** attempt, 8000),
  staleTime: 30_000,
  gcTime: 5 * 60_000,
  refetchOnWindowFocus: true,
  refetchOnReconnect: true,
} as const;

export const useProducts = () =>
  useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, description, price, original_price, sale_price, discount_percent, flash_sale_price, flash_sale_ends_at, stock, stock_alert_threshold, parcel_size, images, category_id, subcategory_id, is_active, is_featured, has_variants, tags, brand_name, badge_label, unit, sort_order, created_at, updated_at, favorites_count, categories(name, icon, slug), subcategories(name, slug)")
        .eq("is_active", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    ...RESILIENT_QUERY_OPTS,
  });

export const useProduct = (id: string) =>
  useQuery({
    queryKey: ["product", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, description, price, original_price, sale_price, discount_percent, flash_sale_price, flash_sale_ends_at, stock, stock_alert_threshold, parcel_size, images, category_id, subcategory_id, is_active, is_featured, has_variants, tags, brand_name, badge_label, unit, sort_order, created_at, updated_at, categories(name, icon, slug), subcategories(name, slug)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
    ...RESILIENT_QUERY_OPTS,
  });

export const useCategories = () =>
  useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*, subcategories(*)")
        .order("sort_order");
      if (error) throw error;
      return data;
    },
    ...RESILIENT_QUERY_OPTS,
  });

export const useDeliveryFees = () =>
  useQuery({
    queryKey: ["delivery_fees"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("delivery_fees")
        .select("*")
        .order("zone_name");
      if (error) throw error;
      return data;
    },
  });

export const useProductSections = () =>
  useQuery({
    queryKey: ["product-sections"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_sections")
        .select("*")
        .eq("is_active", true)
        .order("display_order");
      if (error) throw error;
      return data;
    },
  });

export const useProductsByTag = (tag: string) =>
  useQuery({
    queryKey: ["products-by-tag", tag],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, description, price, original_price, sale_price, discount_percent, flash_sale_price, flash_sale_ends_at, stock, stock_alert_threshold, parcel_size, images, category_id, subcategory_id, is_active, is_featured, has_variants, tags, brand_name, badge_label, unit, sort_order, created_at, updated_at, categories(name, icon, slug)")
        .eq("is_active", true)
        .contains("tags", [tag])
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!tag,
  });

export const formatPrice = (price: number): string =>
  new Intl.NumberFormat("fr-FR").format(price) + " F CFA";
