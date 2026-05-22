import { useState, useEffect, useRef } from "react";
import SEO from "@/components/SEO";

import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import HeroBanner from "@/components/HeroBanner";
import DesktopLayout from "@/components/DesktopLayout";
import ProductCard from "@/components/ProductCard";

import { useProducts, useCategories, useProductSections, formatPrice } from "@/hooks/useProducts";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { ChevronRight, Package } from "lucide-react";
import HeaderPromoStrip from "@/components/HeaderPromoStrip";
import BannerSliderComponent from "@/components/BannerSlider";

import CategoryStrip from "@/components/CategoryStrip";
import DesktopCategoryMarquee from "@/components/DesktopCategoryMarquee";
import DesktopFilterTabs from "@/components/DesktopFilterTabs";
import DesktopProductSections from "@/components/DesktopProductSections";
import { toast } from "sonner";
import TaggedSectionStrip from "@/components/TaggedSectionStrip";
import { CategoryStripSkeleton, CategorySectionsSkeleton } from "@/components/SectionSkeleton";
import BundleProductAutoSlider from "@/components/BundleProductAutoSlider";
import BundleCard from "@/components/BundleCard";
import { usePublicBundles, type BundleRow } from "@/hooks/useBundles";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Plus } from "lucide-react";
import { trackLead } from "@/lib/meta-pixel";

import bannerBabyWeek from "@/assets/banner-baby-week.jpg";
import bannerFlashSale from "@/assets/banner-flash-sale.jpg";
import bannerDelivery from "@/assets/banner-delivery.jpg";

/* ───────── Fallback banners ───────── */
const fallbackBanners = [
  { title: "BABY WEEK", subtitle: "Plongez dans l'univers Baby !", badge: "À PARTIR DU 02 MARS", cta_text: "DÉCOUVRIR", cta_link: "/categories", image_url: bannerBabyWeek, bg_color_from: "#25D366", bg_color_to: "#075E54" },
  { title: "Ventes Flash", subtitle: "Jusqu'à -50% sur les couches", badge: "OFFRE LIMITÉE", cta_text: "VOIR LES OFFRES", cta_link: "/categories", image_url: bannerFlashSale, bg_color_from: "#FF6B35", bg_color_to: "#D4380D" },
  { title: "Livraison gratuite", subtitle: "Dès 80 000 FCFA d'achats", badge: "PROMOTION", cta_text: "EN PROFITER", cta_link: "/categories", image_url: bannerDelivery, bg_color_from: "#25D366", bg_color_to: "#075E54" },
];

/* ───────── Product types ───────── */
interface SliderProduct {
  id: string;
  name: string;
  price: number;
  image: string;
  stock: number;
  description: string;
  categoryId: string;
  subcategoryId: string;
  discount?: number;
  sale_price?: number | null;
  original_price?: number | null;
  has_variants?: boolean;
  favorites_count?: number | null;
  tags?: string[] | null;
}

const CategorySection = ({
  name,
  icon,
  products,
  slug,
}: {
  name: string;
  icon: string;
  products: SliderProduct[];
  slug: string;
}) => {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || products.length <= 2) return;
    timerRef.current = setInterval(() => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (el.scrollLeft >= maxScroll - 10) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        const cardWidth = el.clientWidth * 0.44;
        el.scrollBy({ left: cardWidth, behavior: "smooth" });
      }
    }, 3000);
    return () => clearInterval(timerRef.current);
  }, [products.length]);

  if (products.length === 0) return null;

  const handleAdd = (e: React.MouseEvent, p: SliderProduct) => {
    e.stopPropagation();
    if (p.has_variants) {
      navigate(`/produit/${p.id}`);
      return;
    }
    addToCart({
      id: p.id, name: p.name, price: p.price, image: p.image,
      stock: p.stock, description: p.description,
      categoryId: p.categoryId, subcategoryId: p.subcategoryId,
      sale_price: p.sale_price,
      original_price: p.original_price,
      has_variants: p.has_variants,
    });
    toast.success(`${p.name} ajouté au panier`);
  };

  return (
    <section className="md:bg-white md:mx-0 md:my-0 md:pt-0 md:pb-4 md:border-t md:border-border bg-white rounded-xl mx-2 overflow-hidden shadow-card">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <h2 className="text-foreground font-bold text-[19px] md:text-[21px]">
            {name}
          </h2>
        </div>
        <button
          onClick={() => navigate(`/categories?cat=${slug}`)}
          className="flex items-center gap-0.5 text-[17px] font-semibold text-primary-dark active:opacity-70 transition-opacity"
        >
          Voir tout
          <ChevronRight size={18} />
        </button>
      </div>
      <div
        ref={scrollRef}
        className="flex gap-2 overflow-x-auto scrollbar-hide px-3 py-3 md:grid md:grid-cols-2 md:overflow-visible md:gap-3 lg:grid lg:grid-cols-4 lg:overflow-visible"
        onTouchStart={() => clearInterval(timerRef.current)}
      >
        {products.map((p) => (
          <div key={p.id} className="min-w-[140px] max-w-[140px] shrink-0 md:min-w-0 md:max-w-none lg:min-w-0 lg:max-w-none">
            <ProductCard
              product={{
                id: p.id, name: p.name, price: p.price,
                image: p.image, stock: p.stock,
                description: p.description,
                categoryId: p.categoryId, subcategoryId: p.subcategoryId,
                sale_price: p.sale_price,
                original_price: p.original_price,
                has_variants: p.has_variants,
                favorites_count: p.favorites_count,
                tags: p.tags ?? [],
              }}
              directNavigate
              onTap={() => navigate(`/produit/${p.id}`)}
            />
          </div>
        ))}
      </div>
    </section>
  );
};

/* ───────── Main Index ───────── */
const Index = () => {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { data: products, isLoading: loadingProducts } = useProducts();
  const { data: categories, isLoading: loadingCategories } = useCategories();
  const { data: productSections } = useProductSections();
  const { data: publicBundles } = usePublicBundles();
  const [selectedBundle, setSelectedBundle] = useState<BundleRow | null>(null);
  const { addToCart } = useCart();

  const [activeFilter, setActiveFilter] = useState("all");

  const currentProducts = products || [];

  const productsByCategory = (categoryId: string): SliderProduct[] => {
    return currentProducts
      .filter((p) => p.category_id === categoryId)
      .map((p) => ({
        id: p.id, name: p.name, price: p.price,
        image: p.images?.[0] || "", stock: p.stock,
        description: p.description || "",
        categoryId: p.category_id || "", subcategoryId: p.subcategory_id || "",
        sale_price: (p as any).sale_price,
        original_price: (p as any).original_price,
        has_variants: (p as any).has_variants,
        favorites_count: (p as any).favorites_count,
        tags: (p as any).tags ?? [],
        discount: (p as any).sale_price && (p as any).sale_price < p.price
          ? Math.round((p.price - (p as any).sale_price) / p.price * 100)
          : undefined,
      }));
  };

  const sortedCategories = categories || [];

  const selectedCategory = activeFilter !== "all"
    ? sortedCategories.find((c) => c.slug === activeFilter)
    : null;

  const rightPanelTitle = selectedCategory ? selectedCategory.name : "Tous les produits";

  const rightPanelTabs = [
    { key: "all", label: "Tout", tag: "" },
    { key: "trousseau", label: "Trousseau", tag: "trousseau" },
    { key: "marques", label: "Marques", tag: "marques" },
  ];

  const [rightPanelTab, setRightPanelTab] = useState("all");

  const activeTag = rightPanelTabs.find((t) => t.key === rightPanelTab)?.tag || "";

  const rightPanelProducts = (() => {
    let source = selectedCategory
      ? currentProducts.filter((p) => p.category_id === selectedCategory.id)
      : currentProducts;

    if (activeTag) {
      source = source.filter((p) => (p as any).tags?.includes(activeTag));
    }

    return source.slice(0, 30).map((p, i) => ({
      id: p.id, name: p.name, price: p.price,
      image: p.images?.[0] || "", stock: p.stock,
      description: p.description || "",
      categoryId: p.category_id || "", subcategoryId: p.subcategory_id || "",
      tags: (p as any).tags ?? [],
      discount: i % 4 === 0 ? [15, 20, 25, 30][i % 4] : undefined,
    }));
  })();

  const rightPanel = (
    <div className="p-4">
      <div className="bg-white rounded-xl px-3 py-2 mb-4 shadow-sm border border-border">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
        {rightPanelTabs.map((tab) => {
          const isActive = rightPanelTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => {
                if (tab.key === "marques") {
                  navigate("/marques");
                } else {
                  setRightPanelTab(tab.key);
                }
              }}
              className={`shrink-0 px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-all whitespace-nowrap border-0 hover:bg-foreground hover:text-background ${
                isActive
                  ? "bg-foreground text-background"
                  : "bg-accent-gold text-accent-gold-foreground"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
        </div>
      </div>

      <div key={rightPanelTab} className="animate-in fade-in duration-200">
          {rightPanelProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Package size={36} className="mb-3 opacity-40" />
              <p className="text-sm font-medium">Aucun produit dans cette section</p>
              <button
                onClick={() => navigate("/")}
                className="mt-4 px-4 py-2 text-sm font-medium rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Explorer le catalogue
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {rightPanelProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  product={{
                    id: p.id, name: p.name, price: p.price,
                    image: p.image, stock: p.stock,
                    description: p.description,
                    categoryId: p.categoryId, subcategoryId: p.subcategoryId,
                    has_variants: false,
                    tags: p.tags ?? [],
                  }}
                  directNavigate
                  onTap={() => navigate(`/produit/${p.id}`)}
                />
              ))}
            </div>
          )}
      </div>
    </div>
  );

  return (
    <DesktopLayout rightPanel={rightPanel}>
      <SEO path="/" />
      <div className="min-h-screen pb-16 lg:pb-0 bg-[#F5F0E8]">
        <Header hideMenu />
        <HeroBanner />

        <main className="pt-[148px] md:pt-0 space-y-4 md:space-y-6 pb-8 md:px-4 lg:px-4 scroll-smooth">

          {/* 1. Hero / Banner principal */}
          <section id="accueil" className="mt-2 md:mt-0 scroll-mt-[160px]">
            <BannerSliderComponent />
          </section>

          {/* 3. Filtres desktop */}
          <DesktopFilterTabs activeSlug={activeFilter} onFilterChange={setActiveFilter} />
          <DesktopProductSections />

          {/* 4. CategoryStrip (tablette uniquement) */}
          <section id="categories-tablet" className="hidden md:block lg:hidden scroll-mt-[160px]">
            {loadingCategories ? (
              <CategoryStripSkeleton />
            ) : (
              categories && categories.length > 0 && <CategoryStrip categories={categories} />
            )}
          </section>

          {/* 5. Sections CTA / produits taggés (Vente flash, Nouveautés, etc.) */}
          <section className="space-y-4 md:space-y-6">
            {productSections?.map((sec) => (
              <TaggedSectionStrip
                key={sec.slug}
                slug={sec.slug}
                label={sec.label}
                colorHex={sec.color_hex || "#000000"}
              />
            ))}
          </section>

          {/* 6. Sections par catégorie (mobile + tablette) */}
          <section id="categories" className="lg:hidden space-y-4 md:space-y-6 scroll-mt-[160px]">
            {loadingCategories || loadingProducts ? (
              <CategorySectionsSkeleton count={3} />
            ) : (
              sortedCategories.map((cat) => (
                <div key={cat.id}>
                  <CategorySection
                    name={cat.name}
                    icon={cat.icon || ""}
                    slug={cat.slug}
                    products={productsByCategory(cat.id)}
                  />
                  {cat.slug === "alimentation" && publicBundles && publicBundles.length > 0 && (
                    <section
                      className="md:bg-white md:mx-0 md:my-0 md:pt-0 md:pb-4 md:border-t md:border-border bg-white rounded-xl mx-2 overflow-hidden shadow-card mt-4 md:mt-6"
                    >
                      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                        <h2 className="text-foreground font-bold text-[19px] md:text-[21px]">
                          Composez votre trousseau
                        </h2>
                        <button
                          onClick={() => navigate("/trousseau")}
                          className="flex items-center gap-0.5 text-[17px] font-semibold text-primary-dark active:opacity-70 transition-opacity"
                        >
                          Voir tout
                          <ChevronRight size={18} />
                        </button>
                      </div>
                      <div className="px-3 py-3">
                        <BundleProductAutoSlider
                          bundles={publicBundles}
                          onOpen={(b) => setSelectedBundle(b)}
                        />
                      </div>
                    </section>
                  )}
                </div>
              ))
            )}
          </section>

          {/* Bundle preview sheet */}
          <Sheet open={!!selectedBundle} onOpenChange={(o) => !o && setSelectedBundle(null)}>
            <SheetContent
              side="bottom"
              className="h-[90vh] md:h-[88vh] md:max-w-2xl md:mx-auto p-0 rounded-t-2xl flex flex-col"
            >
              {selectedBundle && (
                <>
                  <div className="flex-1 overflow-y-auto p-3 md:p-6">
                    <BundleCard bundle={selectedBundle} />
                  </div>
                  <div className="border-t border-[#e5e7eb] bg-white p-3 md:p-4 sticky bottom-0">
                    <button
                      type="button"
                      onClick={() => {
                        const b = selectedBundle;
                        const original = b.original_price ?? b.price;
                        const discountPct = original > 0 ? Math.round(((original - b.price) / original) * 100) : 0;
                        const items = b.items ?? [];
                        try {
                          addToCart(
                            {
                              id: `bundle-${b.id}`,
                              name: b.name,
                              price: b.price,
                              original_price: original,
                              sale_price: null,
                              discount_percent: discountPct || null,
                              categoryId: "",
                              subcategoryId: "",
                              description: b.description || "",
                              image: b.cover_image || items[0]?.product?.images?.[0] || "",
                              stock: 99,
                              has_variants: false,
                              parcel_size: "large",
                            } as any,
                            undefined,
                            {
                              id: b.id,
                              name: b.name,
                              cover_image: b.cover_image || null,
                              price: b.price,
                              original_price: original,
                              sub_items: items.map((it) => ({
                                product_id: it.product_id,
                                product_name: it.product?.name || "",
                                product_image: it.variant?.image_url || it.product?.images?.[0] || "",
                                variant_id: it.variant_id ?? null,
                                variant_label: null,
                                quantity: it.quantity,
                              })),
                            },
                          );
                          trackLead(b.name);
                          toast.success(`Trousseau « ${b.name} » ajouté au panier`);
                          setSelectedBundle(null);
                        } catch (e: any) {
                          toast.error(e?.message || "Impossible d'ajouter au panier");
                        }
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3.5 text-[16px] font-bold text-[#0F1111] active:scale-[0.98] transition-transform shadow-sm"
                      style={{ backgroundColor: "#FFD700" }}
                    >
                      <Plus size={18} strokeWidth={2.5} />
                      Ajouter au panier
                    </button>
                  </div>
                </>
              )}
            </SheetContent>
          </Sheet>

          {/* 7. Footer */}
          <div className="mx-2 md:mx-0">
            <div className="bg-white rounded-xl px-4 py-6 text-center shadow-sm">
              <p className="text-[13px] font-semibold text-foreground">Baby Booom</p>
              <p className="text-[11px] text-muted-foreground mt-1">Tout pour bébé — Côte d'Ivoire, Abidjan</p>
              <p className="text-[10px] text-muted-foreground/70 mt-2">© 2025 Baby Booom. Tous droits réservés.</p>
            </div>
          </div>
        </main>

        <BottomNav />
      </div>
    </DesktopLayout>
  );
};

export default Index;
