import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const KEY = "large_parcel_category_ids";

export const useLargeParcelCategoryIds = () =>
  useQuery({
    queryKey: ["site_settings", KEY],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", KEY)
        .maybeSingle();
      if (error) throw error;
      if (!data?.value) return [] as string[];
      try {
        const parsed = JSON.parse(data.value);
        return Array.isArray(parsed) ? (parsed as string[]) : [];
      } catch {
        return [];
      }
    },
  });

export const saveLargeParcelCategoryIds = async (ids: string[]) => {
  const value = JSON.stringify(ids);
  // Try update first
  const { data: existing } = await supabase
    .from("site_settings")
    .select("id")
    .eq("key", KEY)
    .maybeSingle();
  if (existing?.id) {
    const { error } = await supabase
      .from("site_settings")
      .update({ value, updated_at: new Date().toISOString() })
      .eq("id", existing.id);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("site_settings")
      .insert({ key: KEY, value });
    if (error) throw error;
  }
};

export type LargeProductLike = {
  parcel_size?: string | null;
  category_id?: string | null;
} | null | undefined;

export const isLargeProduct = (
  product: LargeProductLike,
  largeCategoryIds: string[],
): boolean => {
  if (!product) return false;
  if (product.parcel_size === "large") return true;
  if (product.category_id && largeCategoryIds.includes(product.category_id))
    return true;
  return false;
};