import { useState, useRef, useEffect, lazy, Suspense } from "react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { Search, Menu, ShoppingCart, User, X, Share2, ChevronRight, SlidersHorizontal, Heart, Truck } from "lucide-react";

import { getCategoryIcon } from "@/lib/category-icons";
import { WhatsAppIcon, FacebookIcon, InstagramIcon, TikTokIcon } from "@/lib/social-icons";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { useCategories } from "@/hooks/useProducts";
import { useBundleCategories } from "@/hooks/useBundles";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import InlineSearchBar from "@/components/InlineSearchBar";
import { supabase } from "@/integrations/supabase/client";
import DesktopHoverBand from "@/components/DesktopHoverBand";

const LazySidebarMenu = lazy(() => import("@/components/SidebarMenu"));

interface DesktopHeaderProps {
  onCartClick?: () => void;
}

const WHATSAPP_NUMBER = "2250777645389";

const DesktopHeader = ({ onCartClick }: DesktopHeaderProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === "/";
  // Hide the secondary navigation row on tablet for product/favorites pages.
  const hideTabletNavRow =
    location.pathname.startsWith("/produit") || location.pathname.startsWith("/favoris");
  const { totalItems } = useCart();
  const { isAdmin, user } = useAuth();
  const { data: categories } = useCategories();
  const { data: bundleCategories } = useBundleCategories();
  const { favoritesCount } = useFavoriteIds();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  // Système générique de bandes déroulantes au survol/clic.
  // openBand = clé de la bande visible : null | "trousseau" | "<categorySlug>" | "delivery" | "account"
  const [openBand, setOpenBand] = useState<string | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const bandRef = useRef<HTMLDivElement | null>(null);

  const cancelClose = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };
  const cancelOpen = () => {
    if (openTimerRef.current) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
  };
  const scheduleClose = () => {
    cancelClose();
    cancelOpen();
    closeTimerRef.current = window.setTimeout(() => {
      setOpenBand(null);
      closeTimerRef.current = null;
    }, 280);
  };
  const requestOpen = (key: string) => {
    cancelClose();
    // Petit délai d'ouverture pour éviter les ouvertures accidentelles
    // au passage rapide de la souris.
    if (openBand === key) return;
    cancelOpen();
    openTimerRef.current = window.setTimeout(() => {
      setOpenBand(key);
      openTimerRef.current = null;
    }, 90);
  };
  const [desktopPriceRange, setDesktopPriceRange] = useState(0);
  const [desktopStockFilter, setDesktopStockFilter] = useState("all");
  const [searchParams] = useSearchParams();
  
  const activeTab = new URLSearchParams(location.search).get("cat");
  const activeSub = searchParams.get("sub");
  const isOnCategoryPage = location.pathname === "/categories" && !!activeTab;
  const selectedCategory = categories?.find((c) => c.slug === activeTab);
  const subcategories = (selectedCategory as any)?.subcategories as any[] | undefined;
  const accountRef = useRef<HTMLDivElement>(null);
  const [msgCounts, setMsgCounts] = useState<{ whatsapp: number }>({ whatsapp: 0 });
  const [cartBump, setCartBump] = useState(false);
  const prevTotalItems = useRef(totalItems);

  useEffect(() => {
    if (totalItems > prevTotalItems.current) {
      setCartBump(true);
      const t = setTimeout(() => setCartBump(false), 500);
      prevTotalItems.current = totalItems;
      return () => clearTimeout(t);
    }
    prevTotalItems.current = totalItems;
  }, [totalItems]);

  useEffect(() => {
    if (!isAdmin) return;
    const fetchCounts = async () => {
      const { data } = await supabase.from("messages").select("platform").eq("is_read", false);
      if (!data) return;
      const counts = { whatsapp: 0 };
      data.forEach((m: any) => {
        if (m.platform === "whatsapp") counts.whatsapp++;
      });
      setMsgCounts(counts);
    };
    fetchCounts();
    const channel = supabase
      .channel("desktop-header-msgs")
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => fetchCounts())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [isAdmin]);


  const handleTabClick = (slug: string) => {
    navigate(`/categories?cat=${slug}`);
  };

  // Ferme automatiquement toute bande ouverte lors d'un changement de route
  useEffect(() => {
    setOpenBand(null);
  }, [location.pathname, location.search]);

  // Mesure la hauteur de la bande et la diffuse via un événement global,
  // afin que DesktopLayout puisse décaler la colonne droite vers le bas.
  useEffect(() => {
    const broadcast = (h: number) => {
      window.dispatchEvent(
        new CustomEvent("desktop-band-height", { detail: { height: h } })
      );
    };
    if (!openBand) {
      broadcast(0);
      return;
    }
    const el = bandRef.current;
    if (!el) return;
    broadcast(el.offsetHeight);
    const ro = new ResizeObserver(() => broadcast(el.offsetHeight));
    ro.observe(el);
    return () => {
      ro.disconnect();
      broadcast(0);
    };
  }, [openBand]);

  return (
    <>
      <header className="hidden md:block fixed top-0 left-0 right-0 z-header">
        {/* ──── LINE 1 — Tablet (md → lg): flex layout ──── */}
        <div className="lg:hidden flex items-center h-[62px] px-4 gap-3 bg-primary-dark">
          {!isHome && (
            <button onClick={() => setDrawerOpen(true)} className="text-white hover:text-white/80 transition-colors shrink-0">
              <Menu size={24} />
            </button>
          )}

          <button onClick={() => navigate("/")} className="flex items-center gap-1 shrink-0">
            <span className={`font-extrabold ${isHome ? "text-2xl" : "text-lg"} text-white whitespace-nowrap`}>
              Baby <span className="text-accent-gold">Booom</span>
            </span>
          </button>

          <div className="flex-1 max-w-[600px]">
            <InlineSearchBar autoFocus={false} />
          </div>

          {/* Favoris — tablet only */}
          <button
            onClick={() => navigate("/favoris")}
            className="flex items-center gap-1 text-white hover:text-white/80 transition-colors shrink-0"
          >
            <div className="relative">
              <Heart size={24} strokeWidth={1.5} />
              {favoritesCount > 0 && (
                <span className="absolute -top-2 -right-2 text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1 bg-accent-gold text-accent-gold-foreground">
                  {favoritesCount > 99 ? "99+" : favoritesCount}
                </span>
              )}
            </div>
            <span className="text-[13px] font-normal">Mes favoris</span>
          </button>

          <button
            onClick={onCartClick}
            className="flex flex-col items-center text-white hover:text-white/80 transition-colors relative shrink-0"
          >
            <div className="relative">
              <ShoppingCart size={20} />
              {totalItems > 0 && (
                <span
                  className={`absolute -top-2 -right-3 text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1 bg-accent-gold text-accent-gold-foreground ${
                    cartBump ? "animate-cart-bump" : ""
                  }`}
                >
                  {totalItems}
                </span>
              )}
            </div>
            <span className="text-[13px] leading-tight mt-0.5">Panier</span>
          </button>

          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}`}
            target="_blank"
            rel="noopener noreferrer"
            className="relative shrink-0 flex items-center gap-1.5 text-white hover:text-white/80 transition-colors"
          >
            <WhatsAppIcon size={18} className="text-white" />
            <span className="text-[13px] leading-tight">WhatsApp</span>
            {msgCounts.whatsapp > 0 && (
              <span className="absolute -top-1 -right-1 bg-destructive text-white text-[8px] font-bold min-w-[14px] h-[14px] rounded-full flex items-center justify-center px-0.5">
                {msgCounts.whatsapp > 9 ? "9+" : msgCounts.whatsapp}
              </span>
            )}
          </a>
        </div>

        {/* ──── LINE 1 — Desktop (lg+): flex layout with prominent search ──── */}
        <div className="hidden lg:flex items-center h-[62px] px-4 gap-4 bg-primary-dark">
          {/* Logo */}
          <button onClick={() => navigate("/")} className="flex items-center shrink-0">
            <span className="font-extrabold text-2xl text-white whitespace-nowrap">
              Baby <span className="text-accent-gold">Booom</span>
            </span>
          </button>

          {/* Search — flex-1 to take all remaining space, like tablet */}
          <div className="flex-1 max-w-[720px]">
            <InlineSearchBar autoFocus={false} />
          </div>

          {/* Compte */}
          <div className="flex items-center justify-center relative shrink-0" ref={accountRef}>
            <button
              onClick={() => {
                cancelClose();
                setOpenBand((v) => (v === "account" ? null : "account"));
              }}
              onMouseEnter={() => requestOpen("account")}
              onMouseLeave={scheduleClose}
              className="flex flex-col items-center text-white hover:text-white/80 transition-colors"
            >
              <User size={20} />
              <span className="text-[14px] leading-tight mt-0.5">
                {user ? "Mon Compte" : "Créer un compte"}
              </span>
            </button>
            {openBand === "account" && (
              <DesktopHoverBand
                kind="account"
                anchor="center"
                onMouseEnter={cancelClose}
                onMouseLeave={scheduleClose}
                onClose={() => setOpenBand(null)}
              />
            )}
          </div>

          {/* Favoris */}
          <div className="flex items-center justify-center relative shrink-0">
            <button
              onClick={() => {
                cancelClose();
                setOpenBand((v) => (v === "favoris" ? null : "favoris"));
              }}
              onMouseEnter={() => requestOpen("favoris")}
              onMouseLeave={scheduleClose}
              className="flex items-center gap-1 text-white hover:text-white/80 transition-colors"
            >
              <div className="relative">
                <Heart size={24} strokeWidth={1.5} />
                {favoritesCount > 0 && (
                  <span className="absolute -top-2 -right-2 text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1 bg-accent-gold text-accent-gold-foreground">
                    {favoritesCount > 99 ? "99+" : favoritesCount}
                  </span>
                )}
              </div>
              <span className="text-[13px] font-normal">Mes favoris</span>
            </button>
            {openBand === "favoris" && (
              <DesktopHoverBand
                kind="favoris"
                anchor="center"
                onMouseEnter={cancelClose}
                onMouseLeave={scheduleClose}
                onClose={() => setOpenBand(null)}
              />
            )}
          </div>

          {/* Panier */}
          <div className="flex items-center justify-center shrink-0">
            <button
              onClick={onCartClick}
              className="flex flex-col items-center text-white hover:text-white/80 transition-colors relative"
            >
              <div className="relative">
                <ShoppingCart size={20} />
                {totalItems > 0 && (
                  <span
                    className={`absolute -top-2 -right-3 text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1 bg-accent-gold text-accent-gold-foreground ${
                      cartBump ? "animate-cart-bump" : ""
                    }`}
                  >
                    {totalItems}
                  </span>
                )}
              </div>
              <span className="text-[13px] leading-tight mt-0.5">Panier</span>
            </button>
          </div>

          {/* Options de livraison */}
          <div className="flex items-center justify-center relative shrink-0">
            <button
              onClick={() => {
                cancelClose();
                setOpenBand((v) => (v === "delivery" ? null : "delivery"));
              }}
              onMouseEnter={() => requestOpen("delivery")}
              onMouseLeave={scheduleClose}
              className="flex items-center gap-1.5 text-white hover:text-white/80 transition-colors"
            >
              <Truck size={18} className="text-white" />
              <span className="text-[13px] leading-tight text-center">Options de livraison</span>
            </button>
            {openBand === "delivery" && (
              <DesktopHoverBand
                kind="delivery"
                anchor="right"
                onMouseEnter={cancelClose}
                onMouseLeave={scheduleClose}
                onClose={() => setOpenBand(null)}
              />
            )}
          </div>

          {/* WhatsApp */}
          <div className="flex items-center justify-center shrink-0">
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="relative flex items-center gap-1.5 text-white hover:text-white/80 transition-colors"
            >
              <WhatsAppIcon size={18} className="text-white" />
              <span className="text-[13px] leading-tight">WhatsApp</span>
              {msgCounts.whatsapp > 0 && (
                <span className="absolute -top-1 -right-1 bg-destructive text-white text-[8px] font-bold min-w-[14px] h-[14px] rounded-full flex items-center justify-center px-0.5">
                  {msgCounts.whatsapp > 9 ? "9+" : msgCounts.whatsapp}
                </span>
              )}
            </a>
          </div>
        </div>

        {/* ──── LINE 2 — Navigation tabs ──── */}
        <div
          className={`relative items-center h-[42px] bg-primary ${
            hideTabletNavRow ? "hidden lg:flex" : "flex"
          }`}
        >
          <button
            onClick={() => {
              const el = document.getElementById("desktop-nav-tabs");
              el?.scrollBy({ left: -200, behavior: "smooth" });
            }}
            className="absolute left-0 top-0 bottom-0 z-10 w-8 flex items-center justify-center bg-gradient-to-r from-primary to-transparent text-white/80 hover:text-white transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
          </button>

          <div
            id="desktop-nav-tabs"
            className="flex items-center h-full px-8 gap-0 overflow-x-auto scrollbar-hide"
            style={{ WebkitOverflowScrolling: "touch", scrollBehavior: "smooth" }}
          >
        {[
            { label: "Accueil", cat: "__home__", sub: "" },
            { label: "Trousseau", cat: "__trousseau__", sub: "" },
            { label: "Biberons et tétines", cat: "alimentation", sub: "biberons" },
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
          ].map((tab) => {
            const isActive =
              tab.cat === "__home__"
                ? location.pathname === "/"
                : tab.cat === "__trousseau__"
                ? location.pathname === "/trousseau"
                : (activeTab === tab.cat && new URLSearchParams(location.search).get("sub") === tab.sub);
            const bandKey =
              tab.cat === "__home__"
                ? null
                : tab.cat === "__trousseau__"
                ? "trousseau"
                : tab.cat;
            return (
              <button
                key={tab.label}
                onClick={() =>
                  tab.cat === "__home__"
                    ? navigate("/")
                    : tab.cat === "__trousseau__"
                    ? (cancelClose(), setOpenBand((v) => (v === "trousseau" ? null : "trousseau")), navigate("/trousseau"))
                    : navigate(`/categories?cat=${tab.cat}&sub=${tab.sub}`)
                }
                onMouseEnter={() => bandKey && requestOpen(bandKey)}
                onMouseLeave={() => bandKey && scheduleClose()}
                className={`shrink-0 px-4 h-full flex items-center text-[15px] whitespace-nowrap transition-all duration-200 text-white ${
                  isActive
                    ? "font-bold bg-white/[0.18] border-b-[3px] border-accent-gold"
                    : "font-normal border-b-[3px] border-transparent hover:bg-white/[0.08]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          </div>

          <button
            onClick={() => {
              const el = document.getElementById("desktop-nav-tabs");
              el?.scrollBy({ left: 200, behavior: "smooth" });
            }}
            className="absolute right-0 top-0 bottom-0 z-10 w-8 flex items-center justify-center bg-gradient-to-l from-primary to-transparent text-white/80 hover:text-white transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6"/></svg>
          </button>
        </div>

        {/* ──── LINE 3 (desktop only) — Bande déroulante générique ──── */}
        {openBand && (() => {
          // account / favoris / delivery sont rendus directement sous leur
          // bouton respectif (Line 1) — ils ne passent plus par cette bande.
          if (
            openBand === "delivery" ||
            openBand === "account" ||
            openBand === "favoris"
          ) {
            return null;
          }
          if (isHome) return null;
          const close = () => setOpenBand(null);
          const handlers = {
            onMouseEnter: cancelClose,
            onMouseLeave: scheduleClose,
            onClose: close,
          } as const;
          if (openBand === "trousseau") {
            return (
              <div ref={bandRef}>
                <DesktopHoverBand
                  kind="trousseau"
                  bundleCategories={bundleCategories ?? []}
                  {...handlers}
                />
              </div>
            );
          }
          // Sinon : bande catégorie
          const cat = (categories ?? []).find((c: any) => c.slug === openBand);
          if (!cat) return null;
          const subs = ((cat as any).subcategories ?? []).slice().sort(
            (a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
          );
          return (
            <div ref={bandRef}>
              <DesktopHoverBand
                kind="category"
                categoryName={cat.name}
                categorySlug={cat.slug}
                categoryEmoji={(cat as any).icon}
                subcategories={subs.map((s: any) => ({
                  id: s.id,
                  name: s.name,
                  slug: s.slug,
                  image_url: s.image_url ?? null,
                }))}
                {...handlers}
              />
            </div>
          );
        })()}

      </header>

      {/* Hamburger Drawer */}
      {drawerOpen && (
        <Suspense fallback={null}>
          <LazySidebarMenu open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        </Suspense>
      )}
    </>
  );
};

export default DesktopHeader;