import { useNavigate, useSearchParams } from "react-router-dom";
import SEO from "@/components/SEO";
import { Sparkles, ChevronRight } from "lucide-react";
import { usePublicBundles, useBundleCategories } from "@/hooks/useBundles";
import Header from "@/components/Header";
import BundleCard from "@/components/BundleCard";
import BundleProductCard from "@/components/BundleProductCard";
import BundleProductAutoSlider from "@/components/BundleProductAutoSlider";
import BundleProductCardFull from "@/components/BundleProductCardFull";
import DesktopHeader from "@/components/DesktopHeader";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { useState, useMemo } from "react";
import type { BundleRow } from "@/hooks/useBundles";
import DesktopCategorySidebar from "@/components/DesktopCategorySidebar";

const TrousseauPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const activeCatSlug = searchParams.get("cat") || "";
  const { data: bundles, isLoading } = usePublicBundles();
  const { data: bundleCategories } = useBundleCategories();
  const [selected, setSelected] = useState<BundleRow | null>(null);

  const list = bundles ?? [];

  const activeCategory = useMemo(
    () => (bundleCategories ?? []).find((c) => c.slug === activeCatSlug) || null,
    [bundleCategories, activeCatSlug]
  );

  const seo = useMemo(() => {
    if (activeCategory) {
      return {
        title: `${activeCategory.name} — Trousseaux bébé | Baby Booom`,
        description: `Découvrez le ${activeCategory.name} : packs complets à prix grossiste, livrés à Abidjan par Baby Booom.`,
        path: `/trousseau?cat=${activeCategory.slug}`,
      };
    }
    return {
      title: "Trousseaux bébé complets à prix grossiste | Baby Booom",
      description:
        "Trousseaux bébé complets : baignoire, lit, poussette et plus en un seul pack. Composez vos Trousseaux à prix grossiste, livrés à Abidjan par Baby Booom.",
      path: "/trousseau",
    };
  }, [activeCategory]);

  /**
   * One section per bundle_category. If a category is active in URL,
   * show only that section. Bundles without a category fall under "Autres trousseaux".
   */
  const sections = useMemo(() => {
    const cats = bundleCategories ?? [];
    const result: { slug: string; title: string; items: BundleRow[] }[] = cats.map((c) => ({
      slug: c.slug,
      title: c.name,
      items: list.filter((b) => (b as any).bundle_category_id === c.id),
    }));
    if (activeCatSlug) {
      return result.filter((s) => s.slug === activeCatSlug);
    }
    return result.filter((s) => s.items.length > 0);
  }, [list, bundleCategories, activeCatSlug]);

  return (
    <div className="min-h-screen bg-transparent pb-6">
      <SEO title={seo.title} description={seo.description} path={seo.path} />
      {/* Mobile header (mobile only) */}
      <div className="md:hidden">
        <Header showCart showBack />
      </div>
      {/* Tablet + desktop header */}
      <div className="hidden md:block">
        <DesktopHeader />
      </div>

      <div className="lg:flex lg:items-start pt-[156px] md:pt-[104px] lg:pt-[104px]">
        {/* Desktop-only left sidebar */}
        <DesktopCategorySidebar />

        <main className="flex-1 min-w-0 px-3 md:px-6 lg:px-10 lg:py-4 max-w-[1280px] mx-auto lg:mx-0">
        {/* Bande d'introduction supprimée à la demande (mobile, tablette, desktop). */}

        {isLoading ? (
          <div className="flex gap-3 overflow-hidden">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="shrink-0 w-[85%] sm:w-[60%] md:w-[48%] lg:w-[32%] h-[360px] bg-white rounded-2xl animate-pulse border border-[#eee]"
              />
            ))}
          </div>
        ) : sections.length === 0 || sections.every((s) => s.items.length === 0) ? (
          <div className="text-center mt-10 px-6">
            <Sparkles size={36} className="mx-auto text-[#4a7fa5] mb-2" />
            <p className="text-sm font-serif font-bold text-[#222]">
              {activeCatSlug
                ? `Aucun trousseau disponible dans « ${bundleCategories?.find(c => c.slug === activeCatSlug)?.name ?? "cette catégorie"} » pour le moment`
                : "Aucun trousseau disponible pour le moment"}
            </p>
            <p className="text-sm font-serif text-[#666] mt-1 opacity-100 leading-relaxed">
              Découvrez nos autres trousseaux ou contactez-nous pour une composition sur mesure.
            </p>
            <div className="mt-4 flex flex-col sm:flex-row gap-2 justify-center">
              <button
                onClick={() => navigate("/trousseau")}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#4a7fa5] text-white text-sm font-bold"
              >
                Voir tous les trousseaux
              </button>
              <button
                onClick={() => navigate("/aide")}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-full border border-[#4a7fa5] text-[#4a7fa5] text-sm font-bold"
              >
                Nous contacter
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 md:space-y-8">
            {sections.map((sec) => (
              <section
                key={sec.title}
                className="md:mx-0 md:my-0 md:pt-0 md:pb-4 rounded-xl mx-0 overflow-hidden bg-white shadow-sm"
              >
                {/* Bande style "Welcome newcomers" — dégradé orange→rose + carte crème + bouton circulaire orange */}
                <div className="relative px-3 pt-2 pb-2 md:px-4 md:pt-3 md:pb-2">
                  <div className="relative">
                    {/* Titre + bouton "Voir plus" à droite */}
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="text-[#222] font-extrabold text-[14px] md:text-[18px] lg:text-[20px] leading-tight m-0">
                        {sec.title}
                      </h2>
                      {!activeCatSlug && (
                        <button
                          type="button"
                          onClick={() => navigate(`/trousseau?cat=${sec.slug}`)}
                          className="shrink-0 inline-flex items-center justify-center gap-1 text-[#222] p-1 md:text-sm md:font-semibold transition-colors hover:text-[#4a7fa5]"
                          aria-label="Voir plus"
                        >
                          <span className="hidden md:inline">Voir plus</span>
                          <ChevronRight size={20} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                <div className="px-3 pb-3 pt-1">
                  {activeCatSlug ? (
                    <div
                      className="bundle-grid-2 flex flex-col md:grid md:grid-cols-2 md:gap-4 w-full"
                      style={{ gap: "14px", padding: "0 14px" }}
                    >
                      {sec.items.map((b) => (
                        <BundleProductCardFull
                          key={b.id}
                          bundle={b}
                          onOpen={(bb) => setSelected(bb)}
                        />
                      ))}
                    </div>
                  ) : (
                    <BundleProductAutoSlider
                      bundles={sec.items}
                      onOpen={(bb) => setSelected(bb)}
                    />
                  )}
                </div>
              </section>
            ))}
          </div>
        )}
        </main>
      </div>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent
          side="bottom"
          className="h-[90vh] md:h-[88vh] md:max-w-2xl md:mx-auto overflow-y-auto p-3 md:p-6 rounded-t-2xl"
        >
          {selected && <BundleCard bundle={selected} />}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default TrousseauPage;
