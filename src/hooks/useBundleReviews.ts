import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type BundleReview = {
  id: string;
  bundle_id: string | null;
  reviewer_name: string;
  rating: number;
  comment: string | null;
  created_at: string;
};

export const useBundleReviews = (bundleId: string | undefined) =>
  useQuery({
    queryKey: ["bundle-reviews", bundleId],
    enabled: !!bundleId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("id, bundle_id, reviewer_name, rating, comment, created_at")
        .eq("bundle_id", bundleId!)
        .eq("is_approved", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as BundleReview[];
    },
  });

export const useSubmitBundleReview = (bundleId: string | undefined) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { reviewer_name: string; rating: number; comment: string }) => {
      if (!bundleId) throw new Error("bundleId required");
      const { error } = await supabase.from("reviews").insert({
        bundle_id: bundleId,
        reviewer_name: input.reviewer_name.trim() || "Client",
        rating: Math.min(5, Math.max(1, input.rating)),
        comment: input.comment.trim() || null,
        is_approved: false,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bundle-reviews", bundleId] });
    },
  });
};