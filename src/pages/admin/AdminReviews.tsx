import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Star, Check, X, Trash2 } from "lucide-react";
import { toast } from "sonner";

const AdminReviews = () => {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"pending" | "approved" | "all">("pending");

  const { data: reviews, isLoading } = useQuery({
    queryKey: ["admin-reviews", filter],
    queryFn: async () => {
      let q = supabase
        .from("reviews")
        .select("*, products(name, images)")
        .order("created_at", { ascending: false });
      if (filter === "pending") q = q.eq("is_approved", false);
      if (filter === "approved") q = q.eq("is_approved", true);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  const approveMut = useMutation({
    mutationFn: async ({ id, approve }: { id: string; approve: boolean }) => {
      const { error } = await supabase.from("reviews").update({ is_approved: approve }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
      toast.success("Avis mis à jour");
    },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("reviews").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
      toast.success("Avis supprimé");
    },
  });

  const filters: { id: "pending" | "approved" | "all"; label: string }[] = [
    { id: "pending", label: "En attente" },
    { id: "approved", label: "Approuvés" },
    { id: "all", label: "Tous" },
  ];

  return (
    <div className="space-y-5">
      <h2 className="text-[20px] font-bold text-foreground">Gestion des avis</h2>

      {/* Filter tabs */}
      <div className="bg-white rounded-2xl border border-border p-4 shadow-sm">
        <p className="text-[15px] font-semibold text-foreground mb-3">Filtrer par statut</p>
        <div className="flex gap-2 flex-wrap">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-5 py-2.5 rounded-xl text-[15px] font-semibold transition-colors ${
                filter === f.id ? "bg-[#4a7fa5] text-white" : "bg-white text-foreground border border-border"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <p className="text-[15px] text-muted-foreground">Chargement...</p>
      ) : !reviews || reviews.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border p-6 shadow-sm text-center">
          <p className="text-[15px] text-muted-foreground">Aucun avis {filter === "pending" ? "en attente" : ""}.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => {
            const product = review.products as any;
            return (
              <div key={review.id} className="bg-white rounded-2xl p-5 border border-border shadow-sm">
                <div className="flex items-start gap-3">
                  {product?.images?.[0] && (
                    <img src={product.images[0]} alt="" className="w-14 h-14 rounded-xl object-cover flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-[16px] font-semibold text-foreground">{review.reviewer_name}</span>
                      <span className="text-[13px] text-muted-foreground">
                        {new Date(review.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                      </span>
                    </div>
                    {product?.name && (
                      <p className="text-[14px] text-muted-foreground truncate">{product.name}</p>
                    )}
                    <div className="flex items-center gap-0.5 my-1.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} size={16} className={i < review.rating ? "text-orange-400 fill-orange-400" : "text-gray-300"} />
                      ))}
                    </div>
                    {review.comment && (
                      <p className="text-[15px] text-muted-foreground leading-relaxed">{review.comment}</p>
                    )}
                    <span className={`inline-block mt-2 text-[13px] font-semibold px-3 py-1 rounded-full ${
                      review.is_approved ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                    }`}>
                      {review.is_approved ? "Approuvé" : "En attente"}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 mt-4 justify-end">
                  {!review.is_approved && (
                    <button
                      onClick={() => approveMut.mutate({ id: review.id, approve: true })}
                      className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[15px] font-medium bg-green-500 text-white hover:bg-green-600 transition-colors"
                    >
                      <Check size={16} /> Approuver
                    </button>
                  )}
                  {review.is_approved && (
                    <button
                      onClick={() => approveMut.mutate({ id: review.id, approve: false })}
                      className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[15px] font-medium bg-yellow-500 text-white hover:bg-yellow-600 transition-colors"
                    >
                      <X size={16} /> Rejeter
                    </button>
                  )}
                  <button
                    onClick={() => {
                      if (confirm("Supprimer cet avis ?")) deleteMut.mutate(review.id);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[15px] font-medium bg-red-500 text-white hover:bg-red-600 transition-colors"
                  >
                    <Trash2 size={16} /> Supprimer
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminReviews;
