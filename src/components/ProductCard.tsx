/* ProductCard v2 */
import { Plus, Heart, Star } from "lucide-react";
import { useCart, type SelectedVariant } from "@/context/CartContext";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import type { Product } from "@/data/products";
import { useReviewStats } from "@/hooks/useReviewStats";
import { useDeliveryEstimate } from "@/hooks/useDeliveryEstimate";
import { optimizeStorageImage } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useState } from "react";
import { hasFreeDeliveryTag } from "@/lib/free-delivery";

/** Étiquette "Livraison gratuite" façon badge "Choice" (jaune, texte noir, sans icône). */
const FreeDeliveryBadge = () => (
  <span className="inline-flex items-center bg-[#FFD700] text-black text-[11px] font-extrabold tracking-tight px-2 py-[3px] rounded-md leading-none mt-1 w-fit">
    Livraison gratuite
  </span>
);

/**
 * Smart product image: lazy-loaded by default, async decode, fixed aspect-square,
 * grey shimmer placeholder until loaded, never shows the broken-image icon.
 */
const SmartProductImage = ({
  src,
  alt,
  size,
  className = "",
  hover = false,
}: {
  src: string;
  alt: string;
  size: number;
  className?: string;
  hover?: boolean;
}) => {
  const [state, setState] = useState<"loading" | "loaded" | "error">(src ? "loading" : "error");
  const showImg = state !== "error" && !!src;
  return (
    <div className={`relative w-full h-full ${state === "loaded" ? "" : "img-shimmer"}`}>
      {showImg && (
        <img
          src={src}
          alt={alt}
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          onLoad={() => setState("loaded")}
          onError={() => setState("error")}
          className={`w-full h-full object-cover transition-opacity duration-200 ${
            state === "loaded" ? "opacity-100" : "opacity-0"
          } ${hover ? "transition-transform duration-300 group-hover:scale-105" : ""} ${className}`}
        />
      )}
    </div>
  );
};

interface ProductVariant {
  id: string;
  size: string | null;
  age?: string | null;
  color: string | null;
  color_hex: string | null;
  gender: string | null;
  price_override: number | null;
  sale_price_override: number | null;
  image_url: string | null;
  is_available: boolean;
  stock_quantity: number;
}

interface ProductCardProps {
  product: Product;
  onTap?: () => void;
  /** When true, tapping the card calls onTap directly instead of showing the mobile action bar. */
  directNavigate?: boolean;
}

/* ── Format price Amazon-style: "6 284" with superscript "F" ── */
const formatPriceAmazon = (price: number) => {
  const formatted = new Intl.NumberFormat("fr-FR").format(price);
  return (
    <>
      <span className="font-[800]">{formatted}</span>
      <span className="text-[0.55em] align-super ml-[1px] font-bold">F</span>
    </>
  );
};

/* ── Heart Favorite Button ── */
const HeartFavBtn = ({ productId, alwaysVisible = false }: { productId: string; alwaysVisible?: boolean }) => {
  const { isFavorite, toggleFavorite } = useFavoriteIds();
  const isFav = isFavorite(productId);

  const handleToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await toggleFavorite(productId);
  };

  return (
    <button
      onClick={handleToggle}
      className={`w-7 h-7 rounded-full backdrop-blur-sm flex items-center justify-center shadow transition-all duration-200 hover:scale-110 hover:bg-accent-gold ${isFav ? "bg-[#FFD700]" : "bg-white/90"} ${
        alwaysVisible ? "" : "opacity-0 group-hover:opacity-100 group-active:opacity-100"
      }`}
    >
      <Heart
        size={14}
        className={isFav ? "text-red-500 fill-red-500" : "text-gray-400"}
        fill={isFav ? "currentColor" : "none"}
      />
    </button>
  );
};

/* ── Star rating display ── */
const StarRating = ({ rating, count }: { rating: number; count: number }) => (
  <div className="flex items-center gap-0.5">
    <span className="text-[11px] font-medium text-foreground leading-none">{rating.toFixed(1)}</span>
    <div className="flex items-center ml-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={11}
          className={i < Math.round(rating) ? "text-star-rating fill-star-rating" : "text-gray-300 fill-gray-300"}
        />
      ))}
    </div>
    <span className="text-[11px] text-muted-foreground ml-0.5">{count}</span>
  </div>
);

/* ── Favorites count display ── */
const FavoritesCount = ({ count }: { count: number }) => {
  if (!count || count <= 0) return null;
  return (
    <div className="flex items-center gap-1">
      <Heart size={12} className="text-red-500 fill-red-500" />
      <span className="text-[12px] text-muted-foreground">{count} favori{count > 1 ? "s" : ""}</span>
    </div>
  );
};

const ProductCard = ({ product, onTap, directNavigate = false }: ProductCardProps) => {
  const { addToCart } = useCart();
  const queryClient = useQueryClient();
  const deliveryEstimate = useDeliveryEstimate();
  const { data: reviewStats } = useReviewStats();

  const hasSale = product.sale_price && product.sale_price < product.price;
  const displayPrice = hasSale ? product.sale_price! : product.price;
  const discountPercent = hasSale
    ? Math.round(((product.price - product.sale_price!) / product.price) * 100)
    : 0;

  const flashPrice = (product as any).flash_sale_price;
  const isFlash = !!flashPrice && flashPrice < product.price;
  const isPromo = hasSale && !isFlash;

  const favCount = (product as any).favorites_count ?? 0;
  const stats = reviewStats?.[product.id];
  const avgRating = stats?.avg ?? 0;
  const reviewCount = stats?.count ?? 0;
  const isFreeDelivery = hasFreeDeliveryTag(product);

  const resolveDefaultVariant = async (): Promise<SelectedVariant | undefined> => {
    if (!product.has_variants) return undefined;

    const variants = await queryClient.fetchQuery({
      queryKey: ["product-card-variants", product.id],
      queryFn: async () => {
        const { data, error } = await supabase
          .from("product_variants")
          .select("id, size, age, color, color_hex, gender, price_override, sale_price_override, image_url, is_available, stock_quantity")
          .eq("product_id", product.id);

        if (error) throw error;
        return (data ?? []) as ProductVariant[];
      },
      staleTime: 5 * 60 * 1000,
    });

    const preferredVariant =
      variants.find((variant) => variant.is_available && variant.stock_quantity > 0) ??
      variants.find((variant) => variant.is_available) ??
      variants[0];

    if (!preferredVariant) return undefined;

    return {
      variant_id: preferredVariant.id,
      size: preferredVariant.size,
      age: preferredVariant.age,
      color: preferredVariant.color,
      color_hex: preferredVariant.color_hex,
      gender: preferredVariant.gender,
      price_override: preferredVariant.price_override,
      sale_price_override: preferredVariant.sale_price_override,
      image_url: preferredVariant.image_url,
    };
  };

  const addProductDirectlyToCart = async () => {
    try {
      const variant = await resolveDefaultVariant();

      if (product.has_variants && !variant) {
        toast.error("Aucune variante disponible pour ce produit");
        return;
      }

      addToCart(product, variant);
    } catch (e: any) {
      toast.error(e?.message || "Impossible d'ajouter ce produit pour le moment");
    }
  };

  const handleAdd = async (e: React.MouseEvent) => {
    e.stopPropagation();
    // Comportement demandé : le bouton "+" sur les cartes produit redirige
    // directement vers la page produit (pas d'ajout silencieux au panier).
    onTap?.();
  };

  const handleCardTap = () => {
    onTap?.();
  };

  return (
    <>
      {/* ═══ MOBILE CARD (< md) ═══ */}
      <div
        onClick={handleCardTap}
        className="md:hidden bg-white rounded-lg overflow-hidden cursor-pointer flex flex-col relative group border border-gray-100 active:scale-[0.97] transition-transform duration-150 shadow-card"
      >
        <div className="relative aspect-square bg-secondary overflow-hidden rounded-t-lg">
          <SmartProductImage
            src={optimizeStorageImage(product.image, { width: 400 })}
            alt={product.name}
            size={400}
          />
          {(isFlash || isPromo) && (
            <span className="absolute top-2 left-2 text-[11px] font-bold px-2.5 py-1 rounded-full z-10 bg-accent-gold text-accent-gold-foreground">
              -{discountPercent}%
            </span>
          )}
          <div className="absolute right-2 bottom-[52px] z-10">
            <HeartFavBtn productId={product.id} />
          </div>
          <button
            onClick={handleAdd}
            className="absolute bottom-2 right-2 z-10 w-9 h-9 rounded-lg bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-md transition-all duration-200 active:scale-90 hover:bg-accent-gold text-foreground"
          >
            <Plus size={20} strokeWidth={2.5} />
          </button>
        </div>
        <div className="px-2 pt-2 pb-2.5 flex flex-col">
          <div className="leading-none">
            <span className="text-[1.4rem] text-foreground tabular-nums leading-none">
              {formatPriceAmazon(displayPrice)}
            </span>
          </div>
          {hasSale && (
            <p className="text-[11px] text-muted-foreground mt-0.5">
              <span className="line-through tabular-nums">
                {new Intl.NumberFormat("fr-FR").format(product.price)} F
              </span>
            </p>
          )}
          {isFreeDelivery && <FreeDeliveryBadge />}
          <p className="text-[13px] text-foreground font-normal leading-[1.3] line-clamp-2 mt-1">
            {product.name}
          </p>
          {reviewCount > 0 && (
            <div className="mt-1">
              <StarRating rating={avgRating} count={reviewCount} />
            </div>
          )}
          {favCount > 0 && (
            <div className="mt-0.5">
              <FavoritesCount count={favCount} />
            </div>
          )}
          {deliveryEstimate && (
            <p className="text-[11px] font-semibold text-success mt-1 leading-snug">
              {deliveryEstimate}
            </p>
          )}
        </div>
      </div>

      {/* ═══ DESKTOP/TABLET CARD (md+) ═══ */}
      <div
        onClick={onTap}
        className="hidden md:flex md:flex-col bg-white rounded-lg cursor-pointer relative overflow-hidden group border border-gray-100 transition-all duration-300 hover:shadow-[0_8px_30px_-6px_hsl(var(--primary)/0.28)] hover:-translate-y-1 hover:border-primary/20"
      >
        <div className="relative aspect-square bg-secondary overflow-hidden rounded-t-lg">
          <SmartProductImage
            src={optimizeStorageImage(product.image, { width: 500 })}
            alt={product.name}
            size={500}
            hover
          />
          {(isFlash || isPromo) && (
            <span className="absolute top-2 left-2 text-[11px] font-bold px-2.5 py-1 rounded-full bg-accent-gold text-accent-gold-foreground">
              {isFlash ? "FLASH" : `-${discountPercent}%`}
            </span>
          )}
          <div className="absolute right-2 bottom-[52px] z-10">
            <HeartFavBtn productId={product.id} />
          </div>
          <button
            onClick={handleAdd}
            className="absolute bottom-2 right-2 w-9 h-9 rounded-lg bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-md transition-all duration-200 hover:scale-110 hover:bg-accent-gold text-foreground"
          >
            <Plus size={20} strokeWidth={2.5} />
          </button>
        </div>
        <div className="p-2.5 flex flex-col">
          <div className="leading-none">
            <span className="text-[1.3rem] text-foreground tabular-nums leading-none">
              {formatPriceAmazon(displayPrice)}
            </span>
          </div>
          {hasSale && (
            <p className="text-[11px] text-muted-foreground mt-0.5">
              <span className="line-through tabular-nums">
                {new Intl.NumberFormat("fr-FR").format(product.price)} F
              </span>
            </p>
          )}
          {isFreeDelivery && <FreeDeliveryBadge />}
          <p className="text-[13px] text-foreground font-normal leading-[1.3] line-clamp-2 mt-1">
            {product.name}
          </p>
          {reviewCount > 0 && (
            <div className="mt-1">
              <StarRating rating={avgRating} count={reviewCount} />
            </div>
          )}
          {favCount > 0 && (
            <div className="mt-0.5">
              <FavoritesCount count={favCount} />
            </div>
          )}
          {deliveryEstimate && (
            <p className="text-[11px] font-semibold text-success mt-1 leading-snug">
              {deliveryEstimate}
            </p>
          )}
        </div>
      </div>
    </>
  );
};

export default ProductCard;
