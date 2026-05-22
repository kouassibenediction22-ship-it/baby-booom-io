import { useNavigate } from "react-router-dom";
import { useState, useEffect, useMemo, useRef } from "react";
import { ArrowLeft, Bookmark, Search, X, Clock, Trash2, ShoppingCart, Plus, Minus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import BottomNav from "@/components/BottomNav";
import DesktopLayout from "@/components/DesktopLayout";
import { useGoBack } from "@/hooks/useGoBack";
import { useSearchHistory } from "@/hooks/useSearchHistory";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { useCart } from "@/context/CartContext";
import { WhatsAppIcon } from "@/lib/social-icons";
import { toast } from "sonner";

const WHATSAPP_NUMBER = "2250777645389";
const SITE_ORIGIN =
  typeof window !== "undefined" ? window.location.origin : "https://babybooom.io";

const formatPrice = (n: number) =>
  new Intl.NumberFormat("fr-FR").format(n) + " F CFA";

const FavoriteCard = ({ product, onRemove }: { product: any; onRemove: () => void }) => {
  const navigate = useNavigate();
  const { addToCart } = useCart() as any;
  const [qty, setQty] = useState(1);
  const hasVariants = !!product.has_variants;
  const stock = product.stock ?? 0;
  const outOfStock = !hasVariants && stock <= 0;
  const maxQty = hasVariants ? 99 : Math.max(stock, 1);
  const price = product.sale_price || product.price;
  const image = product.images?.[0] || "";

  const handleAdd = () => {
    if (hasVariants) {
      navigate(`/produit/${product.id}`);
      return;
    }
    if (outOfStock) {
      toast.error("Produit en rupture de stock");
      return;
    }
    if (qty > stock) {
      toast.error(`Stock insuffisant (reste ${stock})`);
      return;
    }
    try {
      const productForCart = {
        id: product.id,
        name: product.name,
        price: product.price,
        image,
        stock: product.stock,
        description: product.description || "",
        categoryId: product.category_id || "",
        subcategoryId: product.subcategory_id || "",
        parcel_size: product.parcel_size,
        original_price: product.original_price,
        sale_price: product.sale_price,
        discount_percent: product.discount_percent,
        has_variants: product.has_variants,
      } as any;
      for (let i = 0; i < qty; i++) addToCart(productForCart);
      toast.success(`${qty} article${qty > 1 ? "s" : ""} ajouté${qty > 1 ? "s" : ""} au panier`);
    } catch (e: any) {
      toast.error(e?.message || "Impossible d'ajouter au panier");
    }
  };

  const handleWhatsApp = () => {
    const link = `${SITE_ORIGIN}/produit/${product.id}`;
    const lines = [
      `Bonjour Baby Booom 👋`,
      `Je suis intéressé(e) par ce produit :`,
      `• ${product.name}`,
      `• Prix : ${formatPrice(price)}`,
      `• Quantité souhaitée : ${qty}`,
      hasVariants ? `(je préciserai la variante)` : "",
      `Lien : ${link}`,
    ].filter(Boolean);
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="bg-white rounded-xl border border-border overflow-hidden flex flex-col">
      <button
        type="button"
        onClick={() => navigate(`/produit/${product.id}`)}
        className="relative aspect-square w-full bg-muted/30"
        aria-label={`Voir ${product.name}`}
      >
        {image ? (
          <img src={image} alt={product.name} className="w-full h-full object-cover" loading="lazy" />
        ) : null}
        {outOfStock && (
          <span className="absolute top-2 left-2 bg-destructive text-destructive-foreground text-[11px] font-bold px-2 py-0.5 rounded">
            Rupture
          </span>
        )}
      </button>

      <div className="p-2.5 flex flex-col gap-2 flex-1">
        <button
          type="button"
          onClick={() => navigate(`/produit/${product.id}`)}
          className="text-left"
        >
          <p className="text-[14px] font-semibold text-foreground line-clamp-2 leading-tight">
            {product.name}
          </p>
          <p className="text-[15px] font-extrabold text-destructive mt-1 tabular-nums">
            {formatPrice(price)}
          </p>
        </button>

        {/* Quantity stepper */}
        <div className="flex items-center justify-between mt-auto">
          <span className="text-[12px] font-semibold text-muted-foreground">Qté</span>
          <div className="flex items-center border border-border rounded-full overflow-hidden">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
              aria-label="Diminuer la quantité"
              className="w-7 h-7 flex items-center justify-center disabled:opacity-30"
            >
              <Minus size={13} />
            </button>
            <span className="w-7 text-center text-[13px] font-bold tabular-nums">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
              disabled={qty >= maxQty}
              aria-label="Augmenter la quantité"
              className="w-7 h-7 flex items-center justify-center disabled:opacity-30"
            >
              <Plus size={13} />
            </button>
          </div>
        </div>

        {/* Action row */}
        <div className="grid grid-cols-2 gap-2 mt-1">
          <button
            type="button"
            onClick={handleAdd}
            disabled={outOfStock}
            className="flex items-center justify-center gap-1 rounded-full text-[12px] font-bold py-2 disabled:opacity-50"
            style={{ backgroundColor: "#FFD700", color: "#333" }}
            aria-label="Ajouter au panier"
          >
            <ShoppingCart size={14} />
            {hasVariants ? "Choisir" : "Panier"}
          </button>
          <button
            type="button"
            onClick={handleWhatsApp}
            className="flex items-center justify-center gap-1 rounded-full text-[12px] font-bold py-2 bg-[#25D366] text-white"
            aria-label="Envoyer sur WhatsApp"
          >
            <WhatsAppIcon size={14} className="text-white" />
            WhatsApp
          </button>
        </div>

        <button
          type="button"
          onClick={onRemove}
          className="flex items-center justify-center gap-1 text-[12px] font-medium text-destructive hover:underline mt-0.5"
          aria-label="Retirer des favoris"
        >
          <Trash2 size={13} /> Retirer
        </button>
      </div>
    </div>
  );
};

const FAV_SEARCH_KEY = "bb_fav_search";

const FavoritesPage = () => {
  const navigate = useNavigate();
  const goBack = useGoBack();
  const { favoritesCount, toggleFavorite } = useFavoriteIds();
  const { history, add: addHistory, remove: removeHistory, clear: clearHistory } = useSearchHistory();

  // Persisted query — restored when reopening the search band
  const [searchQuery, setSearchQuery] = useState<string>(() => {
    try { return sessionStorage.getItem(FAV_SEARCH_KEY) || ""; } catch { return ""; }
  });
  // Open by default if there's a saved query so users see results
  const [searchOpen, setSearchOpen] = useState<boolean>(() => {
    try { return !!sessionStorage.getItem(FAV_SEARCH_KEY); } catch { return false; }
  });
  const [searchFocused, setSearchFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Persist query on every change
  useEffect(() => {
    try {
      if (searchQuery) sessionStorage.setItem(FAV_SEARCH_KEY, searchQuery);
      else sessionStorage.removeItem(FAV_SEARCH_KEY);
    } catch {}
  }, [searchQuery]);

  // Autofocus when band opens
  useEffect(() => {
    if (searchOpen) {
      const t = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [searchOpen]);

  // Close history dropdown on outside click
  useEffect(() => {
    if (!searchFocused) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setSearchFocused(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [searchFocused]);

  const { data: favorites, isLoading } = useQuery({
    queryKey: ["favorites", "guest", favoritesCount],
    queryFn: async () => {
      const ids: string[] = (() => {
        try {
          const raw = localStorage.getItem("guest_favorites_v1");
          const arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr : [];
        } catch { return []; }
      })();
      if (ids.length === 0) return [];
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .in("id", ids)
        .eq("is_active", true);
      if (error) throw error;
      return (data || []).map((p) => ({ id: p.id, products: p }));
    },
  });

  // Filter favorites locally by the typed term (matches name/description)
  const filteredFavorites = useMemo(() => {
    if (!favorites) return [] as any[];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return favorites as any[];
    return (favorites as any[]).filter((fav) => {
      const p = fav.products;
      if (!p) return false;
      return (
        (p.name || "").toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q)
      );
    });
  }, [favorites, searchQuery]);

  const submitSearch = (term?: string) => {
    const q = (term ?? searchQuery).trim();
    setSearchQuery(q);
    if (q.length >= 2) addHistory(q);
    setSearchFocused(false);
    inputRef.current?.blur();
  };

  const showHistory = searchFocused && searchQuery.trim().length === 0 && history.length > 0;

  return (
    <DesktopLayout>
    <div className="min-h-screen pb-20 lg:pb-0 bg-[#F5F0E8] lg:bg-background">
      <div className="bg-[#4a7fa5] px-4 py-3.5 flex items-center gap-3 lg:hidden" style={{ minHeight: 56 }}>
        <button onClick={() => goBack()} className="text-white">
          <ArrowLeft size={22} strokeWidth={2} />
        </button>
        <h1 className="text-white font-bold text-lg flex-1">Mes Favoris</h1>
        <button
          onClick={() => setSearchOpen((o) => !o)}
          className="text-white"
          aria-label={searchOpen ? "Fermer la recherche" : "Ouvrir la recherche"}
          aria-expanded={searchOpen}
        >
          {searchOpen ? <X size={22} strokeWidth={2} /> : <Search size={22} strokeWidth={2} />}
        </button>
      </div>

      {/* Inline search band — mirrors the homepage Header (line 2). Filters favorites in-place. */}
      {searchOpen && (
        <div
          className="flex items-center h-[52px] px-3 lg:hidden"
          style={{ backgroundColor: "#4a7fa5" }}
        >
          <div ref={wrapRef} className="relative flex items-center w-full bg-white rounded-lg h-[42px]">
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onKeyDown={(e) => e.key === "Enter" && submitSearch()}
              placeholder="Filtrer mes favoris"
              className="flex-1 text-[16px] text-foreground placeholder:text-muted-foreground outline-none bg-transparent px-4 h-full"
              style={{ fontFamily: "'Amazon Ember', Arial, sans-serif" }}
            />
            {searchQuery && (
              <button
                onClick={() => { setSearchQuery(""); inputRef.current?.focus(); }}
                className="h-full px-2 text-muted-foreground hover:text-foreground"
                aria-label="Effacer"
              >
                <X size={18} />
              </button>
            )}
            <button
              onClick={() => submitSearch()}
              className="h-full w-[48px] flex items-center justify-center shrink-0 rounded-r-lg"
              style={{ backgroundColor: "#FFD700" }}
              aria-label="Filtrer"
            >
              <Search size={22} className="text-black" strokeWidth={2.5} />
            </button>

            {showHistory && (
              <div
                className="absolute left-0 right-0 top-full mt-1 bg-white rounded-lg shadow-2xl overflow-hidden z-50 border border-border"
                style={{ fontFamily: "'Amazon Ember', Arial, sans-serif" }}
              >
                <div className="flex items-center justify-between px-3 py-2 border-b border-border/40">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock size={14} />
                    <span className="text-[12px] font-semibold">Recherches récentes</span>
                  </div>
                  <button
                    type="button"
                    onMouseDown={(e) => { e.preventDefault(); clearHistory(); }}
                    className="text-[12px] text-primary font-medium hover:underline"
                  >
                    Effacer
                  </button>
                </div>
                <div className="max-h-[280px] overflow-y-auto">
                  {history.map((term) => (
                    <div
                      key={term}
                      className="flex items-center border-b border-border/40 last:border-b-0 hover:bg-muted/60"
                    >
                      <button
                        type="button"
                        onMouseDown={(e) => { e.preventDefault(); submitSearch(term); }}
                        className="flex-1 flex items-center gap-3 px-3 py-3 text-left"
                      >
                        <Clock size={16} className="text-muted-foreground shrink-0" />
                        <span className="text-[15px] text-foreground truncate">{term}</span>
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => { e.preventDefault(); removeHistory(term); }}
                        className="px-3 py-3 text-muted-foreground hover:text-foreground"
                        aria-label={`Retirer ${term}`}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <main className="px-2 mt-3 lg:px-4 lg:max-w-[1200px] lg:mx-auto">
        {isLoading ? (
          <div className="text-center py-16 text-muted-foreground text-sm">Chargement...</div>
        ) : !favorites || favorites.length === 0 ? (
          <div className="bg-white rounded-xl px-4 py-16 text-center md:rounded-none" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}>
            <Bookmark size={48} className="mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground text-sm">Aucun favori pour le moment</p>
            <button
              onClick={() => navigate("/")}
              className="mt-4 px-6 py-2 rounded-full text-sm font-semibold"
              style={{ backgroundColor: "#FFD700", color: "#333" }}
            >
              Découvrir nos produits
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-xl p-3 md:rounded-none md:bg-transparent md:p-0" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}>
            {searchQuery.trim() && (
              <div className="flex items-center justify-between mb-3 px-1">
                <p className="text-[13px] text-muted-foreground truncate">
                  {filteredFavorites.length} {filteredFavorites.length > 1 ? "résultats" : "résultat"} pour <span className="text-foreground font-medium">« {searchQuery.trim()} »</span>
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="text-[12px] text-primary font-medium hover:underline shrink-0 ml-2"
                >
                  Réinitialiser
                </button>
              </div>
            )}

            {filteredFavorites.length > 0 ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {filteredFavorites.map((fav: any) => {
                  const p = fav.products;
                  if (!p) return null;
                  return (
                    <FavoriteCard
                      key={fav.id}
                      product={p}
                      onRemove={() => toggleFavorite(p.id)}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-10 px-4">
                <p className="text-[15px] font-semibold text-foreground mb-1">Aucun favori trouvé</p>
                <p className="text-[13px] text-muted-foreground">
                  Aucun favori ne correspond à <span className="font-medium text-foreground">« {searchQuery.trim()} »</span>.
                </p>
              </div>
            )}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
    </DesktopLayout>
  );
};

export default FavoritesPage;
