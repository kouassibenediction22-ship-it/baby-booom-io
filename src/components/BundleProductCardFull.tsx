import { useMemo } from "react";
import { Package } from "lucide-react";
import { useDeliveryEstimate } from "@/hooks/useDeliveryEstimate";
import { useReviewStats } from "@/hooks/useReviewStats";
import type { BundleRow } from "@/hooks/useBundles";
import { computeBundleSum } from "@/hooks/useBundles";
import ButtonBundlePrice from "@/components/ButtonBundlePrice";

interface Props {
  bundle: BundleRow;
  onOpen?: (bundle: BundleRow) => void;
}

/**
 * Full-width bundle card for Trousseau category pages.
 * Vertical stack layout — width: 100%.
 */
const BundleProductCardFull = ({ bundle, onOpen }: Props) => {
  const items = bundle.items ?? [];
  const delivery = useDeliveryEstimate();
  const { data: reviewStats } = useReviewStats();

  const sum = useMemo(() => computeBundleSum(bundle), [bundle]);
  const original = bundle.original_price ?? sum;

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
      className="overflow-hidden bg-[#fafafa]"
      style={{ height: `${h}px`, borderRadius: "9px" }}
    >
      {t?.img ? (
        <img
          src={t.img}
          alt={t.name}
          className="w-full h-full object-cover object-center block"
          style={{ objectFit: "cover", objectPosition: "center" }}
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <Package size={20} className="text-[#ccc]" />
        </div>
      )}
    </div>
  );

  return (
    <article
      onClick={() => onOpen?.(bundle)}
      className="relative w-full bg-white cursor-pointer active:scale-[0.997] transition-transform overflow-hidden"
      style={{
        borderRadius: "16px",
        border: "0.5px solid #e0e0e0",
      }}
    >
      {/* Red bundle badge */}
      <span
        className="absolute z-10 inline-flex items-center"
        style={{
          top: "10px",
          left: "10px",
          background: "#e0251b",
          color: "#fff",
          fontSize: "10px",
          fontWeight: 700,
          borderRadius: "20px",
          padding: "3px 9px",
        }}
      >
        ✦ Offre groupée
      </span>

      {/* Image grid */}
      <div className="bg-white" style={{ padding: "10px 10px 0 10px" }}>
        <div className="grid grid-cols-3" style={{ gap: "6px" }}>
          {[0, 1, 2].map((i) => (
            <div key={`t-${i}`}>{renderTile(top[i], 100)}</div>
          ))}
        </div>
        <div className="grid grid-cols-2" style={{ gap: "6px", marginTop: "6px" }}>
          {[0, 1].map((i) => (
            <div key={`b-${i}`}>{renderTile(bottom[i], 88)}</div>
          ))}
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: "11px 12px 4px" }}>
        <h3
          style={{
            fontSize: "14px",
            fontWeight: 700,
            color: "#111",
            lineHeight: 1.3,
            margin: 0,
          }}
        >
          {bundle.name}
        </h3>

        {bundle.description && (
          <p
            className="line-clamp-2"
            style={{
              fontSize: "12px",
              color: "#666",
              lineHeight: 1.45,
              marginTop: "5px",
            }}
          >
            {bundle.description}
          </p>
        )}

        {/* Stars */}
        <div className="flex items-center gap-1" style={{ marginTop: "6px" }}>
          <div className="flex">
            {[1, 2, 3, 4, 5].map((i) => (
              <span
                key={i}
                style={{
                  color: i <= Math.round(avg) ? "#f5a623" : "#ddd",
                  fontSize: "12px",
                  lineHeight: 1,
                }}
              >
                ★
              </span>
            ))}
          </div>
          <span style={{ color: "#888", fontSize: "11px" }}>({count})</span>
        </div>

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
      </div>

      <div style={{ padding: "0 12px 12px" }}>
        <div style={{ marginTop: "8px" }}>
          <ButtonBundlePrice
            price={bundle.price}
            original={original}
            size="md"
            onClick={() => onOpen?.(bundle)}
          />
        </div>
      </div>
    </article>
  );
};

export default BundleProductCardFull;
