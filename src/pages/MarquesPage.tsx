import { useState, useEffect } from "react";
import SEO from "@/components/SEO";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Package, Star, ChevronLeft, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/hooks/useProducts";
import { useCart } from "@/context/CartContext";
import { toast } from "sonner";
import BottomNav from "@/components/BottomNav";

const PAGE_SIZE = 24;

const MarquesPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialBrand = searchParams.get("brand");
  const initialPage = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
  const { addToCart } = useCart();
  const [activeBrand, setActiveBrand] = useState<string | null>(initialBrand);
  const [page, setPage] = useState(initialPage);

  useEffect(() => {
    if (initialBrand) setActiveBrand(initialBrand);
  }, [initialBrand]);

  // Sync local page state with URL ?page= param
  useEffect(() => {
    const urlPage = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    if (urlPage !== page) setPage(urlPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Helper: update URL query (preserves brand, sets/removes page)
  const updateUrl = (nextBrand: string | null, nextPage: number) => {
    const params = new URLSearchParams(searchParams);
    if (nextBrand) params.set("brand", nextBrand);
    else params.delete("brand");
    if (nextPage > 1) params.set("page", String(nextPage));
    else params.delete("page");
    setSearchParams(params, { replace: false });
  };

  const goToPage = (n: number) => {
    setPage(n);
    updateUrl(activeBrand, n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const selectBrand = (b: string | null) => {
    setActiveBrand(b);
    setPage(1);
    updateUrl(b, 1);
  };

  // 1) Lightweight query: brand list + per-brand counts (cached 5 min)
  const { data: brandStats } = useQuery({
    queryKey: ["brand-stats"],
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("brand_name")
        .not("brand_name", "is", null)
        .eq("is_active", true);
      if (error) throw error;
      const counts = new Map<string, number>();
      (data || []).forEach((row: any) => {
        if (row.brand_name) counts.set(row.brand_name, (counts.get(row.brand_name) || 0) + 1);
      });
      const brands = Array.from(counts.keys()).sort();
      const total = (data || []).length;
      return { brands, counts, total };
    },
  });

  const brands = brandStats?.brands || [];
  const totalAll = brandStats?.total || 0;

  // 2) Paginated query: only the products of the current page (DB-side range)
  const currentPageRequested = Math.max(1, page);
  const from = (currentPageRequested - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const { data: pageData, isLoading } = useQuery({
    queryKey: ["brand-products-page", activeBrand, currentPageRequested],
    queryFn: async () => {
      let q = supabase
        .from("products")
        .select("*", { count: "exact" })
        .not("brand_name", "is", null)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .range(from, to);
      if (activeBrand) q = q.eq("brand_name", activeBrand);
      const { data, error, count } = await q;
      if (error) throw error;
      return { items: data || [], count: count || 0 };
    },
    placeholderData: (prev) => prev,
  });

  const paginated = pageData?.items || [];
  const filteredCount = pageData?.count ?? (activeBrand ? (brandStats?.counts.get(activeBrand) || 0) : totalAll);
  const totalPages = Math.max(1, Math.ceil(filteredCount / PAGE_SIZE));
  const currentPage = Math.min(currentPageRequested, totalPages);

  const handleAdd = (e: React.MouseEvent, p: typeof paginated[0]) => {
    e.stopPropagation();
    addToCart({
      id: p.id, name: p.name, price: p.price,
      image: p.images?.[0] || "", stock: p.stock,
      categoryId: p.category_id || "", subcategoryId: p.subcategory_id || "",
      description: p.description || "",
    });
    toast.success("Ajouté au panier");
  };

  return (
    <div className="min-h-screen bg-[#F5F0E8] pb-20">
      <SEO title="Nos Marques" description="Découvrez toutes les marques bébé disponibles chez Baby Booom Wholesaler : Pampers, Chicco, et plus encore." path="/marques" />
      <header className="fixed top-0 left-0 right-0 z-50 flex items-center h-[56px] px-4 gap-3" style={{ backgroundColor: "#4a7fa5" }}>
        <button onClick={() => navigate(-1)} className="text-white"><ArrowLeft size={22} /></button>
        <h1 className="text-white font-semibold text-[18px] flex-1">Nos Marques</h1>
      </header>

      <main className="pt-[60px] px-3">
        {/* Brand chips */}
        {brands.length > 0 && (
          <div className="flex gap-2 overflow-x-auto scrollbar-hide py-3">
            <button
              onClick={() => selectBrand(null)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${!activeBrand ? "bg-foreground text-background" : "bg-white text-foreground border border-border"}`}
            >
              Toutes ({totalAll})
            </button>
            {brands.map((b) => {
              const count = brandStats?.counts.get(b) || 0;
              return (
                <button
                  key={b}
                  onClick={() => selectBrand(activeBrand === b ? null : b)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1 ${activeBrand === b ? "bg-[#6C3EBF] text-white" : "bg-white text-foreground border border-border"}`}
                >
                  <Star size={12} /> {b} ({count})
                </button>
              );
            })}
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 gap-2 mt-2">
            {[1,2,3,4].map((i) => <div key={i} className="h-[200px] bg-white rounded-xl animate-pulse" />)}
          </div>
        ) : filteredCount === 0 ? (
          <p className="text-center text-muted-foreground mt-10 text-sm">
            {brands.length === 0 ? "Aucun produit de marque n'a encore été étiqueté" : "Aucun produit trouvé pour cette marque"}
          </p>
        ) : (
          <>
          <div className="flex items-center justify-between mt-2 mb-2 px-1">
            <p className="text-[11px] text-muted-foreground">
              {filteredCount} produit{filteredCount > 1 ? "s" : ""}
              {activeBrand && <> · <span className="font-semibold text-foreground">{activeBrand}</span></>}
            </p>
            {totalPages > 1 && (
              <p className="text-[11px] text-muted-foreground">Page {currentPage} / {totalPages}</p>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {paginated.map((p) => (
              <div key={p.id} onClick={() => navigate(`/produit/${p.id}`)} className="bg-white rounded-xl overflow-hidden border border-[#e0e0e0] cursor-pointer active:scale-[0.97] transition-transform">
                <div className="relative aspect-square bg-muted">
                  {p.images?.[0] ? (
                    <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" loading="lazy" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center"><Package size={28} className="text-muted-foreground" /></div>
                  )}
                  {p.brand_name && (
                    <span className="absolute top-1 left-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full text-white bg-[#6C3EBF]">
                      {p.brand_name}
                    </span>
                  )}
                  {p.badge_label && (
                    <span className="absolute top-1 right-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full text-white bg-foreground">
                      {p.badge_label}
                    </span>
                  )}
                  <button
                    onClick={(e) => handleAdd(e, p)}
                    className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-foreground text-background flex items-center justify-center shadow-md"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <div className="p-2">
                  <p className="text-xs font-medium text-foreground line-clamp-2 leading-snug">{p.name}</p>
                  <p className="text-[#4a6fa5] font-bold text-xs mt-1">{formatPrice(p.price)}</p>
                  {p.stock <= 5 && p.stock > 0 && (
                    <p className="text-[9px] text-orange-500 font-medium mt-0.5">{p.stock} restants</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6 mb-4">
              <button
                onClick={() => goToPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="h-9 w-9 rounded-full bg-white border border-border flex items-center justify-center disabled:opacity-40 active:scale-95 transition"
                aria-label="Page précédente"
              >
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: totalPages }).slice(0, 5).map((_, i) => {
                // Show first 2, current, last 2 with ellipsis logic for many pages
                let pageNum = i + 1;
                if (totalPages > 5) {
                  if (currentPage <= 3) pageNum = i + 1;
                  else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                  else pageNum = currentPage - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => goToPage(pageNum)}
                    className={`h-9 min-w-9 px-2 rounded-full text-xs font-semibold transition ${
                      currentPage === pageNum
                        ? "bg-[#4a7fa5] text-white"
                        : "bg-white border border-border text-foreground"
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => goToPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="h-9 w-9 rounded-full bg-white border border-border flex items-center justify-center disabled:opacity-40 active:scale-95 transition"
                aria-label="Page suivante"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
          </>
        )}
      </main>
      <BottomNav />
    </div>
  );
};

export default MarquesPage;
