import { useState, useRef, lazy, Suspense, useMemo, useEffect } from "react";
import { trackSearch } from "@/lib/meta-pixel";
import { useLocation } from "react-router-dom";
import { Search, Menu, Heart, Clock, X, ShoppingCart, ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCategories, useProducts } from "@/hooks/useProducts";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/hooks/useProducts";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useSearchHistory } from "@/hooks/useSearchHistory";
import { useGoBack } from "@/hooks/useGoBack";

const LazySidebarMenu = lazy(() => import("@/components/SidebarMenu"));

interface HeaderProps {
  showCart?: boolean;
  /** Hide the hamburger menu (used on the home page). */
  hideMenu?: boolean;
  /** Show a back-arrow button before the menu (used on Trousseau pages). */
  showBack?: boolean;
}

const Header = ({ showCart = false, hideMenu = false, showBack = false }: HeaderProps) => {
  const navigate = useNavigate();
  const goBack = useGoBack();
  const { items, totalItems, totalPrice } = useCart();
  const { favoritesCount } = useFavoriteIds();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const { data: categories } = useCategories();
  const { data: allProducts } = useProducts();
  const location = useLocation();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const { history, add: addHistory, remove: removeHistory, clear: clearHistory } = useSearchHistory();

  const activeCatSlug = new URLSearchParams(location.search).get("cat") || "";
  const cartCount = totalItems;

  // Keep the input in sync with the URL ?q= param when on /rechercher,
  // and persist the typed query so it survives navigation back to home.
  useEffect(() => {
    if (location.pathname === "/rechercher") {
      const urlQ = new URLSearchParams(location.search).get("q") || "";
      setSearchQuery(urlQ);
      try { sessionStorage.setItem("bb_last_search", urlQ); } catch {}
    } else {
      // Restore last typed query so users see what they searched when returning home
      try {
        const saved = sessionStorage.getItem("bb_last_search") || "";
        if (saved) setSearchQuery(saved);
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search]);

  const handleSearch = (overrideQuery?: string) => {
    const q = (overrideQuery ?? searchQuery).trim();
    if (q) {
      trackSearch(q);
      try { sessionStorage.setItem("bb_last_search", q); } catch {}
      addHistory(q);
      navigate(`/rechercher?q=${encodeURIComponent(q)}`);
      // Keep the typed text in the input — user requested persistence
      setSearchQuery(q);
      setSearchFocused(false);
      searchInputRef.current?.blur();
    }
  };

  // Debounce search input to reduce filtering work while typing
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery), 180);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Live search: as the user types (2+ chars), navigate to /rechercher so the
  // results body updates without ever leaving or remounting the homepage header.
  useEffect(() => {
    const q = debouncedQuery.trim();
    if (!searchFocused) return;
    if (q.length < 2) return;
    const currentQ = new URLSearchParams(location.search).get("q") || "";
    if (q === currentQ && location.pathname === "/rechercher") return;
    navigate(`/rechercher?q=${encodeURIComponent(q)}`, { replace: location.pathname === "/rechercher" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQuery, searchFocused]);

  // Live autocomplete suggestions (Amazon-style) — uses debounced query
  const suggestions = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q || !allProducts) return [];
    const seen = new Set<string>();
    const out: { id: string; name: string; image?: string; matchStart: number }[] = [];
    const tokens = q.split(/\s+/).filter(Boolean);
    for (const p of allProducts) {
      if (!p.is_active) continue;
      const name = p.name || "";
      const lname = name.toLowerCase();
      const ldesc = (p.description || "").toLowerCase();
      let idx = lname.indexOf(q);
      if (idx === -1) {
        // Fallback: every token must appear in name or description
        const allTokensMatch = tokens.every((t) => lname.includes(t) || ldesc.includes(t));
        if (!allTokensMatch) continue;
        idx = tokens.reduce((best, t) => {
          const i = lname.indexOf(t);
          return i >= 0 && (best < 0 || i < best) ? i : best;
        }, -1);
        if (idx < 0) idx = 9999;
      }
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        id: p.id,
        name,
        image: p.images?.[0],
        matchStart: idx,
      });
      if (out.length >= 8) break;
    }
    // Prioritize matches at start of name
    return out.sort((a, b) => a.matchStart - b.matchStart);
  }, [debouncedQuery, allProducts]);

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

  const showDropdown = searchFocused && debouncedQuery.trim().length > 0;
  const showHistory = searchFocused && debouncedQuery.trim().length === 0 && history.length > 0;

  // Highlight matched substring in suggestion (matched part = light, rest = bold)
  const renderHighlighted = (name: string) => {
    const q = debouncedQuery.trim().toLowerCase();
    const idx = name.toLowerCase().indexOf(q);
    if (idx === -1) return <span className="font-semibold">{name}</span>;
    return (
      <>
        <span className="text-foreground">{name.slice(0, idx)}</span>
        <span className="text-foreground">{name.slice(idx, idx + q.length)}</span>
        <span className="font-bold text-foreground">{name.slice(idx + q.length)}</span>
      </>
    );
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-header md:hidden shadow-elevated">
        {/* ── LINE 1 — Menu + Logo + Sign in + Cart ── */}
        <div className="flex items-center h-[56px] px-3 gap-2" style={{ backgroundColor: "#4a7fa5" }}>
          {showBack && (
            <button
              onClick={goBack}
              className="shrink-0 p-0 -mr-1 text-white"
              aria-label="Retour"
            >
              <ChevronLeft size={30} strokeWidth={2.4} />
            </button>
          )}
          {!hideMenu && (
            <button onClick={() => setDrawerOpen(true)} className="shrink-0 p-0 text-white" aria-label="Menu">
              <Menu size={28} strokeWidth={2} />
            </button>
          )}

          <button onClick={() => navigate("/")} className="shrink-0">
            <span
              className={`font-bold tracking-tight ${hideMenu ? "text-[32px]" : "text-[22px]"}`}
              style={{ fontFamily: "'Amazon Ember', Arial, sans-serif" }}
            >
              <span className="text-white">Baby </span><span className="text-accent-gold">Booom</span>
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
            <span className="sr-only">Mes favoris</span>
          </button>

          <a href="https://wa.me/2250777645389" target="_blank" rel="noopener noreferrer" className="relative shrink-0 p-1 text-white" aria-label="WhatsApp">
            <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" strokeWidth="0">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
          </a>

          {showCart && (
            <button
              onClick={() => window.dispatchEvent(new Event("open-cart-sheet"))}
              className="relative shrink-0 inline-flex flex-col items-center justify-center p-1 text-white leading-none"
              aria-label={`Panier (${cartCount} article${cartCount > 1 ? "s" : ""}, ${formatPrice(totalPrice)})`}
            >
              <div className="relative">
                <ShoppingCart size={26} strokeWidth={1.8} />
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-2 text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1 bg-accent-gold text-accent-gold-foreground">
                    {cartCount > 99 ? "99+" : cartCount}
                  </span>
                )}
              </div>
              {cartCount > 0 && (
                <span className="mt-0.5 text-[10px] font-bold leading-none whitespace-nowrap">
                  {formatPrice(totalPrice)}
                </span>
              )}
            </button>
          )}
        </div>

        {/* ── LINE 2 — Search bar ── */}
        <div className="flex items-center h-[52px] px-3" style={{ backgroundColor: "#4a7fa5" }}>
          <div ref={searchWrapRef} className="relative flex items-center w-full bg-white rounded-lg h-[42px]">
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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

            {showDropdown && (
              <div
                className="absolute left-0 right-0 top-full mt-1 bg-white rounded-lg shadow-2xl overflow-hidden z-dropdown max-h-[70vh] overflow-y-auto border border-border"
                style={{ fontFamily: "'Amazon Ember', Arial, sans-serif" }}
              >
                {suggestions.length > 0 ? (
                  suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSearch(s.name);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-3 hover:bg-muted/60 transition-colors text-left border-b border-border/40 last:border-b-0"
                  >
                    {s.image ? (
                      <img
                        src={s.image}
                        alt=""
                        className="w-9 h-9 rounded object-cover bg-muted shrink-0"
                        loading="lazy"
                      />
                    ) : (
                      <Search size={18} className="text-muted-foreground shrink-0 ml-1 mr-1" />
                    )}
                    <span className="text-[15px] truncate">
                      {renderHighlighted(s.name)}
                    </span>
                  </button>
                  ))
                ) : (
                  <div className="px-4 py-5 flex flex-col items-center text-center gap-3">
                    <p className="text-[14px] text-foreground">
                      Aucune suggestion pour <span className="font-semibold">« {debouncedQuery.trim()} »</span>
                    </p>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSearch();
                      }}
                      className="inline-flex items-center justify-center gap-2 h-[40px] px-4 rounded-lg font-semibold text-[14px] text-black"
                      style={{ backgroundColor: "#FFD700" }}
                    >
                      <Search size={16} strokeWidth={2.5} />
                      Voir tous les résultats
                    </button>
                  </div>
                )}
              </div>
            )}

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

        {/* ── LINE 3 — Category scroll strip ── */}
        {(() => {
          const homeTabs = [
            { label: "Trousseaux", path: "/trousseau" },
            { label: "Biberons & Tétines", cat: "alimentation", sub: "biberons" },
            { label: "Baignoires", cat: "bain", sub: "baignoires" },
            { label: "Produits cosmétiques", cat: "soins", sub: "soins-corps" },
            { label: "Matelas moustiquaires", cat: "sommeil", sub: "literie" },
            { label: "Kangourous", cat: "promenade", sub: "portage" },
            { label: "Grenouillères", cat: "vetements", sub: "nouveau-ne" },
            { label: "Commodes", cat: "mobilier", sub: "mobilier-chambre" },
            { label: "Couches", cat: "soins", sub: "couches" },
            { label: "Sèche-linges", cat: "bain", sub: "seche-linge" },
            { label: "Sacs à langer", cat: "promenade", sub: "sacs-a-langer" },
            { label: "Bonnets", cat: "vetements", sub: "bonnets" },
            { label: "Chaussons", cat: "vetements", sub: "chaussons" },
            { label: "Sorties de bain", cat: "bain", sub: "sorties-de-bain" },
            { label: "Lits parapluies", cat: "sommeil", sub: "lits-parapluies" },
            { label: "Draps et couvertures", cat: "sommeil", sub: "draps-couvertures" },
          ];
          const trousseauTabs = [
            { label: "Trousseaux", path: "/trousseau" },
            { label: "Trousseau Vêtements", path: "/trousseau?cat=vetements" },
            { label: "Trousseau Bain", path: "/trousseau?cat=bain" },
            { label: "Trousseau Repas", path: "/trousseau?cat=repas" },
            { label: "Trousseau Soin & Hygiène", path: "/trousseau?cat=soin-hygiene" },
            { label: "Trousseau Literie", path: "/trousseau?cat=literie" },
            { label: "Trousseau Sortie", path: "/trousseau?cat=sortie" },
            { label: "Trousseau Maternité", path: "/trousseau?cat=maternite" },
          ];
          const tabs: any[] = location.pathname === "/" ? homeTabs : trousseauTabs;
          const buildHref = (tab: any) =>
            tab.path ? tab.path : `/categories?cat=${tab.cat}&sub=${tab.sub}`;
          const currentCat = new URLSearchParams(location.search).get("cat") || "";
          const currentSub = new URLSearchParams(location.search).get("sub") || "";
          const isTabActive = (tab: any) => {
            if (tab.path) {
              const [tabPath, query = ""] = tab.path.split("?");
              const tabCat = new URLSearchParams(query).get("cat") || "";
              return (
                location.pathname === tabPath &&
                (tabCat ? currentCat === tabCat : currentCat === "")
              );
            }
            return (
              location.pathname === "/categories" &&
              currentCat === tab.cat &&
              currentSub === tab.sub
            );
          };
          const activeIndex = Math.max(0, tabs.findIndex(isTabActive));
          const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
            const key = e.key;
            if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(key)) return;
            e.preventDefault();
            let next = index;
            if (key === "ArrowRight") next = Math.min(index + 1, tabs.length - 1);
            else if (key === "ArrowLeft") next = Math.max(index - 1, 0);
            else if (key === "Home") next = 0;
            else if (key === "End") next = tabs.length - 1;
            const btn = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[role='tab']")[next];
            btn?.focus();
            btn?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
          };
          return (
            <div
              role="tablist"
              aria-label="Catégories rapides"
              className="flex items-center h-[40px] px-2 overflow-x-auto scrollbar-hide gap-3"
              style={{ backgroundColor: "#4a7fa5" }}
            >
              {tabs.map((tab, index) => {
                const isActive = isTabActive(tab);
                const href = buildHref(tab);
                return (
                  <button
                    key={tab.label}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    aria-label={`Voir la catégorie ${tab.label}`}
                    tabIndex={isActive || (!tabs.some(isTabActive) && index === 0) ? 0 : -1}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(href);
                    }}
                    onKeyDown={(e) => handleKeyDown(e, index)}
                    className={`shrink-0 whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-1 focus-visible:ring-offset-[#4a7fa5] rounded-sm ${
                      isActive
                        ? "border-b-2 border-white"
                        : "border-b-2 border-transparent"
                    }`}
                    style={{
                      fontSize: "16px",
                      fontWeight: 700,
                      color: "white",
                      fontFamily: "'Amazon Ember', Arial, sans-serif",
                      padding: "6px 4px",
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          );
        })()}
      </header>

      {/* ── DRAWER — Secondary navigation (lazy-loaded) ── */}
      {drawerOpen && (
        <Suspense fallback={null}>
          <LazySidebarMenu open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        </Suspense>
      )}
    </>
  );
};

export default Header;