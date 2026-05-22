import { useState, useMemo, useEffect, useRef } from "react";
import SEO from "@/components/SEO";
import { useNavigate, useSearchParams, Navigate, useNavigationType } from "react-router-dom";
import { ArrowLeft, ChevronDown, Filter, Search, Package, Home, SlidersHorizontal, Heart, Clock, X } from "lucide-react";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useSearchHistory } from "@/hooks/useSearchHistory";
import { trackSearch } from "@/lib/meta-pixel";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { motion, AnimatePresence } from "framer-motion";
import { getCategoryIcon } from "@/lib/category-icons";
import { useCategories, useProducts } from "@/hooks/useProducts";
import ProductCard from "@/components/ProductCard";
import BottomNav from "@/components/BottomNav";
import DesktopLayout from "@/components/DesktopLayout";
import DesktopCategorySidebar from "@/components/DesktopCategorySidebar";
import { useGoBack } from "@/hooks/useGoBack";


const PRICE_RANGES = [
  { label: "Tous les prix", min: 0, max: Infinity },
  { label: "0 – 5 000 FCFA", min: 0, max: 5000 },
  { label: "5 000 – 15 000 FCFA", min: 5000, max: 15000 },
  { label: "15 000 – 30 000 FCFA", min: 15000, max: 30000 },
  { label: "30 000+ FCFA", min: 30000, max: Infinity },
];

const STOCK_OPTIONS = [
  { label: "Tous", value: "all" },
  { label: "En stock", value: "in_stock" },
  { label: "Rupture de stock", value: "out_of_stock" },
];

const CategoriesPage = () => {
  const navigate = useNavigate();
  const goBack = useGoBack();
  const [searchParams] = useSearchParams();
  const navigationType = useNavigationType();
  const selectedCatSlug = searchParams.get("cat");
  const selectedSubSlug = searchParams.get("sub");

  const { data: categories, isLoading: categoriesLoading } = useCategories();
  const { data: products, isLoading: productsLoading } = useProducts();

  // Filter state
  const [priceRange, setPriceRange] = useState(0);
  const [stockFilter, setStockFilter] = useState("all");
  const [openCats, setOpenCats] = useState<string[]>([]);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const { favoritesCount } = useFavoriteIds();
  const { history, add: addHistory, remove: removeHistory, clear: clearHistory } = useSearchHistory();
  const subStripRef = useRef<HTMLDivElement>(null);
  const activeChipRef = useRef<HTMLButtonElement>(null);

  // ── Persist last selected category + sub-category so we can restore
  //    when the user reloads the page or comes back from cart/product page.
  const LAST_CAT_KEY = "bb_categories_last_cat";
  const LAST_SUB_PREFIX = "bb_categories_last_sub:"; // per-category sub memory

  // Save current selection to localStorage every time it changes
  useEffect(() => {
    if (!selectedCatSlug) return;
    try {
      localStorage.setItem(LAST_CAT_KEY, selectedCatSlug);
      if (selectedSubSlug) {
        localStorage.setItem(LAST_SUB_PREFIX + selectedCatSlug, selectedSubSlug);
      }
    } catch {}
  }, [selectedCatSlug, selectedSubSlug]);

  // On first mount, if a cat is selected but no sub is in the URL,
  // restore the last sub from localStorage (only on push navigation,
  // never override the user explicitly choosing "all").
  const didRestoreRef = useRef(false);
  useEffect(() => {
    if (didRestoreRef.current) return;
    if (!selectedCatSlug || selectedSubSlug) {
      didRestoreRef.current = true;
      return;
    }
    try {
      const lastSub = localStorage.getItem(LAST_SUB_PREFIX + selectedCatSlug);
      if (lastSub) {
        navigate(`/categories?cat=${selectedCatSlug}&sub=${lastSub}`, { replace: true });
      }
    } catch {}
    didRestoreRef.current = true;
  }, [selectedCatSlug, selectedSubSlug, navigate]);

  // Auto-scroll the subcategory strip so the active chip is visible
  useEffect(() => {
    if (!selectedSubSlug) return;
    // Wait for chips to render, then center the active one
    const t = setTimeout(() => {
      const chip = activeChipRef.current;
      const strip = subStripRef.current;
      if (!chip || !strip) return;
      const stripRect = strip.getBoundingClientRect();
      const chipRect = chip.getBoundingClientRect();
      const offset = (chipRect.left - stripRect.left) - (stripRect.width / 2) + (chipRect.width / 2);
      strip.scrollBy({ left: offset, behavior: "smooth" });
      // Only force-scroll the page on user-initiated navigations (PUSH/REPLACE),
      // never on browser back/forward (POP) so we keep the previous position.
      if (navigationType !== "POP") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, 120);
    return () => clearTimeout(t);
  }, [selectedSubSlug, selectedCatSlug, navigationType]);

  // Listen for desktop header filter events
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail.price !== undefined) setPriceRange(detail.price);
      if (detail.stock !== undefined) setStockFilter(detail.stock);
    };
    window.addEventListener("desktop-filter", handler);
    return () => window.removeEventListener("desktop-filter", handler);
  }, []);

  // Debounce search input (matches Header.tsx behavior)
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchValue), 180);
    return () => clearTimeout(t);
  }, [searchValue]);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!searchFocused) return;
    const onDown = (e: MouseEvent) => {
      if (!searchWrapRef.current?.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [searchFocused]);

  const handleSearch = (overrideQuery?: string) => {
    const q = (overrideQuery ?? searchValue).trim();
    if (q) {
      trackSearch(q);
      try { sessionStorage.setItem("bb_last_search", q); } catch {}
      addHistory(q);
      navigate(`/rechercher?q=${encodeURIComponent(q)}`);
      setSearchValue(q);
      setSearchFocused(false);
      searchInputRef.current?.blur();
    }
  };

  const showHistory = searchFocused && debouncedQuery.trim().length === 0 && history.length > 0;


  const selectedCategory = categories?.find((c) => c.slug === selectedCatSlug);

  const toggleCat = (slug: string) =>
    setOpenCats((prev) => prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]);

  const filteredProducts = useMemo(() => {
    if (!products) return [];
    let list = products;

    if (selectedSubSlug && selectedSubSlug !== "all") {
      const sub = (selectedCategory as any)?.subcategories?.find((s: any) => s.slug === selectedSubSlug);
      list = list.filter((p) => p.subcategory_id === sub?.id);
    } else if (selectedCatSlug) {
      list = list.filter((p) => p.category_id === selectedCategory?.id);
    } else {
      return [];
    }

    // Apply price filter
    const range = PRICE_RANGES[priceRange];
    if (range) {
      list = list.filter((p) => p.price >= range.min && p.price < range.max);
    }

    // Apply stock filter
    if (stockFilter === "in_stock") list = list.filter((p) => p.stock > 0);
    if (stockFilter === "out_of_stock") list = list.filter((p) => p.stock === 0);

    return list;
  }, [products, selectedCatSlug, selectedSubSlug, selectedCategory, priceRange, stockFilter]);

  // Filters are now in the DesktopHeader (Line 3)


  /* ── Mobile Filter Panel ── */
  const MobileFilterPanel = () => (
    <AnimatePresence>
      {mobileFilterOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="overflow-hidden lg:hidden"
          id="mobile-filter-panel"
          role="region"
          aria-label="Filtres"
        >
          <div className="bg-white rounded-xl mx-2 mb-3 p-3 shadow-sm border border-gray-100">
            <p className="text-xs font-bold text-[#333] uppercase tracking-wide mb-2">Filtrer par</p>
            
            {/* Price */}
            <div className="mb-3">
              <p className="text-[12px] font-semibold text-[#666] mb-1.5">Prix</p>
              <div className="flex flex-wrap gap-1.5">
                {PRICE_RANGES.map((range, i) => (
                  <button
                    key={i}
                    onClick={() => setPriceRange(i)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                      priceRange === i
                        ? "bg-[#FFD700] text-[#0F1111] font-bold"
                        : "bg-[#f0f0f0] text-[#555]"
                    }`}
                  >
                    {range.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Stock */}
            <div>
              <p className="text-[12px] font-semibold text-[#666] mb-1.5">Disponibilité</p>
              <div className="flex gap-1.5">
                {STOCK_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setStockFilter(opt.value)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                      stockFilter === opt.value
                        ? "bg-[#FFD700] text-[#0F1111] font-bold"
                        : "bg-[#f0f0f0] text-[#555]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const subcategories = (selectedCategory as any)?.subcategories as any[] | undefined;

  // Products grouped by subcategory for the "all subcategories" view
  const productsBySubcategory = useMemo(() => {
    if (!products || !subcategories || !selectedCatSlug) return [];
    return subcategories
      .map((sub: any) => ({
        ...sub,
        products: products.filter((p) => p.subcategory_id === sub.id),
      }))
      .filter((s: any) => s.products.length > 0);
  }, [products, subcategories, selectedCatSlug]);

  // Determine if we show grouped-by-sub view (category selected but no specific sub)
  const showGroupedView = !!selectedCatSlug && !selectedSubSlug;

  // Animation key for transition
  const animationKey = `${selectedCatSlug}-${selectedSubSlug}`;

  // Redirect to home if no category is selected
  if (!selectedCatSlug) {
    return <Navigate to="/" replace />;
  }

  return (
    <DesktopLayout>
      <SEO title="Catégories" description="Explorez toutes les catégories d'articles pour bébé : couches, poussettes, vêtements, alimentation. Baby Booom Wholesaler à Abidjan." path="/categories" />
      <div className="min-h-screen pb-20 lg:pb-0 bg-[#F5F0E8] lg:bg-[#F5F0E8]">
        {/* Mobile header — mirror of homepage Header (3 lines, same colors, fonts, layout) */}
        <header className="fixed top-0 left-0 right-0 z-header lg:hidden shadow-elevated">
          {/* ── LINE 1 — Back arrow + Category title + Favoris + WhatsApp ── */}
          <div className="flex items-center h-[56px] px-3 gap-3" style={{ backgroundColor: "#4a7fa5" }}>
            <button onClick={goBack} className="shrink-0 p-1 text-white" aria-label="Retour">
              <ArrowLeft size={28} strokeWidth={2} />
            </button>

            <button onClick={() => navigate("/")} className="shrink-0 min-w-0 max-w-[55%]">
              <span
                className="font-bold text-[22px] tracking-tight text-white truncate block text-left"
                style={{ fontFamily: "'Amazon Ember', Arial, sans-serif" }}
              >
                {selectedCategory ? selectedCategory.name : "Catégories"}
              </span>
            </button>

            <div className="flex-1" />

            <button
              onClick={() => navigate("/favoris")}
              className="flex items-center gap-1 text-white shrink-0 relative"
            >
              <div className="relative">
                <Heart size={24} strokeWidth={1.5} />
                {favoritesCount > 0 && (
                  <span className="absolute -top-2 -right-2 text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1 bg-accent-gold text-accent-gold-foreground">
                    {favoritesCount > 99 ? "99+" : favoritesCount}
                  </span>
                )}
              </div>
            </button>

            <a href="https://wa.me/2250777645389" target="_blank" rel="noopener noreferrer" className="relative shrink-0 p-1 text-white" aria-label="WhatsApp">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" strokeWidth="0">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
            </a>
          </div>

          {/* ── LINE 2 — Search bar (identical to homepage) ── */}
          <div className="flex items-center h-[52px] px-3" style={{ backgroundColor: "#4a7fa5" }}>
            <div ref={searchWrapRef} className="relative flex items-center w-full bg-white rounded-lg h-[42px]">
              <input
                ref={searchInputRef}
                type="text"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder="Rechercher sur Baby Booom"
                className="flex-1 text-[16px] text-foreground placeholder:text-muted-foreground outline-none bg-transparent px-4 h-full"
                style={{ fontFamily: "'Amazon Ember', Arial, sans-serif" }}
              />
              <button
                onClick={() => handleSearch()}
                className="h-full w-[48px] flex items-center justify-center shrink-0 rounded-r-lg"
                style={{ backgroundColor: "#FFD700" }}
                aria-label="Rechercher"
              >
                <Search size={22} className="text-black" strokeWidth={2.5} />
              </button>

              {showHistory && (
                <div
                  className="absolute left-0 right-0 top-full mt-1 bg-white rounded-lg shadow-2xl overflow-hidden z-dropdown border border-border"
                  style={{ fontFamily: "'Amazon Ember', Arial, sans-serif" }}
                >
                  <div className="flex items-center justify-between px-3 py-2 border-b border-border/40">
                    <span className="text-[12px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Recherches récentes
                    </span>
                    <button
                      type="button"
                      onMouseDown={(e) => { e.preventDefault(); clearHistory(); }}
                      className="text-[12px] text-primary font-medium hover:underline"
                    >
                      Effacer
                    </button>
                  </div>
                  {history.map((term) => (
                    <div
                      key={term}
                      className="flex items-center gap-2 pl-3 pr-2 hover:bg-muted/60 transition-colors border-b border-border/30 last:border-b-0"
                    >
                      <button
                        type="button"
                        onMouseDown={(e) => { e.preventDefault(); handleSearch(term); }}
                        className="flex-1 flex items-center gap-3 py-2.5 text-left min-w-0"
                      >
                        <Clock size={16} className="text-muted-foreground shrink-0" />
                        <span className="text-[15px] text-foreground truncate">{term}</span>
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => { e.preventDefault(); removeHistory(term); }}
                        className="p-2 text-muted-foreground hover:text-foreground"
                        aria-label={`Retirer ${term}`}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Line 3 — subcategories strip (with skeleton during load) */}
          {selectedCatSlug && categoriesLoading && !selectedCategory ? (
            <div className="flex items-center gap-2 px-3 py-2.5 overflow-x-hidden no-scrollbar" style={{ backgroundColor: "#4a7fa5" }} aria-hidden="true">
              <div className="shrink-0 h-7 w-[78px] rounded-full bg-white/15 animate-pulse" />
              {[64, 96, 80, 110, 72, 90].map((w, i) => (
                <div key={i} className="shrink-0 h-7 rounded-full bg-white/15 animate-pulse" style={{ width: `${w}px` }} />
              ))}
            </div>
          ) : selectedCategory && subcategories && subcategories.length > 0 ? (
            <div
              ref={subStripRef}
              role="tablist"
              aria-label="Sous-catégories"
              className="flex items-center gap-2 px-3 py-2.5 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory"
              style={{
                backgroundColor: "#4a7fa5",
                WebkitOverflowScrolling: "touch",
                overscrollBehaviorX: "contain",
                scrollPaddingInline: "12px",
              }}
              onKeyDown={(e) => {
                if (!subcategories || subcategories.length === 0) return;
                const key = e.key;
                if (key !== "ArrowRight" && key !== "ArrowLeft" && key !== "Home" && key !== "End") return;
                e.preventDefault();
                const currentIndex = subcategories.findIndex((s: any) => s.slug === selectedSubSlug);
                let nextIndex = currentIndex;
                if (key === "ArrowRight") nextIndex = currentIndex < 0 ? 0 : Math.min(currentIndex + 1, subcategories.length - 1);
                else if (key === "ArrowLeft") nextIndex = currentIndex <= 0 ? 0 : currentIndex - 1;
                else if (key === "Home") nextIndex = 0;
                else if (key === "End") nextIndex = subcategories.length - 1;
                const next = subcategories[nextIndex];
                if (next) navigate(`/categories?cat=${selectedCatSlug}&sub=${next.slug}`);
              }}
            >
              <button
                onClick={() => setMobileFilterOpen((v) => !v)}
                aria-expanded={mobileFilterOpen}
                aria-controls="mobile-filter-panel"
                aria-label="Ouvrir les filtres"
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[15px] font-semibold whitespace-nowrap transition-colors ${
                  mobileFilterOpen
                    ? "bg-[#FFD700] text-[#0F1111]"
                    : "bg-transparent text-white"
                } focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD700] focus-visible:ring-offset-2 focus-visible:ring-offset-[#3a6585]`}
              >
                <SlidersHorizontal size={16} strokeWidth={2.5} />
                Filtrer
              </button>
              {subcategories.map((sub: any) => {
                const isActive = selectedSubSlug === sub.slug;
                return (
                  <button
                    key={sub.id}
                    ref={isActive ? activeChipRef : undefined}
                    role="tab"
                    aria-selected={isActive}
                    tabIndex={isActive ? 0 : -1}
                    aria-label={`Filtrer par ${sub.name}`}
                    onClick={() => navigate(`/categories?cat=${selectedCatSlug}&sub=${sub.slug}`)}
                    className={`shrink-0 snap-center px-3 py-1.5 rounded-full text-[15px] font-semibold whitespace-nowrap transition-all duration-200 ${
                      isActive
                        ? "bg-[#FFD700] text-[#0F1111] ring-2 ring-white shadow-[0_2px_10px_rgba(255,215,0,0.55)] scale-[1.04]"
                        : "bg-white/10 text-white hover:bg-white/20"
                    } focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD700] focus-visible:ring-offset-2 focus-visible:ring-offset-[#4a7fa5]`}
                  >
                    {sub.name}
                  </button>
                );
              })}
            </div>
          ) : null}
        </header>

        <main className={`${selectedCatSlug ? "pt-[200px]" : "pt-[122px]"} md:pt-16 lg:pt-0 px-4 lg:px-0 mt-2 lg:mt-0`}>

          {/* Filters are now in the DesktopHeader (Line 3) */}

          {/* Mobile filter panel */}
          <MobileFilterPanel />

          <div className="lg:flex lg:items-start lg:gap-0 lg:max-w-none">
            {/* Desktop-only left sidebar (≥ lg) */}
            <DesktopCategorySidebar />

            <div className="flex-1 space-y-3 lg:px-6 lg:py-6 lg:min-w-0">
              {/* Desktop-only header: category name + product count */}
              {selectedCategory && (
                <div className="hidden lg:flex items-center justify-between mb-2">
                  <div>
                    <h1 className="text-[22px] font-bold text-foreground leading-tight">
                      {selectedCategory.name}
                    </h1>
                    <p className="text-[13px] text-muted-foreground">
                      {filteredProducts.length} produit{filteredProducts.length > 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
              )}
              <AnimatePresence mode="wait">
                <motion.div
                  key={animationKey}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                >
                  {!selectedCatSlug ? (
                    /* No category selected — show category cards */
                    <div className="lg:grid lg:grid-cols-3 lg:gap-4 space-y-3 lg:space-y-0">
                      {categories?.map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => navigate(`/categories?cat=${cat.slug}`)}
                          className="w-full bg-card rounded-2xl p-4 shadow-card flex items-center gap-3 text-left"
                        >
                          <span className="text-primary">{getCategoryIcon(cat.icon, 24)}</span>
                          <div className="flex-1">
                            <p className="text-sm font-bold text-foreground">{cat.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {(cat as any).subcategories?.length || 0} sous-catégories
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : productsLoading || categoriesLoading ? (
                    /* Loading skeletons — match grouped/grid layout to prevent layout shift */
                    showGroupedView ? (
                      <>
                        {[1, 2, 3].map((s) => (
                          <section key={s} className="mb-4">
                            <div className="bg-white rounded-xl p-3 shadow-sm">
                              <div className="flex items-center justify-between mb-3">
                                <div className="h-5 w-32 bg-gray-200 rounded animate-pulse" />
                                <div className="h-4 w-16 bg-gray-200 rounded animate-pulse" />
                              </div>
                              <div className="flex gap-3 overflow-hidden pb-2">
                                {[1, 2, 3].map((i) => (
                                  <div key={i} className="shrink-0 w-[160px]">
                                    <div className="aspect-square bg-gray-200 rounded-xl animate-pulse" />
                                    <div className="h-3 w-16 bg-gray-200 rounded mt-2 animate-pulse" />
                                    <div className="h-3 w-24 bg-gray-200 rounded mt-1.5 animate-pulse" />
                                  </div>
                                ))}
                              </div>
                            </div>
                          </section>
                        ))}
                      </>
                    ) : (
                      <div className="bg-white rounded-xl p-3 shadow-sm">
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                          {[1, 2, 3, 4, 5, 6].map((i) => (
                            <div key={i}>
                              <div className="aspect-square bg-gray-200 rounded-xl animate-pulse" />
                              <div className="h-3 w-16 bg-gray-200 rounded mt-2 animate-pulse" />
                              <div className="h-3 w-24 bg-gray-200 rounded mt-1.5 animate-pulse" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  ) : showGroupedView ? (
                    /* Category selected, no sub — show products grouped by subcategory in yellow-gray bands */
                    productsBySubcategory.length === 0 ? (
                      <div className="text-center py-16">
                        <div className="mb-3"><Package size={32} className="mx-auto text-muted-foreground" /></div>
                        <p className="text-muted-foreground text-sm">Aucun produit dans cette catégorie</p>
                      </div>
                    ) : (
                      productsBySubcategory.map((sec: any) => (
                        <section key={sec.id} className="mb-4">
                          <div className="bg-white rounded-xl p-3 lg:bg-card lg:p-4 lg:rounded-2xl shadow-sm">
                            <div className="flex items-center justify-between mb-3">
                              <h2 className="text-[17px] font-bold text-[#333] lg:text-[19px] lg:text-foreground">{sec.name}</h2>
                              <button
                                onClick={() => navigate(`/categories?cat=${selectedCatSlug}&sub=${sec.slug}`)}
                                className="text-[15px] font-semibold text-primary flex items-center gap-0.5 lg:text-[17px]"
                              >
                                Voir tout
                              </button>
                            </div>
                            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 snap-x snap-mandatory">
                              {sec.products.slice(0, 10).map((product: any) => (
                                <div key={product.id} className="shrink-0 w-[160px] lg:w-[200px] snap-start">
                                  <ProductCard
                                    product={{
                                      id: product.id,
                                      name: product.name,
                                      price: product.price,
                                      image: product.images?.[0] || "",
                                      stock: product.stock,
                                      description: product.description || "",
                                      categoryId: product.category_id || "",
                                      subcategoryId: product.subcategory_id || "",
                                      sale_price: product.sale_price,
                                      original_price: product.original_price,
                                      has_variants: product.has_variants,
                                      favorites_count: product.favorites_count,
                                      tags: product.tags ?? [],
                                    }}
                                    directNavigate
                                    onTap={() => navigate(`/produit/${product.id}`)}
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        </section>
                      ))
                    )
                  ) : (
                    /* Specific subcategory selected — show filtered grid */
                    filteredProducts.length === 0 ? (
                      <div className="text-center py-16">
                        <div className="mb-3"><Package size={32} className="mx-auto text-muted-foreground" /></div>
                        <p className="text-muted-foreground text-sm">Aucun produit ne correspond aux filtres</p>
                      </div>
                    ) : (
                      <div className="bg-white rounded-xl p-3 lg:bg-transparent lg:p-0 lg:rounded-none shadow-sm">
                        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 lg:gap-4">
                          {filteredProducts.map((product) => (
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
                                tags: product.tags ?? [],
                              }}
                              directNavigate
                              onTap={() => navigate(`/produit/${product.id}`)}
                            />
                          ))}
                        </div>
                      </div>
                    )
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </main>

        <BottomNav />
      </div>
    </DesktopLayout>
  );
};

export default CategoriesPage;
