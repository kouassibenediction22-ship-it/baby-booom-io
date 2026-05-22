import { ChevronRight } from "lucide-react";
import { formatPrice } from "@/hooks/useProducts";

export interface ButtonBundlePriceProps {
  /** Bundle price (current selling price). */
  price: number;
  /** Original price (before discount). When > price, displayed as strikethrough or as -X% chip. */
  original?: number;
  /** Subtitle text shown below the price when there is no discount. Defaults to "Voir l'offre groupée". */
  text?: string;
  /** Click handler. The component already calls stopPropagation. */
  onClick?: () => void;
  /** Visual size variant. */
  size?: "sm" | "md";
  /** Outer wrapper class (margins, etc.). */
  className?: string;
  /** Accessible label override. */
  ariaLabel?: string;
}

/**
 * Reusable price CTA used across all bundle cards
 * (BundleProductCard, BundleProductCardFull, BundleAmazonCard).
 *
 * Cream pill with bold price + small subtitle and an orange circular
 * chevron button on the right. Includes hover/active polish.
 */
const ButtonBundlePrice = ({
  price,
  original,
  text = "Voir l'offre groupée",
  onClick,
  size = "md",
  className = "",
  ariaLabel,
}: ButtonBundlePriceProps) => {
  const hasDiscount = typeof original === "number" && original > price;
  const discountPct = hasDiscount
    ? Math.round(((original! - price) / original!) * 100)
    : 0;

  const priceFontSize = size === "sm" ? 15 : 16;
  const padding = size === "sm" ? "9px 10px" : "10px 12px";
  const circleSize = size === "sm" ? 26 : 28;
  const chevronSize = size === "sm" ? 15 : 16;

  return (
    <button
      type="button"
      aria-label={ariaLabel ?? `Voir l'offre groupée à ${formatPrice(price)}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className={`group w-full flex items-center justify-between gap-2 bg-[#fff1de] hover:bg-[#ffe6c4] active:bg-[#ffdbac] border border-[#f5e0c2] hover:border-[#ecc995] shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-[0_6px_14px_rgba(255,140,66,0.25)] active:shadow-[0_2px_6px_rgba(255,140,66,0.2)] hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.985] transition-all duration-200 ease-out ${className}`}
      style={{
        borderRadius: "14px",
        padding,
        color: "#1a1a1a",
      }}
    >
      <div className="flex flex-col items-start min-w-0">
        <div className="flex items-baseline gap-1.5">
          <span style={{ fontSize: priceFontSize, fontWeight: 800, color: "#1a1a1a" }}>
            {formatPrice(price)}
          </span>
          {hasDiscount && (
            <span style={{ fontSize: size === "sm" ? 11 : 12, fontWeight: 700, color: "#e0251b" }}>
              -{discountPct}%
            </span>
          )}
        </div>
        {hasDiscount ? (
          <span
            style={{
              fontSize: 11,
              color: "#6b6b6b",
              textDecoration: "line-through",
              marginTop: 2,
            }}
          >
            {formatPrice(original!)}
          </span>
        ) : (
          <span style={{ fontSize: 11, color: "#6b6b6b", marginTop: 2, fontWeight: 600 }}>
            {text}
          </span>
        )}
      </div>
      <span
        className="shrink-0 flex items-center justify-center group-hover:bg-[#ff7a28] group-active:bg-[#ef6a18] group-hover:scale-110 group-active:scale-95 group-hover:shadow-[0_4px_10px_rgba(255,122,40,0.5)] transition-all duration-200 ease-out"
        style={{
          width: circleSize,
          height: circleSize,
          borderRadius: 9999,
          background: "#ff8c42",
          boxShadow: "0 2px 4px rgba(255,140,66,0.4)",
        }}
      >
        <ChevronRight
          size={chevronSize}
          className="text-white group-hover:translate-x-0.5 transition-transform duration-200"
          strokeWidth={3}
        />
      </span>
    </button>
  );
};

export default ButtonBundlePrice;