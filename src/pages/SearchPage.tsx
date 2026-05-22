import { useState, useMemo, useEffect } from "react";
import SEO from "@/components/SEO";
import { useNavigate, useSearchParams } from "react-router-dom";
import { TrendingUp, SearchX, SlidersHorizontal, X, Clock, ChevronLeft, ChevronRight } from "lucide-react";
import { useProducts, useCategories } from "@/hooks/useProducts";
import ProductCard from "@/components/ProductCard";
import BottomNav from "@/components/BottomNav";
import Header from "@/components/Header";
import DesktopLayout from "@/components/DesktopLayout";
import { useSearchHistory } from "@/hooks/useSearchHistory";
import { fuzzyContains } from "@/utils/fuzzyMatch";
const SearchPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const [query, setQuery] = useState(initialQuery);
  const { data: products, isLoading: productsLoading } = useProducts();
  const { data: categories } = useCategories();
  const { history, add: addHistory, remove: removeHistory, clear: clearHistory } = useSearchHistory();

  // Filters
  const [categoryId, setCategoryId] = useState<string>("");
  const [priceMin, setPriceMin] = useState<string>("");
  const [priceMax, setPriceMax] = useState<string>("");
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [filtersOpen, setFiltersOpen] = useState<boolean>(false);

  // Pagination — works in guest mode since useProducts() is fully public.
  const PAGE_SIZE = 24;
  const [page, setPage] = useState(1);

  // Sync URL ?q= → input when navigating to /rechercher?q=...
  useEffect(() => {
    const urlQ = searchParams.get("q") || "";
    if (urlQ !== query) setQuery(urlQ);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Persist queries (>=2 chars) into the search history once they "land" here
  useEffect(() => {
    const q = query.trim();
    if (q.length >= 2) addHistory(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // Base text-matched results (before filters)
  const baseResults = useMemo(() => {
    if (!query.trim() || !products) return [];
    // Tolérant aux fautes de frappe via Levenshtein.
    // Importé en haut du fichier — voir l'import ajouté.
    return products.filter((p) =>
      fuzzyContains(`${p.name} ${p.description || ""}`, query),
    );
  }, [query, products]);

  // Apply filters (category, price min/max, stock)
  const results = useMemo(() => {
    const min = priceMin ? Number(priceMin) : null;
    const max = priceMax ? Number(priceMax) : null;
    return baseResults.filter((p) => {
      if (categoryId && p.category_id !== categoryId) return false;
      const price = (p.sale_price ?? p.price) || 0;
      if (min !== null && !Number.isNaN(min) && price < min) return false;
      if (max !== null && !Number.isNaN(max) && price > max) return false;
      if (inStockOnly && (p.stock ?? 0) <= 0) return false;
      return true;
    });
  }, [baseResults, categoryId, priceMin, priceMax, inStockOnly]);

  // Reset to first page whenever the query / filters change
  useEffect(() => {
    setPage(1);
  }, [query, categoryId, priceMin, priceMax, inStockOnly]);

  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedResults = useMemo(
    () => results.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [results, safePage]
  );

  const activeFiltersCount =
    (categoryId ? 1 : 0) + (priceMin ? 1 : 0) + (priceMax ? 1 : 0) + (inStockOnly ? 1 : 0);

  const resetFilters = () => {
    setCategoryId("");
    setPriceMin("");
    setPriceMax("");
    setInStockOnly(false);
  };

  // Suggestions: show popular/random products when no query
  const suggestions = useMemo(() => {
    if (!products || products.length === 0) return [];
    // Pick up to 8 active products with stock as suggestions
    return products
      .filter((p) => p.is_active && p.stock > 0)
      .slice(0, 8);
  }, [products]);

  return (
    <DesktopLayout>
      <SEO title="Rechercher" description="Recherchez parmi des centaines d'articles bébé sur Baby Booom Wholesaler. Trouvez couches, vêtements, poussettes à prix grossiste." path="/rechercher" />
      <div className="min-h-[100svh] pb-20 lg:pb-0 bg-[#F5F0E8] lg:bg-background">
        {/* Mobile: render the homepage Header (3 lines: menu/logo, search, categories) */}
        <div className="md:hidden">
          <Header />
        </div>

        <main className="pt-[148px] md:pt-16 lg:pt-8 px-4 lg:max-w-[1200px] lg:mx-auto min-h-[calc(100svh-148px)] md:min-h-[calc(100svh-64px)] lg:min-h-[calc(100svh-32px)]">
          {query.trim() ? (
            <>
              {/* Results header — full-width white band under the home header */}
              <div className="-mx-4 lg:mx-0 bg-white border-y border-border/60 lg:rounded-xl lg:border lg:shadow-sm mb-3 min-h-[56px]">
                <div className="flex items-center justify-between gap-3 px-4 lg:px-4 py-3 min-h-[56px]">
                  <h1 className="text-[15px] md:text-base font-semibold text-foreground truncate min-w-0">
                    Résultats pour <span className="text-primary">« {query.trim()} »</span>
                  </h1>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[12px] md:text-sm text-muted-foreground whitespace-nowrap tabular-nums">
                      {productsLoading ? "…" : `${results.length} ${results.length > 1 ? "résultats" : "résultat"}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFiltersOpen((o) => !o)}
                      className={`relative inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-[13px] font-medium border transition-colors ${
                        filtersOpen || activeFiltersCount > 0
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-white text-foreground border-border hover:bg-muted/60"
                      }`}
                    >
                      <SlidersHorizontal size={14} />
                      Filtres
                      {activeFiltersCount > 0 && (
                        <span className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] rounded-full bg-accent-gold text-accent-gold-foreground text-[11px] font-bold px-1">
                          {activeFiltersCount}
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Filters panel */}
              {filtersOpen && (
                <div className="bg-white rounded-xl border border-border p-3 mb-4 shadow-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold text-muted-foreground mb-1.5">
                        Catégorie
                      </label>
                      <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className="w-full h-10 rounded-lg border border-border bg-white px-3 text-[14px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      >
                        <option value="">Toutes les catégories</option>
                        {(categories ?? []).map((c: any) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-muted-foreground mb-1.5">
                        Prix min (FCFA)
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        value={priceMin}
                        onChange={(e) => setPriceMin(e.target.value)}
                        placeholder="0"
                        className="w-full h-10 rounded-lg border border-border bg-white px-3 text-[14px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-muted-foreground mb-1.5">
                        Prix max (FCFA)
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        value={priceMax}
                        onChange={(e) => setPriceMax(e.target.value)}
                        placeholder="—"
                        className="w-full h-10 rounded-lg border border-border bg-white px-3 text-[14px] text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                    </div>
                    <div className="flex items-end">
                      <label className="inline-flex items-center gap-2 cursor-pointer h-10">
                        <input
                          type="checkbox"
                          checked={inStockOnly}
                          onChange={(e) => setInStockOnly(e.target.checked)}
                          className="w-4 h-4 accent-primary"
                        />
                        <span className="text-[14px] text-foreground">En stock uniquement</span>
                      </label>
                    </div>
                  </div>
                  {activeFiltersCount > 0 && (
                    <div className="flex justify-end mt-3">
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="text-[13px] text-primary font-medium hover:underline"
                      >
                        Réinitialiser les filtres
                      </button>
                    </div>
                  )}
                </div>
              )}

              {productsLoading ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-busy="true">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div
                      key={i}
                      className="aspect-square w-full rounded-xl bg-muted/60 animate-pulse"
                    />
                  ))}
                </div>
              ) : results.length > 0 ? (
                <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  {pagedResults.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={{
                        id: product.id,
                        name: product.name,
                        price: product.price,
                        image: product.images?.[0] || "",
                        stock: product.stock,
                        description: product.description || "",
                        categoryId: product.category_id || "",
                        subcategoryId: product.subcategory_id || "",
                        tags: (product as any).tags ?? [],
                      }}
                      directNavigate
                      onTap={() => navigate(`/produit/${product.id}`)}
                    />
                  ))}
                </div>
                {totalPages > 1 && (
                  <nav
                    className="flex items-center justify-center gap-2 mt-6 mb-2"
                    aria-label="Pagination"
                  >
                    <button
                      onClick={() => {
                        setPage((p) => Math.max(1, p - 1));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      disabled={safePage <= 1}
                      className="inline-flex items-center gap-1 h-10 px-3 rounded-full bg-white border border-border text-foreground text-sm font-medium disabled:opacity-40"
                    >
                      <ChevronLeft size={16} /> Préc.
                    </button>
                    <span className="text-sm text-muted-foreground tabular-nums px-2">
                      Page {safePage} / {totalPages}
                    </span>
                    <button
                      onClick={() => {
                        setPage((p) => Math.min(totalPages, p + 1));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      disabled={safePage >= totalPages}
                      className="inline-flex items-center gap-1 h-10 px-3 rounded-full bg-white border border-border text-foreground text-sm font-medium disabled:opacity-40"
                    >
                      Suiv. <ChevronRight size={16} />
                    </button>
                  </nav>
                )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center text-center py-16 px-4">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                    <SearchX size={28} className="text-muted-foreground" strokeWidth={1.8} />
                  </div>
                  <p className="text-[16px] font-semibold text-foreground mb-1">
                    Aucun résultat
                  </p>
                  <p className="text-[14px] text-muted-foreground max-w-[320px]">
                    Nous n'avons rien trouvé pour <span className="font-medium text-foreground">« {query.trim()} »</span>{activeFiltersCount > 0 ? " avec ces filtres" : ""}. Essayez un autre mot-clé{activeFiltersCount > 0 ? " ou retirez des filtres" : ""}.
                  </p>
                  {activeFiltersCount > 0 && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-4 inline-flex items-center gap-2 h-10 px-4 rounded-full bg-primary text-primary-foreground text-[14px] font-semibold"
                    >
                      Réinitialiser les filtres
                    </button>
                  )}

                  {suggestions.length > 0 && (
                    <div className="w-full mt-8">
                      <div className="flex items-center gap-2 mb-3 text-left">
                        <TrendingUp size={16} className="text-primary" />
                        <h3 className="text-sm font-semibold text-foreground">Vous aimerez peut-être</h3>
                      </div>
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        {suggestions.slice(0, 4).map((product) => (
                          <ProductCard
                            key={product.id}
                            product={{
                              id: product.id,
                              name: product.name,
                              price: product.price,
                              image: product.images?.[0] || "",
                              stock: product.stock,
                              description: product.description || "",
                              categoryId: product.category_id || "",
                              subcategoryId: product.subcategory_id || "",
                              tags: (product as any).tags ?? [],
                            }}
                            directNavigate
                            onTap={() => navigate(`/produit/${product.id}`)}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="mt-4">
              {history.length > 0 && (
                <div className="mb-5">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Clock size={16} className="text-primary" />
                      <h3 className="text-sm font-semibold text-foreground">Recherches récentes</h3>
                    </div>
                    <button
                      type="button"
                      onClick={clearHistory}
                      className="text-[12px] text-primary font-medium hover:underline"
                    >
                      Effacer
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {history.map((term) => (
                      <span
                        key={term}
                        className="inline-flex items-center gap-1 h-8 pl-3 pr-1 rounded-full bg-white border border-border text-[13px] text-foreground"
                      >
                        <button
                          type="button"
                          onClick={() => navigate(`/rechercher?q=${encodeURIComponent(term)}`)}
                          className="truncate max-w-[180px]"
                        >
                          {term}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeHistory(term)}
                          className="p-1 text-muted-foreground hover:text-foreground"
                          aria-label={`Retirer ${term}`}
                        >
                          <X size={14} />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2 mb-3">
                <TrendingUp size={16} className="text-primary" />
                <h3 className="text-sm font-semibold text-foreground">Suggestions</h3>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {suggestions.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={{
                      id: product.id,
                      name: product.name,
                      price: product.price,
                      image: product.images?.[0] || "",
                      stock: product.stock,
                      description: product.description || "",
                      categoryId: product.category_id || "",
                      subcategoryId: product.subcategory_id || "",
                      tags: (product as any).tags ?? [],
                    }}
                    directNavigate
                    onTap={() => navigate(`/produit/${product.id}`)}
                  />
                ))}
              </div>
            </div>
          )}
        </main>

        <BottomNav />
      </div>
    </DesktopLayout>
  );
};

export default SearchPage;
