import { useMemo } from "react";
import { Package, Sparkles } from "lucide-react";
import type { BundleRow } from "@/hooks/useBundles";
import { computeBundleSum } from "@/hooks/useBundles";
import ButtonBundlePrice from "@/components/ButtonBundlePrice";

interface BundleAmazonCardProps {
  bundle: BundleRow;
  onOpen?: (bundle: BundleRow) => void;
}

/**
 * AliExpress "Ventes Flash" style bundle card:
 * - Lavender/purple gradient card
 * - Header row: title + countdown timer + "À venir" pill
 * - 3x3 grid (9 product images) with violet "X restant" / "Stock faible" badges
 * - Price under each tile
 * - Tap opens bundle sheet
 */
const BundleAmazonCard = ({ bundle, onOpen }: BundleAmazonCardProps) => {
  const items = bundle.items ?? [];

  const sum = useMemo(() => computeBundleSum(bundle), [bundle]);
  const original = bundle.original_price ?? sum;
  const savings = Math.max(0, original - bundle.price);
  const bundleDiscountPct =
    original > 0 ? Math.round((savings / original) * 100) : 0;

  // Build tiles from bundle items (only real images, no padding)
  const tiles = items
    .map((it) => ({
      id: it.id,
      img: it.variant?.image_url || it.product?.images?.[0] || "",
      name: it.product?.name || "",
    }))
    .filter((t) => t.img)
    .slice(0, 9);

  // Adaptive column count based on tile count
  const count = tiles.length;
  const cols =
    count <= 1 ? 1 : count === 2 ? 2 : count <= 4 ? 2 : 3;
  const gridColsClass =
    cols === 1 ? "grid-cols-1" : cols === 2 ? "grid-cols-2" : "grid-cols-3";

  const handleOpen = () => onOpen?.(bundle);

  return (
    <article
      onClick={handleOpen}
      className="relative rounded-2xl shadow-sm overflow-hidden cursor-pointer active:scale-[0.99] transition-transform flex flex-col border-2 border-[#bdbdbd] bg-white"
    >
      {/* "Offre groupée" badge */}
      <span className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#e53935] to-[#b71c1c] text-white text-[10px] font-extrabold px-2 py-0.5 shadow-sm border border-[#8e0000]">
        <Sparkles size={10} className="text-white" />
        Offre groupée
      </span>

      {/* Adaptive grid of product tiles */}
      <div className={`grid ${gridColsClass} gap-[6px] px-2.5 pt-2.5 pb-2.5`}>
        {tiles.map((t) => (
          <div
            key={t.id}
            className="rounded-lg overflow-hidden"
          >
            <div className="relative w-full aspect-square">
              {t.img ? (
                <img
                  src={t.img}
                  alt={t.name}
                  className="w-full h-full object-contain p-1"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Package size={20} className="text-[#ccc]" />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Footer CTA: bundle price (shared component) */}
      <div className="mx-2.5 mb-2.5">
        <ButtonBundlePrice
          price={bundle.price}
          original={original}
          size="md"
          onClick={handleOpen}
        />
      </div>
    </article>
  );
};

export default BundleAmazonCard;
