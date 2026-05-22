import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ReviewStats {
  [productId: string]: { avg: number; count: number };
}

export const useReviewStats = () =>
  useQuery({
    queryKey: ["review-stats"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("product_id, rating")
        .eq("is_approved", true);
      if (error) throw error;

      const map: ReviewStats = {};
      for (const r of data || []) {
        if (!r.product_id) continue;
        if (!map[r.product_id]) map[r.product_id] = { avg: 0, count: 0 };
        map[r.product_id].count++;
        map[r.product_id].avg += r.rating;
      }
      for (const id of Object.keys(map)) {
        map[id].avg = map[id].avg / map[id].count;
      }
      return map;
    },
    staleTime: 60_000,
  });
