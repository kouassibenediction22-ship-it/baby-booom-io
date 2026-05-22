import { useMemo } from "react";
import { Package } from "lucide-react";
import { useDeliveryEstimate } from "@/hooks/useDeliveryEstimate";
import { useReviewStats } from "@/hooks/useReviewStats";
import type { BundleRow } from "@/hooks/useBundles";
import { computeBundleSum } from "@/hooks/useBundles";
import ButtonBundlePrice from "@/components/ButtonBundlePrice";

interface BundleProductCardProps {
  bundle: BundleRow;
  onOpen?: (bundle: BundleRow) => void;
}

/**
 * Reusable card for Baby Booom product bundles.
 * Same visual style as standard product cards (white, 16px radius, 220px wide).
 * Top: 5-image grid (3 + 2). Bottom: name, stars, delivery date, bundle price.
 */
const BundleProductCard = ({ bundle, onOpen }: BundleProductCardProps) => {
  const items = bundle.items ?? [];
  const delivery = useDeliveryEstimate();
  const { data: reviewStats } = useReviewStats();

  const sum = useMemo(() => computeBundleSum(bundle), [bundle]);
  const original = bundle.original_price ?? sum;

  // Aggregated review average across products in the bundle
  const { avg, count } = useMemo(() => {
    if (!reviewStats) return { avg: 0, count: 0 };
    let total = 0;
    let n = 0;
    items.forEach((it) => {
      const s = reviewStats[it.product_id];
      if (s && s.count > 0) {
        total += s.avg * s.count;
        n += s.count;
      }
    });
    return { avg: n > 0 ? total / n : 0, count: n };
  }, [items, reviewStats]);

  const tiles = items
    .map((it) => ({
      id: it.id,
      img: it.variant?.image_url || it.product?.images?.[0] || "",
      name: it.product?.name || "",
    }))
    .filter((t) => t.img)
    .slice(0, 5);

  const top = tiles.slice(0, 3);
  const bottom = tiles.slice(3, 5);

  const renderTile = (t: { id: string; img: string; name: string } | undefined, h: number) => (
    <div
      className="rounded-lg overflow-hidden bg-[#fafafa]"
      style={{ height: `${h}px` }}
    >
      {t?.img ? (
        <img
          src={t.img}
          alt={t.name}
          className="w-full h-full object-cover"
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <Package size={16} className="text-[#ccc]" />
        </div>
      )}
    </div>
  );

  return (
    <article
      onClick={() => onOpen?.(bundle)}
      className="relative shrink-0 w-[220px] bg-white cursor-pointer active:scale-[0.99] transition-transform overflow-hidden"
      style={{
        borderRadius: "16px",
        border: "0.5px solid #e0e0e0",
      }}
    >
      {/* Bundle badge */}
      <span
        className="absolute z-10 inline-flex items-center gap-1 bg-white"
        style={{
          top: "16px",
          left: "16px",
          color: "#e0251b",
          fontSize: "10px",
          fontWeight: 700,
          borderRadius: "20px",
          padding: "3px 8px",
          border: "1px solid #fde0de",
        }}
      >
        ✦ Offre groupée
      </span>

      {/* Image grid: 3 top + 2 bottom */}
      <div className="bg-white" style={{ padding: "8px" }}>
        <div className="grid grid-cols-3" style={{ gap: "5px" }}>
          {[0, 1, 2].map((i) => (
            <div key={`t-${i}`}>{renderTile(top[i], 80)}</div>
          ))}
        </div>
        <div className="grid grid-cols-2" style={{ gap: "5px", marginTop: "5px" }}>
          {[0, 1].map((i) => (
            <div key={`b-${i}`}>{renderTile(bottom[i], 72)}</div>
          ))}
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: "9px 10px 10px" }}>
        <h3
          className="line-clamp-2"
          style={{
            fontSize: "12px",
            fontWeight: 600,
            color: "#111",
            lineHeight: 1.35,
            margin: 0,
          }}
        >
          {bundle.name}
        </h3>

        {/* Stars */}
        <div className="flex items-center gap-1" style={{ marginTop: "5px" }}>
          <div className="flex">
            {[1, 2, 3, 4, 5].map((i) => (
              <span
                key={i}
                style={{
                  color: i <= Math.round(avg) ? "#f5a623" : "#ddd",
                  fontSize: "11px",
                  lineHeight: 1,
                }}
              >
                ★
              </span>
            ))}
          </div>
          <span style={{ color: "#888", fontSize: "11px" }}>({count})</span>
        </div>

        {/* Delivery date */}
        {delivery && (
          <p
            style={{
              color: "#067d62",
              fontSize: "11px",
              fontWeight: 600,
              marginTop: "4px",
            }}
          >
            {delivery}
          </p>
        )}

        {/* Price CTA (shared component) */}
        <div style={{ marginTop: "8px" }}>
          <ButtonBundlePrice
            price={bundle.price}
            original={original}
            size="sm"
            onClick={() => onOpen?.(bundle)}
          />
        </div>
      </div>
    </article>
  );
};

export default BundleProductCard;