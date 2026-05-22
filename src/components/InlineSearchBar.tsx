import { useState, useRef, useEffect, useMemo } from "react";
import { Search } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { trackSearch } from "@/lib/meta-pixel";
import { useProducts, useCategories } from "@/hooks/useProducts";

interface InlineSearchBarProps {
  autoFocus?: boolean;
  onClose?: () => void;
}

/**
 * Reusable search bar matching the homepage Header design:
 * white rounded input, yellow submit button, live autocomplete suggestions.
 */
const InlineSearchBar = ({ autoFocus = true, onClose }: InlineSearchBarProps) => {
  const navigate = useNavigate();
  const { data: allProducts } = useProducts();
  const { data: categories } = useCategories();
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(autoFocus);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoFocus) {
      const t = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [autoFocus]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(searchQuery), 180);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const handleSearch = (overrideQuery?: string) => {
    const q = (overrideQuery ?? searchQuery).trim();
    if (q) {
      trackSearch(q);
      navigate(`/rechercher?q=${encodeURIComponent(q)}`);
      setSearchQuery("");
      setSearchFocused(false);
      onClose?.();
    }
  };

  const suggestions = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q || !allProducts) return [];
    const activeCategoryIds = new Set((categories ?? []).map((c: any) => c.id));
    const seen = new Set<string>();
    const out: { id: string; name: string; image?: string; matchStart: number; favorites: number }[] = [];
    const tokens = q.split(/\s+/).filter(Boolean);
    for (const p of allProducts) {
      // Only active products
      if (!p.is_active) continue;
      // Only products actually in stock
      if ((p.stock ?? 0) <= 0) continue;
      // Only products attached to an active category
      if (!p.category_id || !activeCategoryIds.has(p.category_id)) continue;
      const name = p.name || "";
      const lname = name.toLowerCase();
      const ldesc = ((p as any).description || "").toLowerCase();
      let idx = lname.indexOf(q);
      if (idx === -1) {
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
        favorites: (p as any).favorites_count ?? 0,
      });
    }
    // Sort: closest to start first, then by popularity (favorites_count),
    // then by shorter name (tighter match), then alphabetically for stability.
    return out
      .sort((a, b) => {
        if (a.matchStart !== b.matchStart) return a.matchStart - b.matchStart;
        if (b.favorites !== a.favorites) return b.favorites - a.favorites;
        if (a.name.length !== b.name.length) return a.name.length - b.name.length;
        return a.name.localeCompare(b.name);
      })
      .slice(0, 8);
  }, [debouncedQuery, allProducts, categories]);

  // Reset active item whenever the suggestion list changes
  useEffect(() => {
    setActiveIndex(-1);
  }, [debouncedQuery, suggestions.length]);

  // Keep the highlighted suggestion in view while navigating with the keyboard
  useEffect(() => {
    if (activeIndex < 0 || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(
      `[data-suggestion-index="${activeIndex}"]`,
    );
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  useEffect(() => {
    if (!searchFocused) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [searchFocused]);

  const showDropdown = searchFocused && debouncedQuery.trim().length > 0;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (showDropdown) {
        e.preventDefault();
        setSearchFocused(false);
        setActiveIndex(-1);
      } else if (searchQuery) {
        e.preventDefault();
        setSearchQuery("");
      } else {
        onClose?.();
      }
      return;
    }
    if (!showDropdown || suggestions.length === 0) {
      if (e.key === "Enter") {
        e.preventDefault();
        handleSearch();
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(suggestions.length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (activeIndex >= 0 && suggestions[activeIndex]) {
        handleSearch(suggestions[activeIndex].name);
      } else {
        handleSearch();
      }
    } else if (e.key === "Tab" && activeIndex >= 0 && suggestions[activeIndex]) {
      // Autocomplete the input with the highlighted suggestion (no submit)
      e.preventDefault();
      setSearchQuery(suggestions[activeIndex].name);
      setActiveIndex(-1);
    }
  };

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
    <div
      ref={wrapRef}
      className="relative flex items-center w-full bg-white rounded-lg h-[42px]"
      role="combobox"
      aria-expanded={showDropdown}
      aria-haspopup="listbox"
      aria-owns="inline-search-suggestions"
    >
      <input
        ref={inputRef}
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        onFocus={() => setSearchFocused(true)}
        onKeyDown={handleKeyDown}
        aria-autocomplete="list"
        aria-controls="inline-search-suggestions"
        aria-activedescendant={
          activeIndex >= 0 && suggestions[activeIndex]
            ? `inline-search-option-${activeIndex}`
            : undefined
        }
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
          ref={listRef}
          id="inline-search-suggestions"
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1 bg-white rounded-lg shadow-2xl overflow-hidden z-50 max-h-[70vh] overflow-y-auto border border-border"
          style={{ fontFamily: "'Amazon Ember', Arial, sans-serif" }}
        >
          {suggestions.length > 0 ? (
            suggestions.map((s, i) => (
              <button
                key={s.id}
                id={`inline-search-option-${i}`}
                data-suggestion-index={i}
                role="option"
                aria-selected={activeIndex === i}
                type="button"
                onMouseEnter={() => setActiveIndex(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSearch(s.name);
                }}
                className={`w-full flex items-center gap-3 px-3 py-3 transition-colors text-left border-b border-border/40 last:border-b-0 ${
                  activeIndex === i ? "bg-muted/70" : "hover:bg-muted/60"
                }`}
              >
                {s.image ? (
                  <img src={s.image} alt="" className="w-9 h-9 rounded object-cover bg-muted shrink-0" loading="lazy" />
                ) : (
                  <Search size={18} className="text-muted-foreground shrink-0 ml-1 mr-1" />
                )}
                <span className="text-[15px] truncate">{renderHighlighted(s.name)}</span>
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
    </div>
  );
};

export default InlineSearchBar;