import { useState } from "react";
import { Heart, MoreVertical, ShoppingBag, Star, X, Package } from "lucide-react";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/* ─── Heart favorite button ─── */
export const HeartFavButton = ({
  productId,
  className = "",
}: {
  productId: string;
  className?: string;
}) => {
  const { isFavorite, toggleFavorite } = useFavoriteIds();
  const isFav = isFavorite(productId);

  const handleToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await toggleFavorite(productId);
  };

  return (
    <button
      onClick={handleToggle}
      className={`w-7 h-7 rounded-full bg-white/80 backdrop-blur flex items-center justify-center shadow-sm transition-all duration-200 hover:scale-110 opacity-0 group-hover:opacity-100 ${className}`}
    >
      <Heart
        size={14}
        className={isFav ? "text-red-500 fill-red-500" : "text-gray-500"}
        fill={isFav ? "currentColor" : "none"}
      />
    </button>
  );
};

/* ─── Stock badge ─── */
export const StockBadge = ({ stock }: { stock: number }) => (
  <span
    className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full text-white ${
      stock <= 5 ? "bg-destructive" : stock <= 15 ? "bg-amber-500" : "bg-primary"
    }`}
  >
    {stock <= 0 ? "Rupture" : `${stock} en stock`}
  </span>
);

/* ─── 3-dot info popover ─── */
export const ProductInfoDots = ({ productId }: { productId: string }) => {
  const [open, setOpen] = useState(false);

  const { data: soldCount } = useQuery({
    queryKey: ["sold-count", productId],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("order_items")
        .select("quantity", { count: "exact" })
        .eq("product_id", productId);
      if (error) return 0;
      return data?.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
    },
  });

  const { data: reviews } = useQuery({
    queryKey: ["reviews-summary", productId],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("rating, comment, reviewer_name")
        .eq("product_id", productId)
        .eq("is_approved", true)
        .order("created_at", { ascending: false })
        .limit(3);
      if (error) return { count: 0, avg: 0, items: [] };
      const count = data.length;
      const avg = count > 0 ? data.reduce((s, r) => s + r.rating, 0) / count : 0;
      return { count, avg, items: data };
    },
  });

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen(!open);
  };

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={handleToggle}
        className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-muted transition-colors"
      >
        <MoreVertical size={14} className="text-muted-foreground" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-[70]" onClick={handleClose} />
          <div
            className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[80] bg-white rounded-2xl p-5 w-[320px] animate-in fade-in zoom-in-95 duration-200 shadow-elevated"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[15px] font-bold text-foreground">Infos produit</h3>
              <button
                onClick={handleClose}
                className="w-8 h-8 rounded-full bg-muted flex items-center justify-center hover:bg-border transition-colors"
              >
                <X size={16} className="text-muted-foreground" />
              </button>
            </div>

            {/* Sold count card */}
            <div className="flex items-center gap-3 p-3.5 rounded-xl mb-3 bg-primary/10">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-primary">
                <ShoppingBag size={18} className="text-white" />
              </div>
              <div>
                <p className="text-[20px] font-extrabold text-foreground leading-none">
                  {soldCount !== undefined ? soldCount : "—"}
                </p>
                <p className="text-[12px] text-muted-foreground mt-0.5">Produits vendus</p>
              </div>
            </div>

            {/* Reviews card */}
            <div className="p-3.5 rounded-xl bg-amber-50">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-amber-500">
                  <Star size={18} className="text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[20px] font-extrabold text-foreground leading-none">
                      {reviews ? reviews.avg.toFixed(1) : "—"}
                    </span>
                    <span className="text-[13px] text-muted-foreground font-medium">/5</span>
                  </div>
                  <p className="text-[12px] text-muted-foreground mt-0.5">{reviews?.count ?? 0} avis clients</p>
                </div>
              </div>

              {reviews && reviews.count > 0 && (
                <div className="flex items-center gap-0.5 mb-3">
                  {Array.from({ length: 5 }).map((_, j) => (
                    <Star
                      key={j}
                      size={16}
                      className={j < Math.round(reviews.avg) ? "text-yellow-400 fill-yellow-400" : "text-gray-300"}
                    />
                  ))}
                </div>
              )}

              {reviews && reviews.items.length > 0 ? (
                <div className="space-y-2 max-h-[180px] overflow-y-auto">
                  {reviews.items.map((r, i) => (
                    <div key={i} className="bg-white rounded-lg p-3 border border-amber-100">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[12px] font-semibold text-foreground">{r.reviewer_name}</span>
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, j) => (
                            <Star key={j} size={10} className={j < r.rating ? "text-yellow-400 fill-yellow-400" : "text-gray-200"} />
                          ))}
                        </div>
                      </div>
                      {r.comment && (
                        <p className="text-[12px] text-muted-foreground leading-relaxed">{r.comment}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[12px] text-muted-foreground italic text-center py-2">Aucun avis pour le moment</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};