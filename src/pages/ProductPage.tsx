import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { trackViewContent } from "@/lib/meta-pixel";
import SEO from "@/components/SEO";
import { useParams, useNavigate } from "react-router-dom";
import { useFavoriteIds } from "@/hooks/useFavoriteIds";
import { ArrowLeft, ShoppingCart, ShoppingBag, ChevronLeft, ChevronRight, Star, Send, Heart, Search, RotateCw, MoreHorizontal, MapPin, Minus, Plus, Eye, FileText, MessageSquare, Truck, RotateCcw, ShieldCheck, Share2, X, Compass, Map, Store, Clock, Phone, Copy, Check, CreditCard } from "lucide-react";
import { motion } from "framer-motion";
import { useCart } from "@/context/CartContext";
import { useProduct, useProducts, useProductSections, formatPrice } from "@/hooks/useProducts";
import { deliveryFees } from "@/data/deliveryFees";
import { useCartDeliveryZone } from "@/hooks/useCartDeliveryZone";
import ProductCard from "@/components/ProductCard";
import BottomNav from "@/components/BottomNav";
import DesktopLayout from "@/components/DesktopLayout";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useGoBack } from "@/hooks/useGoBack";
import { useAuth } from "@/hooks/useAuth";
import { getPhotoVariants, getDistinctPhotos } from "@/lib/variant-display";
import FreeDeliveryBanner from "@/components/FreeDeliveryBanner";
import BottomInfoPanel from "@/components/BottomInfoPanel";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import PaymentProofModal from "@/components/PaymentProofModal";
import DeliveryOptionsSheet from "@/components/DeliveryOptionsSheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { usePublicBundles, type BundleRow } from "@/hooks/useBundles";
import BundleProductAutoSlider from "@/components/BundleProductAutoSlider";
import BundleProductCardFull from "@/components/BundleProductCardFull";
import BundleCard from "@/components/BundleCard";
import { Link } from "react-router-dom";
import { Gift } from "lucide-react";

/**
 * Bannière d'incitation à la création de compte affichée juste au-dessus
 * de la barre d'actions du bas, sur les pages produits (mobile + tablette).
 * Reprend le design de la bande "Alibaba" : fond pêche/corail, pictogramme
 * cadeau à gauche, libellé centré, bouton orange "Se connecter" à droite.
 * Masquée si l'utilisateur est déjà connecté.
 */
const ProductPageAuthBanner = () => {
  const { user } = useAuth();
  if (user) return null;
  return (
    <div
      className="flex items-center gap-3 px-3 py-2 border-b border-[#fde3d3]"
      style={{
        background:
          "linear-gradient(90deg, #ffe7d6 0%, #ffd6c2 50%, #fdc6b0 100%)",
      }}
    >
      <Gift size={26} className="text-[#e85d1c] shrink-0" strokeWidth={2} />
      <p className="flex-1 text-[12.5px] leading-tight font-semibold text-[#222]">
        Créez un compte dès maintenant pour
        <br />
        une meilleure expérience d'achat
      </p>
      <Link
        to="/?auth=signin"
        onClick={(e) => {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent("open-account-sheet"));
        }}
        className="shrink-0 inline-flex items-center justify-center rounded-full bg-[#ef6c2b] text-white text-[13px] font-bold px-4 py-2 shadow-sm active:scale-[0.98] transition-transform"
      >
        Se connecter
      </Link>
    </div>
  );
};
import logoOrangeMoney from "@/assets/logo-orange-money.png";
import logoMtnMomo from "@/assets/logo-mtn-momo.png";
import logoMoovMoney from "@/assets/logo-moov-money.png";
import logoWave from "@/assets/logo-wave.png";
import deliveryScooterImg from "@/assets/delivery-scooter.jpg";
import deliveryVanImg from "@/assets/delivery-van.png";



interface Variant {
  id: string;
  size: string | null;
  age?: string | null;
  color: string | null;
  color_hex: string | null;
  gender: string | null;
  stock_quantity: number;
  price_override: number | null;
  sale_price_override: number | null;
  is_available: boolean;
  image_url: string | null;
}

/* ── Product Reviews Section ── */
const DeliveryInfoRotator = () => {
  const items = [
    {
      badge: "LIVRAISON 24H",
      title: "Paiement à la livraison en 24 h",
      subtitle: "À Abidjan, Bassam et Bingerville",
      img: deliveryScooterImg,
    },
    {
      badge: "EXPÉDITION",
      title: "Expédition : paiement en avance",
      subtitle: "Avant le dépôt du colis à la gare",
      img: deliveryVanImg,
    },
  ];
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIdx((i) => (i + 1) % items.length), 3500);
    return () => clearInterval(id);
  }, []);
  const active = items[idx];
  return (
    <div className="w-full mt-1">
      <div className="flex items-center gap-3 rounded-2xl px-3 py-2.5 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] border border-black/5">
        <div key={idx} className="flex items-center gap-3 flex-1 min-w-0 animate-fade-in">
          <div className="flex-shrink-0">
            <span className="inline-block bg-[#FF3B30] text-white font-extrabold text-[13px] leading-none px-2.5 py-1.5 rounded-md tracking-wide whitespace-nowrap">
              {active.badge}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[15px] font-bold text-black leading-tight">
              {active.title}
            </p>
            <p className="text-[13px] font-medium text-neutral-600 mt-0.5 leading-tight">
              {active.subtitle}
            </p>
          </div>
          <img
            src={active.img}
            alt=""
            className="flex-shrink-0 w-12 h-12 object-contain"
          />
        </div>
      </div>
    </div>
  );
};

const ProductReviews = ({ productId }: { productId: string }) => {
  const { data: reviews, isLoading } = useQuery({
    queryKey: ["product-reviews", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("*")
        .eq("product_id", productId)
        .eq("is_approved", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!productId,
  });

  const [lightbox, setLightbox] = useState<string | null>(null);

  const avgRating = reviews && reviews.length > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
    : 0;

  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews?.filter((r) => r.rating === star).length || 0,
  }));

  if (isLoading) return null;

  return (
    <section className="px-4 lg:px-0 mt-6">
      <h3 className="text-base font-bold text-foreground mb-4">Avis clients</h3>

      {!reviews || reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">Aucun avis pour le moment.</p>
      ) : (
        <div className="space-y-5">
          {/* Summary */}
          <div className="flex items-start gap-6 bg-card rounded-xl p-4 border border-border">
            <div className="text-center">
              <p className="text-3xl font-extrabold text-foreground">{avgRating.toFixed(1)}</p>
              <div className="flex items-center gap-0.5 mt-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={14} className={i < Math.round(avgRating) ? "text-orange-400 fill-orange-400" : "text-gray-300"} />
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-1">{reviews.length} avis</p>
            </div>
            <div className="flex-1 space-y-1">
              {ratingCounts.map(({ star, count }) => (
                <div key={star} className="flex items-center gap-2 text-xs">
                  <span className="w-3 text-muted-foreground">{star}</span>
                  <Star size={10} className="text-orange-400 fill-orange-400" />
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-orange-400 rounded-full transition-all"
                      style={{ width: `${reviews.length > 0 ? (count / reviews.length) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="w-5 text-right text-muted-foreground">{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Individual reviews */}
          <div className="space-y-3">
            {reviews.map((review) => (
              <div key={review.id} className="bg-card rounded-xl p-4 border border-border">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                      {review.reviewer_name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm font-medium text-foreground">{review.reviewer_name}</span>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {new Date(review.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 mb-2">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={12} className={i < review.rating ? "text-orange-400 fill-orange-400" : "text-gray-300"} />
                  ))}
                </div>
                {review.comment && (
                  <p className="text-sm text-muted-foreground leading-relaxed">{review.comment}</p>
                )}
                {Array.isArray((review as any).images) && (review as any).images.length > 0 && (
                  <div className="mt-2 flex gap-2 flex-wrap">
                    {(review as any).images.map((url: string, i: number) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setLightbox(url)}
                        className="w-16 h-16 rounded-lg overflow-hidden border border-border hover:opacity-90 transition-opacity"
                      >
                        <img src={url} alt={`Avis ${i + 1}`} className="w-full h-full object-cover" loading="lazy" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {lightbox && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <button className="absolute top-4 right-4 text-white text-3xl font-light" onClick={() => setLightbox(null)}>✕</button>
          <img src={lightbox} alt="Aperçu" className="max-w-full max-h-full object-contain" />
        </div>
      )}
    </section>
  );
};

/* ── Review Form ── */
const ReviewForm = ({ productId }: { productId: string }) => {
  // Mode invité-only : aucune dépendance à l'auth côté client public.
  const user: { id: string } | null = null;
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [name, setName] = useState("");

  const submitMut = useMutation({
    mutationFn: async () => {
      if (rating === 0) throw new Error("Veuillez sélectionner une note");
      const reviewerName = user ? (name.trim() || "Utilisateur") : name.trim();
      if (!reviewerName) throw new Error("Veuillez entrer votre nom");

      const { error } = await supabase.from("reviews").insert({
        product_id: productId,
        user_id: user?.id || null,
        reviewer_name: reviewerName,
        rating,
        comment: comment.trim() || null,
        is_approved: false,
        images: [],
      } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Merci ! Votre avis sera publié après modération.");
      setRating(0);
      setComment("");
      setName("");
      queryClient.invalidateQueries({ queryKey: ["product-reviews", productId] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Une erreur est survenue");
    },
  });

  return (
    <section className="px-4 lg:px-0 mt-4">
      <h4 className="text-[18px] font-bold text-foreground mb-3">Laisser un avis</h4>
      <div className="bg-card rounded-xl p-4 border border-border space-y-4">
        {!user && (
          <input
            type="text"
            placeholder="Votre nom"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={50}
            className="w-full bg-muted/50 rounded-lg px-4 py-3 text-[16px] focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        )}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[16px] font-semibold text-foreground mr-2">Note :</span>
          {[1, 2, 3, 4, 5].map((s) => (
            <button
              key={s}
              onMouseEnter={() => setHoverRating(s)}
              onMouseLeave={() => setHoverRating(0)}
              onClick={() => setRating(s)}
              className="p-1"
            >
              <Star
                size={30}
                className={`transition-colors ${
                  s <= (hoverRating || rating) ? "text-orange-400 fill-orange-400" : "text-gray-300"
                }`}
              />
            </button>
          ))}
        </div>
        <textarea
          placeholder="Votre commentaire (optionnel)"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={500}
          rows={4}
          className="w-full bg-muted/50 rounded-lg px-4 py-3 text-[16px] leading-relaxed focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
        />

        <button
          onClick={() => submitMut.mutate()}
          disabled={submitMut.isPending || rating === 0}
          className="flex items-center justify-center gap-2 w-full px-5 py-3.5 rounded-lg text-[17px] font-bold text-white disabled:opacity-50 transition-colors"
          style={{ backgroundColor: "#4a7fa5" }}
        >
          <Send size={20} />
          {submitMut.isPending ? "Envoi..." : "Envoyer"}
        </button>
      </div>
    </section>
  );
};

/* ── Pinch-to-Zoom Fullscreen Modal ── */
const PinchZoomModal = ({ src, onClose }: { src: string; onClose: () => void }) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const lastDistance = useRef(0);
  const lastCenter = useRef({ x: 0, y: 0 });
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const translateStart = useRef({ x: 0, y: 0 });

  const getDistance = (t1: React.Touch, t2: React.Touch) =>
    Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      lastDistance.current = getDistance(e.touches[0], e.touches[1]);
      lastCenter.current = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2,
      };
    } else if (e.touches.length === 1 && scale > 1) {
      isDragging.current = true;
      dragStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      translateStart.current = { ...translate };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const dist = getDistance(e.touches[0], e.touches[1]);
      const newScale = Math.min(Math.max(scale * (dist / lastDistance.current), 1), 5);
      lastDistance.current = dist;
      setScale(newScale);
      if (newScale <= 1) setTranslate({ x: 0, y: 0 });
    } else if (e.touches.length === 1 && isDragging.current && scale > 1) {
      const dx = e.touches[0].clientX - dragStart.current.x;
      const dy = e.touches[0].clientY - dragStart.current.y;
      setTranslate({ x: translateStart.current.x + dx, y: translateStart.current.y + dy });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    isDragging.current = false;
    if (e.touches.length === 0 && scale <= 1.05) {
      setScale(1);
      setTranslate({ x: 0, y: 0 });
    }
  };

  const handleDoubleTap = (() => {
    let lastTap = 0;
    return () => {
      const now = Date.now();
      if (now - lastTap < 300) {
        if (scale > 1) {
          setScale(1);
          setTranslate({ x: 0, y: 0 });
        } else {
          setScale(2.5);
        }
      }
      lastTap = now;
    };
  })();

  return (
    <div
      className="fixed inset-0 z-[100] bg-black flex items-center justify-center touch-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onClick={() => { if (scale <= 1) onClose(); }}
    >
      <button className="absolute top-4 right-4 text-white/80 text-3xl font-light z-10" onClick={onClose}>✕</button>
      <img
        ref={imgRef}
        src={src}
        alt="Zoom"
        className="max-w-[100vw] max-h-[100vh] object-contain select-none"
        style={{
          transform: `scale(${scale}) translate(${translate.x / scale}px, ${translate.y / scale}px)`,
          transition: scale <= 1 ? "transform 0.2s ease" : "none",
        }}
        draggable={false}
        onClick={(e) => { e.stopPropagation(); handleDoubleTap(); }}
      />
    </div>
  );
};

/* ── Image Carousel with swipe support ── */
const ImageCarousel = ({
  productImages,
  variants,
  selectedVariant,
  hasSale,
  discountPercent,
  favoritesCount,
}: {
  productImages: string[];
  variants: Variant[];
  selectedVariant: Variant | null | undefined;
  hasSale: boolean;
  discountPercent: number;
  favoritesCount?: number;
}) => {
  const allImages = useMemo(() => {
    const imgs: string[] = [];
    if (selectedVariant?.image_url) {
      imgs.push(selectedVariant.image_url);
    }
    for (const img of productImages) {
      if (!imgs.includes(img)) imgs.push(img);
    }
    for (const v of variants) {
      if (v.image_url && !imgs.includes(v.image_url)) imgs.push(v.image_url);
    }
    return imgs.length > 0 ? imgs : [""];
  }, [productImages, variants, selectedVariant]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [isHovering, setIsHovering] = useState(false);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);
  const imgContainerRef = useRef<HTMLDivElement>(null);

  const prevVariantId = useRef(selectedVariant?.id);
  if (selectedVariant?.id !== prevVariantId.current) {
    prevVariantId.current = selectedVariant?.id;
    if (currentIndex !== 0) setCurrentIndex(0);
  }

  const goTo = useCallback((i: number) => {
    setCurrentIndex((i + allImages.length) % allImages.length);
  }, [allImages.length]);

  const handleTouchStart = (e: React.TouchEvent) => { touchStartX.current = e.touches[0].clientX; };
  const handleTouchMove = (e: React.TouchEvent) => { touchEndX.current = e.touches[0].clientX; };
  const handleTouchEnd = () => {
    const diff = touchStartX.current - touchEndX.current;
    if (Math.abs(diff) > 50) {
      goTo(diff > 0 ? currentIndex + 1 : currentIndex - 1);
    } else if (Math.abs(diff) < 5) {
      setZoomOpen(true);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!imgContainerRef.current) return;
    const rect = imgContainerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y });
  };

  const safeIndex = currentIndex < allImages.length ? currentIndex : 0;

  return (
    <div className="space-y-3">
      {zoomOpen && <PinchZoomModal src={allImages[safeIndex]} onClose={() => setZoomOpen(false)} />}

      {/* Main image */}
      <div
        ref={imgContainerRef}
        className="aspect-square bg-card lg:rounded-2xl overflow-hidden relative select-none cursor-zoom-in"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
        onMouseMove={handleMouseMove}
        onClick={() => { if (window.innerWidth >= 1024) setZoomOpen(true); }}
      >
        <img
          src={allImages[safeIndex]}
          alt="Product"
          className="w-full h-full object-cover transition-transform duration-200"
          style={isHovering ? { transform: "scale(2)", transformOrigin: `${zoomPos.x}% ${zoomPos.y}%` } : undefined}
          draggable={false}
        />
        {hasSale && (
          <span className="absolute top-3 left-3 bg-destructive text-destructive-foreground text-[13px] font-bold px-3 py-1 rounded-full">
            -{discountPercent}%
          </span>
        )}

        {/* AliExpress style: Produit (X/Y) + Couleur badges (bottom-left) */}
        {allImages.length > 1 && (
          <div className="absolute bottom-3 left-3 flex items-center gap-2">
            <span className="bg-black/65 text-white text-[12px] font-semibold px-3 py-1.5 rounded-full backdrop-blur-sm">
              Produit ({safeIndex + 1}/{allImages.length})
            </span>
            {selectedVariant?.color && (
              <span className="bg-white/90 text-foreground text-[12px] font-semibold px-3 py-1.5 rounded-full backdrop-blur-sm">
                {selectedVariant.color}
              </span>
            )}
          </div>
        )}

        {/* Favorites count (AliExpress style) */}
        {(favoritesCount ?? 0) > 0 && (
          <span className="absolute bottom-3 right-3 bg-black/60 text-white text-xs font-medium px-2.5 py-1 rounded-full backdrop-blur-sm flex items-center gap-1">
            <Heart size={12} className="text-red-400 fill-red-400" />
            {favoritesCount! >= 1000 ? `${(favoritesCount! / 1000).toFixed(1)}K` : favoritesCount}
          </span>
        )}

        {/* Arrows (desktop) */}
        {allImages.length > 1 && (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); goTo(safeIndex - 1); }}
              className="hidden lg:flex absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 backdrop-blur items-center justify-center shadow hover:bg-white transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); goTo(safeIndex + 1); }}
              className="hidden lg:flex absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 backdrop-blur items-center justify-center shadow hover:bg-white transition-colors"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>



    </div>
  );
};

/* ── Expandable Card (like reference design) ── */
const ExpandableCard = ({ title, content }: { title: string; content: string }) => {
  const [open, setOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    if (contentRef.current) {
      setHeight(contentRef.current.scrollHeight);
    }
  }, [open, content]);

  return (
    <div className="bg-white rounded-2xl border border-border px-4 py-4">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between"
      >
        <span className="text-[15px] font-semibold text-foreground">{title}</span>
        <ChevronRight
          size={18}
          className={`text-muted-foreground transition-transform duration-300 ${open ? "rotate-90" : ""}`}
        />
      </button>
      <div
        style={{ maxHeight: open ? `${height}px` : "0px" }}
        className="overflow-hidden transition-all duration-300 ease-in-out"
      >
        <div ref={contentRef}>
          <p className="text-[14px] text-muted-foreground leading-relaxed mt-3 whitespace-pre-line">
            {content}
          </p>
        </div>
      </div>
    </div>
  );
};

const ProductPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { favoritesCount } = useFavoriteIds();
  const goBack = useGoBack();
  const { addToCart, items: cartItems, updateQuantity: updateCartQuantity, totalItems, totalPrice } = useCart();
  const { zone: deliveryZone, matchedFee: deliveryMatchedFee } = useCartDeliveryZone();
  const {
    data: product,
    isLoading,
    isFetching,
    error: productError,
    refetch: refetchProduct,
    failureCount,
  } = useProduct(id || "");
  const { data: allProducts } = useProducts();
  const { data: productSections } = useProductSections();

  // ── "D'autres clients ont aussi acheté" — top delivered products
  const { data: alsoBought, isLoading: alsoBoughtLoading } = useQuery({
    queryKey: ["also-bought", id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_top_delivered_products", {
        p_exclude_id: id,
        p_limit: 12,
      });
      if (error) throw error;
      return data || [];
    },
    enabled: !!id,
    staleTime: 60_000,
  });

  // ── "Composez votre trousseau" — products tagged "trousseau"
  const { data: trousseauProducts, isLoading: trousseauLoading, isError: trousseauError } = useQuery({
    queryKey: ["trousseau-products", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, price, original_price, sale_price, discount_percent, stock, images, category_id, subcategory_id, parcel_size, has_variants, description")
        .eq("is_active", true)
        .contains("tags", ["trousseau"])
        .neq("id", id!)
        .limit(12);
      if (error) throw error;
      return data || [];
    },
    enabled: !!id,
    staleTime: 60_000,
  });

  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedAge, setSelectedAge] = useState<string | null>(null);
  const [selectedGender, setSelectedGender] = useState<string | null>(null);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [photosExpanded, setPhotosExpanded] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [quantity, setQuantity] = useState(1);
  // Selected trousseau item ids (for "Composez votre trousseau" multi-add)
  const [trousseauSelected, setTrousseauSelected] = useState<Record<string, boolean>>({});
  const [isAddingTrousseau, setIsAddingTrousseau] = useState(false);
  const [trousseauStock, setTrousseauStock] = useState<Record<string, number | null>>({});
  const trousseauAbortRef = useRef<{ cancelled: boolean; timer?: ReturnType<typeof setTimeout> } | null>(null);
  // Bundle (offre groupée) selected for the trousseau preview sheet
  const [selectedBundle, setSelectedBundle] = useState<BundleRow | null>(null);
  const { data: publicBundles, isLoading: bundlesLoading } = usePublicBundles();
  // Per-variant quantities for the photo-grouped sub-variant grid (size/age cards under each photo).
  // Key = variant id, value = chosen quantity (0 = not selected).
  const [variantQuantities, setVariantQuantities] = useState<Record<string, number>>({});
  const [activeTab, setActiveTab] = useState<"apercu" | "commentaires" | "description" | "recommandations">("apercu");
  const [tabsScrolled, setTabsScrolled] = useState(false);
  const [openPanel, setOpenPanel] = useState<
    null | "description" | "commentaires" | "retours" | "securite"
  >(null);
  const [phoneCopied, setPhoneCopied] = useState(false);
  const [paymentProofOpen, setPaymentProofOpen] = useState(false);
  const [deliverySheetOpen, setDeliverySheetOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setTabsScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Scroll au sommet (zone images) à chaque changement de produit
  useEffect(() => {
    if (!id) return;
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [id]);

  // Refs for tab anchors
  const apercuRef = useRef<HTMLDivElement>(null);
  const commentairesRef = useRef<HTMLDivElement>(null);
  const descriptionRef = useRef<HTMLDivElement>(null);
  const recommandationsRef = useRef<HTMLDivElement>(null);

  // Refs for variant selector sections
  const photoSelectorRef = useRef<HTMLDivElement>(null);
  const colorSelectorRef = useRef<HTMLDivElement>(null);
  const sizeSelectorRef = useRef<HTMLDivElement>(null);
  const genderSelectorRef = useRef<HTMLDivElement>(null);

  // Cancel-in-flight smooth scroll: rapid clicks abort the previous animation
  // by switching to "auto" briefly before initiating the new smooth scroll.
  const scrollRafRef = useRef<number | null>(null);
  const scrollToSelector = (ref: React.RefObject<HTMLDivElement>) => {
    if (!ref.current) return;
    const offset = 80;
    const top = ref.current.getBoundingClientRect().top + window.scrollY - offset;

    if (scrollRafRef.current !== null) {
      cancelAnimationFrame(scrollRafRef.current);
      scrollRafRef.current = null;
    }
    // Snap to current position instantly to cancel any ongoing smooth scroll,
    // then start a fresh smooth scroll on the next frame.
    window.scrollTo({ top: window.scrollY, behavior: "auto" });
    scrollRafRef.current = requestAnimationFrame(() => {
      window.scrollTo({ top, behavior: "smooth" });
      scrollRafRef.current = null;
    });
  };

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) cancelAnimationFrame(scrollRafRef.current);
    };
  }, []);

  // Roving tabindex / arrow-key navigation for ARIA radiogroups built from <button role="radio">.
  // Moves focus (and selection, like a native radiogroup) to the next/previous enabled radio.
  const handleRadioKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const key = e.key;
    if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"].includes(key)) return;
    const group = e.currentTarget.closest('[role="radiogroup"]');
    if (!group) return;
    const radios = Array.from(
      group.querySelectorAll<HTMLButtonElement>('button[role="radio"]:not([disabled])')
    );
    if (radios.length === 0) return;
    const currentIndex = radios.indexOf(e.currentTarget);
    let nextIndex = currentIndex;
    if (key === "ArrowRight" || key === "ArrowDown") nextIndex = (currentIndex + 1) % radios.length;
    else if (key === "ArrowLeft" || key === "ArrowUp") nextIndex = (currentIndex - 1 + radios.length) % radios.length;
    else if (key === "Home") nextIndex = 0;
    else if (key === "End") nextIndex = radios.length - 1;
    if (nextIndex !== currentIndex) {
      e.preventDefault();
      const next = radios[nextIndex];
      next.focus();
      next.click(); // mirror native radiogroup behavior: arrow keys also change selection
    }
  };

  const scrollToTab = (tab: typeof activeTab) => {
    setActiveTab(tab);
    // Description and Avis open as a vertical side panel (drawer) instead of scrolling.
    if (tab === "description" || tab === "commentaires") {
      setOpenPanel(tab);
      return;
    }
    const map = {
      apercu: apercuRef,
      commentaires: commentairesRef,
      description: descriptionRef,
      recommandations: recommandationsRef,
    };
    const ref = map[tab];
    if (ref?.current) {
      const offset = 110; // tabs sticky height
      const top = ref.current.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: "smooth" });
    }
  };

  // Track ViewContent when product loads
  useEffect(() => {
    if (product) {
      trackViewContent({
        id: product.id,
        name: product.name,
        price: product.sale_price || product.price,
        category: product.category_id || "",
      });
    }
  }, [product]);

  const { data: variants } = useQuery({
    queryKey: ["product-variants", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_variants")
        .select("*")
        .eq("product_id", id!);
      if (error) throw error;
      return data as Variant[];
    },
    enabled: !!id,
  });

  const { data: reviewStats } = useQuery({
    queryKey: ["product-review-stats", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("rating")
        .eq("product_id", id!)
        .eq("is_approved", true);
      if (error) throw error;
      const count = data?.length || 0;
      const avg = count > 0 ? data!.reduce((s, r) => s + r.rating, 0) / count : 0;
      return { count, avg: Math.round(avg * 10) / 10 };
    },
    enabled: !!id,
  });

  // Robust fallback: skeleton during initial load + retries, then a clear
  // diagnostic message with retry/back actions if the product really cannot
  // be loaded. Avoids the bare "Produit introuvable" screen with no context.
  if (isLoading || (isFetching && !product)) {
    return (
      <div className="min-h-screen bg-background animate-pulse">
        <div className="h-14 bg-[#4a7fa5]" />
        <div className="max-w-[1200px] mx-auto px-4 py-4 lg:grid lg:grid-cols-2 lg:gap-8">
          <div className="aspect-square bg-muted rounded-2xl" />
          <div className="mt-4 lg:mt-0 space-y-3">
            <div className="h-7 w-2/3 bg-muted rounded" />
            <div className="h-5 w-1/3 bg-muted rounded" />
            <div className="h-24 bg-muted rounded-xl" />
            <div className="h-12 w-full bg-muted rounded-xl" />
            <div className="h-12 w-full bg-muted rounded-xl" />
          </div>
        </div>
        {failureCount > 0 && (
          <p className="text-center text-xs text-muted-foreground mt-4">
            Tentative {failureCount + 1}…
          </p>
        )}
      </div>
    );
  }

  if (!product) {
    const isError = !!productError;
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background px-6 text-center">
        <div className="w-16 h-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center text-2xl mb-4">
          {isError ? "⚠" : "?"}
        </div>
        <h1 className="text-lg font-bold text-foreground mb-1">
          {isError ? "Impossible de charger ce produit" : "Produit introuvable"}
        </h1>
        <p className="text-sm text-muted-foreground max-w-md mb-2">
          {isError
            ? "Une erreur réseau ou serveur est survenue. Vérifiez votre connexion puis réessayez."
            : "Ce produit n'existe plus ou a été retiré du catalogue."}
        </p>
        <p className="text-xs text-muted-foreground/80 font-mono mb-5 break-all">
          ID: {id || "—"}
          {productError ? ` • ${(productError as Error).message}` : ""}
        </p>
        <div className="flex flex-wrap gap-2 justify-center">
          <button
            onClick={() => refetchProduct()}
            className="px-4 py-2.5 rounded-xl bg-[#4a7fa5] text-white font-semibold text-sm"
          >
            Réessayer
          </button>
          <button
            onClick={() => navigate("/")}
            className="px-4 py-2.5 rounded-xl bg-secondary text-foreground font-semibold text-sm"
          >
            Accueil
          </button>
          <button
            onClick={() => navigate("/rechercher")}
            className="px-4 py-2.5 rounded-xl bg-secondary text-foreground font-semibold text-sm"
          >
            Rechercher
          </button>
          <button
            onClick={() => navigate(`/diagnostic/${id || ""}`)}
            className="px-4 py-2.5 rounded-xl border border-border text-foreground font-semibold text-sm"
          >
            Diagnostic
          </button>
        </div>
      </div>
    );
  }

  const hasVariants = (product as any).has_variants && variants && variants.length > 0;
  const hasSale = !!(product as any).sale_price && (product as any).sale_price < product.price;

  // Generic stock fallback — used everywhere we display a stock number as text.
  // Avoids "0", "undefined" or empty UI when product data isn't fully loaded yet.
  const STOCK_FALLBACK = 5;
  const getStockDisplay = (s: number | null | undefined): number =>
    typeof s === "number" && s > 0 ? s : STOCK_FALLBACK;
  const displayStock = getStockDisplay(product.stock);

  // Extract unique values for each axis
  const sizes = hasVariants ? [...new Set(variants!.map((v) => v.size).filter(Boolean) as string[])] : [];
  const ages = hasVariants ? [...new Set(variants!.map((v) => v.age || (!["Fille", "Garçon", "Mixte"].includes(v.gender || "") ? v.gender : null)).filter(Boolean) as string[])] : [];
  const colors = hasVariants
    ? variants!
        .filter((v) => v.color)
        .reduce((acc, v) => {
          if (!acc.find((c) => c.name === v.color)) acc.push({ name: v.color!, hex: v.color_hex || "#ccc" });
          return acc;
        }, [] as { name: string; hex: string }[])
    : [];
  const genders = hasVariants ? [...new Set(variants!.map((v) => v.gender).filter((g): g is string => !!g && ["Fille", "Garçon", "Mixte"].includes(g)))] : [];

  // Photo / variant cards — include any variant that has an image, regardless
  // of whether it also carries a color/size/gender. Voir `src/lib/variant-display.ts`
  // (et son test) qui verrouille la règle pour éviter une régression future.
  const photoVariants = hasVariants ? getPhotoVariants(variants!) : [];
  const photos = hasVariants ? (getDistinctPhotos(variants!) as Variant[]) : [];
  const showPhotoSelector = photos.length > 0;

  // For each "photo" (image_url), find the matching sub-variants that share that image
  // and expose their sub-axis (size or gender, whichever the admin configured for this product).
  // Returns the list of sub-variants for a given image_url, plus the axis label ("Taille" / "Âge").
  const getSubVariantsForPhoto = (imageUrl: string | null) => {
    if (!hasVariants || !imageUrl) return { subs: [] as Variant[], axisLabel: "" as "" | "Options" };
    const matching = variants!.filter(
      (v) => v.image_url === imageUrl && (v.size || v.age || v.gender || v.color)
    );
    if (matching.length === 0) return { subs: [], axisLabel: "" as const };
    // Keep every real combination so taille + âge + sexe + couleur never collapse visually.
    const seen = new Set<string>();
    const subs = matching.filter((v) => {
      const key = [v.size, v.age, v.gender, v.color, v.id].filter(Boolean).join("|");
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return { subs, axisLabel: "Options" as const };
  };

  const setVariantQty = (variantId: string, qty: number) => {
    setVariantQuantities((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[variantId];
      else next[variantId] = qty;
      return next;
    });
  };

  // Live cart quantity for a given variant of the current product
  const getCartQtyForVariant = (variantId: string): number =>
    cartItems
      .filter((i) => i.product.id === product?.id && i.variant?.variant_id === variantId)
      .reduce((s, i) => s + i.quantity, 0);

  // Decrement: remove pending pick first, then reduce cart line
  const decrementVariant = (variantId: string) => {
    const pending = variantQuantities[variantId] || 0;
    if (pending > 0) {
      setVariantQty(variantId, pending - 1);
      return;
    }
    const inCart = getCartQtyForVariant(variantId);
    if (inCart > 0 && product) {
      updateCartQuantity(product.id, inCart - 1, variantId);
    }
  };

  // Add every sub-variant that has a quantity > 0 to the cart
  const handleAddBulkSelection = () => {
    // Only consider variants that belong to the photo currently selected by the user.
    const activePhoto = photos.find((p) => p.id === selectedPhotoId);
    const activeImageUrl = activePhoto?.image_url || null;
    const entries = Object.entries(variantQuantities).filter(([variantId, q]) => {
      if (q <= 0) return false;
      const v = variants?.find((vv) => vv.id === variantId);
      return !!v && (!activeImageUrl || v.image_url === activeImageUrl);
    });
    if (entries.length === 0) {
      toast.error("Veuillez sélectionner au moins une variante");
      return;
    }
    // Stock validation: block if any selected variant exceeds its available stock
    // (taking into account quantities already in the cart).
    const blockers: string[] = [];
    for (const [variantId, qty] of entries) {
      const v = variants!.find((vv) => vv.id === variantId);
      if (!v) { blockers.push("Variante introuvable"); continue; }
      const label = [v.size, v.age, v.color, v.gender].filter(Boolean).join(" / ") || "variante";
      if (!v.is_available || (v.stock_quantity || 0) <= 0) {
        blockers.push(`${label} : indisponible`);
        continue;
      }
      const alreadyInCart = getCartQtyForVariant(v.id);
      if (qty + alreadyInCart > v.stock_quantity) {
        const remaining = Math.max(v.stock_quantity - alreadyInCart, 0);
        blockers.push(`${label} : stock insuffisant (reste ${remaining})`);
      }
    }
    if (blockers.length > 0) {
      toast.error(`Impossible d'ajouter au panier — ${blockers.join(" • ")}`);
      return;
    }
    const productForCart = {
      id: product!.id,
      name: product!.name,
      price: product!.price,
      image: product!.images?.[0] || "",
      stock: product!.stock,
      description: product!.description || "",
      categoryId: product!.category_id || "",
      subcategoryId: product!.subcategory_id || "",
      parcel_size: product!.parcel_size,
      original_price: (product as any).original_price,
      sale_price: (product as any).sale_price,
      discount_percent: (product as any).discount_percent,
      has_variants: (product as any).has_variants,
    } as any;
    let totalAdded = 0;
    const failures: string[] = [];
    for (const [variantId, qty] of entries) {
      const v = variants!.find((vv) => vv.id === variantId);
      if (!v || !v.is_available || v.stock_quantity <= 0) continue;
      const variantForCart = {
        variant_id: v.id,
        size: v.size,
        age: v.age,
        color: v.color,
        color_hex: v.color_hex,
        gender: v.gender,
        price_override: v.price_override,
        sale_price_override: v.sale_price_override,
        image_url: v.image_url,
      };
      try {
        for (let i = 0; i < qty; i++) {
          addToCart({ ...productForCart, image: v.image_url || productForCart.image }, variantForCart);
        }
        totalAdded += qty;
      } catch (err: any) {
        const label = [v.size, v.age, v.color, v.gender].filter(Boolean).join(" / ") || "variante";
        failures.push(`${label} : ${err?.message || "ajout impossible"}`);
      }
    }
    if (failures.length > 0) {
      toast.error(failures.join(" • "));
    }
    if (totalAdded > 0) {
      toast.success(`${totalAdded} article${totalAdded > 1 ? "s" : ""} ajouté${totalAdded > 1 ? "s" : ""} au panier`);
      setVariantQuantities({});
    }
  };

  // Find matching variant
  const selectedVariant = hasVariants
    ? variants!.find(
        (v) =>
          (!sizes.length || v.size === selectedSize) &&
          (!ages.length || v.age === selectedAge || (!v.age && v.gender === selectedAge)) &&
          (!colors.length || v.color === selectedColor) &&
          (!genders.length || v.gender === selectedGender) &&
          (!showPhotoSelector || !selectedPhotoId || v.id === selectedPhotoId || v.image_url === photos.find(p => p.id === selectedPhotoId)?.image_url)
      )
    : null;

  // Dynamic price based on selection
  const effectivePrice = (() => {
    if (selectedVariant?.sale_price_override) return selectedVariant.sale_price_override;
    if (selectedVariant?.price_override) return selectedVariant.price_override;
    if (hasSale) return (product as any).sale_price;
    return product.price;
  })();

  const effectiveOriginalPrice = (() => {
    if (selectedVariant?.price_override) return selectedVariant.price_override;
    return product.price;
  })();

  const showSalePrice = effectivePrice < effectiveOriginalPrice;

  // Check if a variant combo is available
  const isComboAvailable = (size?: string | null, color?: string | null, gender?: string | null, age?: string | null) => {
    if (!hasVariants) return true;
    return variants!.some(
      (v) =>
        (!size || v.size === size) &&
        (!color || v.color === color) &&
        (!gender || v.gender === gender) &&
        (!age || v.age === age || (!v.age && v.gender === age)) &&
        v.is_available
    );
  };

  // Le stock par variante est désormais une contrainte stricte : on bloque
  // l'ajout au panier dès qu'une combinaison sélectionnée est marquée
  // indisponible OU que son stock_quantity est à 0.
  const canAddToCart =
    !hasVariants ||
    (selectedVariant &&
      selectedVariant.is_available &&
      selectedVariant.stock_quantity > 0);

  // Le produit courant (avec la variante sélectionnée si applicable) est-il déjà dans le panier ?
  // Sert au comportement du bouton « Commander » : 1er clic = ajout, 2e clic = ouverture panier.
  const isCurrentInCart = (() => {
    if (!product) return false;
    if (hasVariants) {
      if (!selectedVariant) return false;
      return cartItems.some(
        (it: any) => it.product?.id === product.id && it.variant?.variant_id === selectedVariant.id,
      );
    }
    return cartItems.some((it: any) => it.product?.id === product.id && !it.variant);
  })();

  const similar = allProducts
    ?.filter((p) => p.category_id === product.category_id && p.id !== product.id)
    .slice(0, 8) || [];

  const handleAdd = () => {
    if (hasVariants && !selectedVariant) {
      toast.error("Veuillez sélectionner vos options");
      return;
    }
    if (hasVariants && selectedVariant && !selectedVariant.is_available) {
      toast.error("Cette combinaison n'est pas disponible");
      return;
    }
    if (hasVariants && selectedVariant && selectedVariant.stock_quantity <= 0) {
      toast.error("Cette combinaison est en rupture de stock");
      return;
    }
    const variantImage = selectedVariant?.image_url || null;
    const productForCart = {
      id: product.id,
      name: product.name,
      price: product.price,
      image: variantImage || product.images?.[0] || "",
      stock: product.stock,
      description: product.description || "",
      categoryId: product.category_id || "",
      subcategoryId: product.subcategory_id || "",
      parcel_size: product.parcel_size,
      original_price: (product as any).original_price,
      sale_price: (product as any).sale_price,
      discount_percent: (product as any).discount_percent,
      has_variants: (product as any).has_variants,
    } as any;

    const variantForCart = selectedVariant
      ? {
          variant_id: selectedVariant.id,
          size: selectedVariant.size,
          age: selectedVariant.age,
          color: selectedVariant.color,
          color_hex: selectedVariant.color_hex,
          gender: selectedVariant.gender,
          price_override: selectedVariant.price_override,
          sale_price_override: selectedVariant.sale_price_override,
          image_url: selectedVariant.image_url,
        }
      : undefined;

    try {
      const qty = !hasVariants ? Math.max(1, quantity) : 1;
      for (let i = 0; i < qty; i++) {
        addToCart(productForCart, variantForCart);
      }
    } catch (err: any) {
      toast.error(err?.message || "Impossible d'ajouter ce produit");
      return;
    }
    // Pas de toast, pas d'ouverture automatique du panier (UX directive).
    // L'utilisateur doit cliquer à nouveau sur « Commander » pour ouvrir le panier.
  };

  const handleBuyNow = () => {
    if (hasVariants && !selectedVariant) {
      toast.error("Veuillez sélectionner vos options");
      return;
    }
    if (hasVariants && selectedVariant && !selectedVariant.is_available) {
      toast.error("Cette combinaison n'est pas disponible");
      return;
    }
    setBuyingNow(true);
    // Ajoute au panier sans ouvrir le sheet panier (on enchaine sur la livraison).
    const variantImage = selectedVariant?.image_url || null;
    const productForCart = {
      id: product.id,
      name: product.name,
      price: product.price,
      image: variantImage || product.images?.[0] || "",
      stock: product.stock,
      description: product.description || "",
      categoryId: product.category_id || "",
      subcategoryId: product.subcategory_id || "",
      parcel_size: product.parcel_size,
      original_price: (product as any).original_price,
      sale_price: (product as any).sale_price,
      discount_percent: (product as any).discount_percent,
      has_variants: (product as any).has_variants,
    } as any;
    const variantForCart = selectedVariant
      ? {
          variant_id: selectedVariant.id,
          size: selectedVariant.size,
          age: selectedVariant.age,
          color: selectedVariant.color,
          color_hex: selectedVariant.color_hex,
          gender: selectedVariant.gender,
          price_override: selectedVariant.price_override,
          sale_price_override: selectedVariant.sale_price_override,
          image_url: selectedVariant.image_url,
        }
      : undefined;
    const qty = !hasVariants ? Math.max(1, quantity) : 1;
    for (let i = 0; i < qty; i++) {
      addToCart(productForCart, variantForCart);
    }
    setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent("open-delivery-sheet", { detail: { hideKeys: ["recuperation"] } })
      );
      setBuyingNow(false);
    }, 200);
  };


  return (
    <DesktopLayout>
      <SEO
        title={product.name}
        description={product.description || `Achetez ${product.name} à prix grossiste chez Baby Booom Wholesaler à Abidjan.`}
        path={`/produit/${product.id}`}
        image={product.images?.[0] || undefined}
        type="product"
        product={{
          price: effectivePrice,
          availability: product.stock > 0 ? "InStock" : "OutOfStock",
          brand: (product as any).brand_name || undefined,
          ratingValue: reviewStats?.avg,
          reviewCount: reviewStats?.count,
        }}
      />
        <div className="min-h-screen pb-20 lg:pb-0 bg-[#F5F0E8] lg:bg-background">

        {/* ── Sticky product header (blue) — back arrow + Baby Booom title + Favoris + WhatsApp ── */}
        <header className="lg:hidden sticky top-0 z-40 bg-[#4a7fa5] text-white shadow-sm">
          <div className="flex items-center gap-2 px-2 h-[60px]">
            <button
              type="button"
              onClick={goBack}
              aria-label="Retour à la page précédente"
              className="shrink-0 h-10 w-10 flex items-center justify-center rounded-full hover:bg-[#FFD700] hover:text-[#333] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD700]"
            >
              <ArrowLeft size={22} />
            </button>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="flex-1 text-left"
              aria-label="Aller à l'accueil Baby Booom"
            >
              <span className="font-bold text-[22px] tracking-tight" style={{ fontFamily: "'Amazon Ember', Arial, sans-serif" }}>
                <span className="text-white">Baby </span><span className="text-accent-gold">Booom</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/favoris")}
              className="shrink-0 relative h-10 w-10 flex items-center justify-center text-white"
              aria-label="Mes favoris"
            >
              <Heart size={24} strokeWidth={1.5} />
              {favoritesCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1 bg-accent-gold text-accent-gold-foreground">
                  {favoritesCount > 99 ? "99+" : favoritesCount}
                </span>
              )}
            </button>
            <a
              href={(() => {
                const url = typeof window !== "undefined" ? window.location.href : "";
                const price = product ? (product.sale_price || product.price) : 0;
                // Build a per-variant breakdown from current selections (variantQuantities + active photo).
                const lines: string[] = [];
                let totalQty = 0;
                if (hasVariants && variants && variants.length) {
                  const activePhoto = photos.find((p) => p.id === selectedPhotoId);
                  const activeImageUrl = activePhoto?.image_url || null;
                  const picks = Object.entries(variantQuantities).filter(([id, q]) => {
                    if (q <= 0) return false;
                    const v = variants.find((vv) => vv.id === id);
                    return !!v && (!activeImageUrl || v.image_url === activeImageUrl);
                  });
                  for (const [id, q] of picks) {
                    const v = variants.find((vv) => vv.id === id);
                    if (!v) continue;
                    const parts = [v.size, v.age, v.color, v.gender].filter(Boolean).join(" / ");
                    lines.push(`• ${parts || "Variante"} × ${q}`);
                    totalQty += q;
                  }
                }
                const variantBlock = lines.length
                  ? `\nVariantes sélectionnées :\n${lines.join("\n")}\nQuantité totale : ${totalQty}`
                  : "";
                const message =
                  `Bonjour, je suis intéressé(e) par ce produit :\n\n` +
                  `*${product?.name || "Produit"}*\n` +
                  `Prix unitaire : ${price.toLocaleString("fr-FR")} FCFA` +
                  variantBlock +
                  `\n\n${url}`;
                return `https://wa.me/2250777645389?text=${encodeURIComponent(message)}`;
              })()}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 p-1 text-white"
              aria-label="WhatsApp"
            >
              <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" strokeWidth="0">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
            </a>
          </div>
        </header>

        <main className="pt-2 md:pt-16 lg:pt-0 lg:max-w-[1200px] lg:mx-auto lg:px-6 lg:py-8">
          <div ref={apercuRef} />
          <div className="lg:grid lg:grid-cols-2 lg:gap-8">
            {/* Image section */}
            <div>
              <ImageCarousel
                productImages={product.images || []}
                variants={variants || []}
                selectedVariant={selectedVariant}
                hasSale={hasSale}
                discountPercent={(product as any).discount_percent || Math.round((product.price - (product as any).sale_price) / product.price * 100)}
                favoritesCount={(product as any).favorites_count || 0}
              />

              {/* Photo variant selector — moved here, just below main image */}
              {hasVariants && showPhotoSelector && (
                <div ref={photoSelectorRef} className="bg-white px-4 py-5 mt-2 lg:mt-3 lg:rounded-2xl lg:border lg:border-border space-y-5 scroll-mt-20">
                  <p className="text-[17px] font-bold text-foreground" id="photo-selector-label">
                    <span className={selectedPhotoId ? "font-extrabold text-[#4a7fa5]" : "font-extrabold text-foreground"}>
                      {selectedPhotoId
                        ? `Photo ${photos.findIndex(p => p.id === selectedPhotoId) + 1} / ${photos.length}`
                      : `Choisir parmis ces ( ${photos.length} options)`}
                    </span>
                  </p>

                  {/* Photo strip (selection of the active photo) */}
                  <div
                    className="flex gap-3 overflow-x-auto scrollbar-hide pb-1"
                    role="radiogroup"
                    aria-labelledby="photo-selector-label"
                  >
                    {(photos.length > 6 && !photosExpanded ? photos.slice(0, 6) : photos).map((p, idx) => {
                      const isSel = selectedPhotoId === p.id;
                      // Derive availability from actual sub-variant stock when present,
                      // fallback to the photo's own `is_available` flag otherwise.
                      const photoSubsForAvail = (variants || []).filter((v) => v.image_url === p.image_url);
                      const photoStockTotal = photoSubsForAvail.reduce((s, v) => s + (v.stock_quantity || 0), 0);
                      const available =
                        photoSubsForAvail.length > 0
                          ? photoSubsForAvail.some((v) => v.is_available && (v.stock_quantity || 0) > 0)
                          : p.is_available !== false;
                      const stockLabel = !available
                        ? (photoSubsForAvail.length > 0 && photoStockTotal === 0 ? "Stock épuisé" : "Indisponible")
                        : photoSubsForAvail.length > 0
                          ? `En stock (${photoStockTotal})`
                          : "En stock";
                      const photoPrice = p.sale_price_override || p.price_override || (product as any).sale_price || product.price;
                      const firstAvailableIdx = photos.findIndex((ph) => ph.is_available !== false);
                      const isFocusable = selectedPhotoId
                        ? isSel
                        : idx === (firstAvailableIdx === -1 ? 0 : firstAvailableIdx);
                      return (
                        <button
                          key={p.id}
                          onClick={() => {
                            setSelectedPhotoId(isSel ? null : p.id);
                          }}
                          disabled={!available}
                          role="radio"
                          aria-checked={isSel}
                          aria-label={`Photo ${idx + 1} sur ${photos.length}, ${formatPrice(photoPrice)}, ${available ? "disponible" : "indisponible"}`}
                          tabIndex={available && isFocusable ? 0 : -1}
                          onKeyDown={handleRadioKeyDown}
                          className={`relative flex-shrink-0 w-[150px] rounded-xl p-2 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4a7fa5] focus-visible:ring-offset-2 ${
                            isSel
                              ? "border-[3px] border-[#4a7fa5] ring-4 ring-[#4a7fa5]/25 shadow-md bg-[#4a7fa5]/5"
                              : available
                              ? "border-[3px] border-gray-400 hover:border-gray-500 bg-white"
                              : "border-[3px] border-gray-300 opacity-50 bg-white"
                          }`}
                        >
                          {isSel && (
                            <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-[#4a7fa5] flex items-center justify-center shadow-md z-10" aria-hidden="true">
                              <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            </span>
                          )}
                          <div className="w-full aspect-square rounded-lg overflow-hidden mb-2 bg-white">
                            <img src={p.image_url!} alt="" aria-hidden="true" className="w-full h-full object-cover" />
                          </div>
                          <p className={`text-[16px] font-extrabold tabular-nums ${isSel ? "text-[#4a7fa5]" : "text-foreground"}`}>
                            {formatPrice(photoPrice)}
                          </p>
                          <p
                            className={`text-[14px] font-bold mt-0.5 ${available ? "text-[#007600]" : "text-destructive"}`}
                            aria-live="polite"
                          >
                            {stockLabel}
                          </p>

                          {/* Quantité — per photo (sums across its sub-variants) */}
                          {(() => {
                            const photoSubs = (variants || []).filter((v) => v.image_url === p.image_url);
                            if (photoSubs.length === 0) return null;
                            const totalQty = photoSubs.reduce(
                              (s, v) => s + (variantQuantities[v.id] || 0) + getCartQtyForVariant(v.id),
                              0,
                            );
                            const totalStock = photoSubs.reduce((s, v) => s + (v.stock_quantity || 0), 0);
                            const firstAvail = photoSubs.find((v) => v.is_available && v.stock_quantity > 0);
                            const dec = (e: React.MouseEvent) => {
                              e.stopPropagation(); e.preventDefault();
                              // Decrement: pending picks first, then cart line
                              for (let i = photoSubs.length - 1; i >= 0; i--) {
                                const v = photoSubs[i];
                                if ((variantQuantities[v.id] || 0) > 0) { decrementVariant(v.id); return; }
                              }
                              for (let i = photoSubs.length - 1; i >= 0; i--) {
                                const v = photoSubs[i];
                                if (getCartQtyForVariant(v.id) > 0) { decrementVariant(v.id); return; }
                              }
                            };
                            const inc = (e: React.MouseEvent) => {
                              e.stopPropagation(); e.preventDefault();
                              // Auto-select this photo when user starts adding qty
                              if (selectedPhotoId !== p.id) setSelectedPhotoId(p.id);
                              const v = firstAvail || photoSubs.find((vv) => ((variantQuantities[vv.id] || 0) + getCartQtyForVariant(vv.id)) < vv.stock_quantity);
                              if (!v) return;
                              const q = variantQuantities[v.id] || 0;
                              setVariantQty(v.id, Math.min(v.stock_quantity, q + 1));
                            };
                            return (
                              <div
                                className="mt-2 flex items-center justify-between"
                                onClick={(e) => e.stopPropagation()}
                                onPointerDown={(e) => e.stopPropagation()}
                              >
                                <span className="text-[12px] font-bold text-foreground">Qté</span>
                                <span className="flex items-center border border-gray-300 rounded-full overflow-hidden bg-white">
                                  <span
                                    role="button"
                                    tabIndex={totalQty > 0 ? 0 : -1}
                                    aria-label="Diminuer la quantité"
                                    aria-disabled={totalQty <= 0}
                                    onPointerDown={(e) => e.stopPropagation()}
                                    onClick={(e) => { if (totalQty <= 0) { e.stopPropagation(); e.preventDefault(); return; } dec(e); }}
                                    className={`w-7 h-7 flex items-center justify-center text-foreground cursor-pointer select-none ${totalQty <= 0 ? "opacity-30 pointer-events-none" : "active:bg-gray-100"}`}
                                  >
                                    <Minus size={13} />
                                  </span>
                                  <span className="w-7 text-center text-[13px] font-bold tabular-nums">{totalQty}</span>
                                  <span
                                    role="button"
                                    tabIndex={available && totalQty < totalStock ? 0 : -1}
                                    aria-label="Augmenter la quantité"
                                    aria-disabled={!available || totalQty >= totalStock}
                                    onPointerDown={(e) => e.stopPropagation()}
                                    onClick={(e) => { if (!available || totalQty >= totalStock) { e.stopPropagation(); e.preventDefault(); return; } inc(e); }}
                                    className={`w-7 h-7 flex items-center justify-center text-foreground cursor-pointer select-none ${(!available || totalQty >= totalStock) ? "opacity-30 pointer-events-none" : "active:bg-gray-100"}`}
                                  >
                                    <Plus size={13} />
                                  </span>
                                </span>
                              </div>
                            );
                          })()}
                        </button>
                      );
                    })}
                    {photos.length > 6 && (
                      <button
                        type="button"
                        onClick={() => setPhotosExpanded((v) => !v)}
                        className="hidden lg:flex flex-shrink-0 w-[150px] flex-col items-center justify-center rounded-xl border-[3px] border-dashed border-[#4a7fa5]/40 text-[#4a7fa5] hover:bg-[#4a7fa5]/5 transition-colors gap-1"
                        aria-label={photosExpanded ? "Voir moins de variantes" : "Voir plus de variantes"}
                      >
                        <ChevronRight
                          size={28}
                          className={`transition-transform ${photosExpanded ? "-rotate-90" : "rotate-0"}`}
                        />
                        <span className="text-[13px] font-extrabold">
                          {photosExpanded ? "Voir moins" : `+${photos.length - 6} autres`}
                        </span>
                      </button>
                    )}
                  </div>

                  {/* Per-photo sub-variant grids (Amazon style: Lot de X cards + per-variant qty) */}
                  {(() => {
                    // Total count is scoped to the active photo so the CTA always reflects
                    // exactly what will be added to the cart for the photo on screen.
                    const activePhoto = photos.find((p) => p.id === selectedPhotoId);
                    const activeImageUrl = activePhoto?.image_url || null;
                    const totalSelectedQty = Object.entries(variantQuantities).reduce((sum, [variantId, q]) => {
                      const v = variants?.find((vv) => vv.id === variantId);
                      if (!v) return sum;
                      if (activeImageUrl && v.image_url !== activeImageUrl) return sum;
                      return sum + q;
                    }, 0);
                    return (
                      <div className="space-y-5 pt-1">
                        {photos.map((p) => {
                          // Only show sub-variants for the photo the user has selected
                          if (!selectedPhotoId || selectedPhotoId !== p.id) return null;
                          const { subs, axisLabel } = getSubVariantsForPhoto(p.image_url);
                          if (subs.length === 0) return null;
                          return (
                            <div key={`subs-${p.id}`} className="space-y-2">
                              <p className="text-[16px] text-muted-foreground">
                                <span className="font-bold text-foreground">{axisLabel} :</span>{" "}
                                <span className="font-bold text-foreground">
                                  {subs.length} option{subs.length > 1 ? "s" : ""}
                                </span>
                              </p>
                              <div className="flex gap-2.5 overflow-x-auto scrollbar-hide pb-1 -mx-1 px-1">
                                {subs.map((sv) => {
                                  const subValue = [sv.size, sv.age || (!genders.includes(sv.gender || "") ? sv.gender : null), genders.includes(sv.gender || "") ? sv.gender : null, sv.color]
                                    .filter(Boolean)
                                    .join(" / ") || "Variante";
                                  const subPrice = sv.sale_price_override || sv.price_override || (product as any).sale_price || product.price;
                                  const available = sv.is_available && sv.stock_quantity > 0;
                                  const pending = variantQuantities[sv.id] || 0;
                                  const inCart = getCartQtyForVariant(sv.id);
                                  const qty = pending + inCart;
                                  const isPicked = qty > 0;
                                  return (
                                    <div
                                      key={sv.id}
                                      className={`relative flex-shrink-0 w-[170px] rounded-xl p-3 transition-all bg-white ${
                                        isPicked
                                          ? "border-[3px] border-[#4a7fa5] ring-2 ring-[#4a7fa5]/15 shadow-sm bg-[#4a7fa5]/5"
                                          : available
                                          ? "border-[3px] border-gray-400"
                                          : "border-[3px] border-gray-300 opacity-60"
                                      }`}
                                    >
                                      {isPicked && (
                                        <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[#4a7fa5] flex items-center justify-center shadow-md z-10" aria-hidden="true">
                                          <svg viewBox="0 0 24 24" className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                            <polyline points="20 6 9 17 4 12" />
                                          </svg>
                                        </span>
                                      )}
                                      <p className="text-[18px] font-extrabold text-foreground leading-tight">{subValue}</p>
                                      <p className="text-[15px] text-foreground mt-1 font-bold">
                                        à partir de <span className="font-extrabold text-foreground tabular-nums">{formatPrice(subPrice)}</span>
                                      </p>
                                      <p className={`text-[13px] font-bold mt-1 ${available ? "text-[#007600]" : "text-destructive"}`}>
                                        {available ? `En stock (${sv.stock_quantity})` : "Indisponible"}
                                      </p>

                                      {/* Per-variant quantity stepper */}
                                      <div className="mt-3 flex items-center justify-between">
                                        <span className="text-[14px] font-bold text-foreground">Qté</span>
                                        <div className="flex items-center border border-gray-300 rounded-full overflow-hidden bg-white">
                                          <button
                                            type="button"
                                            onClick={() => decrementVariant(sv.id)}
                                            disabled={!available || qty <= 0}
                                            aria-label={`Diminuer la quantité pour ${subValue}`}
                                            className="w-8 h-8 flex items-center justify-center text-foreground disabled:opacity-30"
                                          >
                                            <Minus size={15} />
                                          </button>
                                          <span className="w-8 text-center text-[15px] font-bold tabular-nums">{qty}</span>
                                          <button
                                            type="button"
                                            onClick={() => setVariantQty(sv.id, Math.min(sv.stock_quantity - inCart, pending + 1))}
                                            disabled={!available || qty >= sv.stock_quantity}
                                            aria-label={`Augmenter la quantité pour ${subValue}`}
                                            className="w-8 h-8 flex items-center justify-center text-foreground disabled:opacity-30"
                                          >
                                            <Plus size={15} />
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}

                        {/* Bulk add-to-cart for the multi-variant selection */}
                        {totalSelectedQty > 0 && (
                          <button
                            type="button"
                            onClick={handleAddBulkSelection}
                            className="w-full rounded-full py-3 font-bold text-[14px] flex items-center justify-center gap-2 shadow-sm transition-transform active:scale-[0.98]"
                            style={{ backgroundColor: "#FFD700", color: "#333" }}
                          >
                            <ShoppingCart size={17} />
                            Ajouter la sélection ({totalSelectedQty})
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* ═══ BAND 1 — Product Info (card columns) ═══ */}
            <div className="lg:mx-0 space-y-2 mt-2 lg:mt-3 lg:space-y-3">

              {/* ── Block 1: Price + Title (AliExpress flat style) ── */}
              <div className="bg-[linear-gradient(to_bottom,#d8f0de_0%,#ecf7ef_35%,#ffffff_100%)] px-4 py-4 lg:rounded-2xl lg:border lg:border-[#d6efdd]">
                {/* Parcel size badge inline (left) with the price */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="text-[12px] font-bold px-2 py-0.5 rounded bg-destructive text-white shrink-0"
                    aria-label={`Taille du colis : ${product.parcel_size === "large" ? "Gros colis" : "Petit colis"}`}
                  >
                    {product.parcel_size === "large" ? "Gros colis" : "Petit colis"}
                  </span>
                  {showSalePrice ? (
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-[28px] lg:text-[2.5rem] font-bold text-foreground tabular-nums leading-none">
                        {formatPrice(effectivePrice)}
                      </span>
                      <span className="text-[15px] text-muted-foreground line-through tabular-nums">
                        {formatPrice(effectiveOriginalPrice)}
                      </span>
                      <span className="text-[14px] font-bold text-destructive tabular-nums">
                        -{Math.round((effectiveOriginalPrice - effectivePrice) / effectiveOriginalPrice * 100)}%
                      </span>
                    </div>
                  ) : (
                    <p className="text-[28px] lg:text-[2.5rem] font-bold text-foreground tabular-nums leading-none">
                      {formatPrice(effectivePrice)}
                    </p>
                  )}
                </div>

                {/* Title (chevron removed — no more description panel toggle) */}
                <h2 className="text-[17px] lg:text-2xl font-bold text-foreground leading-snug mt-3">
                  {product.name}
                </h2>

                {/* Store + rating line (only when reviews exist) */}
                {reviewStats && reviewStats.count > 0 && (
                  <div className="flex items-center gap-1.5 mt-2 text-[13px] text-foreground flex-wrap">
                    <Star size={13} className="text-orange-400 fill-orange-400" />
                    <span className="font-bold">{reviewStats.avg.toFixed(1)}</span>
                    <span className="text-muted-foreground">|</span>
                    <span className="text-muted-foreground">+{reviewStats.count} avis</span>
                  </div>
                )}
              </div>

              {/* ── Quantity selector — produits SANS variantes uniquement ── */}
              {!hasVariants && (
                <div className="bg-white px-4 py-3 lg:rounded-2xl lg:border lg:border-border">
                  <label htmlFor="qty-select" className="sr-only">Quantité</label>
                  <div className="relative">
                    <select
                      id="qty-select"
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      className="w-full appearance-none bg-white border border-[#d5d5d5] rounded-full text-[16px] text-foreground py-3 pl-5 pr-10 focus:outline-none focus:ring-2 focus:ring-[#4a7fa5]/40"
                    >
                      {Array.from(
                        { length: Math.max(1, Math.min(20, displayStock || 1)) },
                        (_, i) => i + 1,
                      ).map((n) => (
                        <option key={n} value={n}>
                          Quantité : {n}
                        </option>
                      ))}
                    </select>
                    <ChevronRight
                      size={18}
                      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-foreground"
                    />
                  </div>
                </div>
              )}

              {/* ── Block 3: Engagement Baby Booom (AliExpress style) ── */}
              <div className="bg-white px-4 py-4 lg:rounded-2xl lg:border lg:border-border">
                {/* Header: badges étiquettes dynamiques + stock restant animé */}
                <div className="flex items-center gap-2 pb-3 border-b border-gray-100 flex-wrap">
                  <DeliveryInfoRotator />
                </div>
                <div className="pt-3">
                  {/* Bandeau Livraison gratuite/à vos frais déplacé en bas de page (au-dessus de "Commander"). */}
                </div>

                {/* Row 0: Description du produit */}
                <button
                  type="button"
                  onClick={() => { setActiveTab("description"); setOpenPanel("description"); }}
                  className="w-full flex items-start gap-3 py-3 border-b border-gray-100 text-left hover:bg-gray-50 transition-colors"
                >
                  <FileText size={22} className="text-[#16a34a] flex-shrink-0 mt-0.5" strokeWidth={2} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-bold text-foreground">Description du produit</p>
                    {product.description && product.description.trim().length > 0 && (
                      <p className="text-[13px] text-muted-foreground mt-0.5 line-clamp-2">
                        {product.description}
                      </p>
                    )}
                  </div>
                  <ChevronRight size={20} className="text-gray-400 flex-shrink-0 mt-0.5" />
                </button>

                {/* Row 1: Livraison gratuite */}
                <button
                  type="button"
                  onClick={() => setDeliverySheetOpen(true)}
                  className="w-full flex items-center gap-3 py-3 border-b border-gray-100 text-left hover:bg-gray-50 transition-colors"
                >
                  <Truck size={22} className="text-[#16a34a] flex-shrink-0" strokeWidth={2} />
                  <div className="flex-1">
                    <p className="text-[15px] font-bold text-foreground">Option de livraison</p>
                    <p className="text-[13px] text-muted-foreground mt-0.5">
                      Livraison : <span className="font-bold text-foreground">{(() => {
                        const tomorrow = new Date();
                        tomorrow.setDate(tomorrow.getDate() + 1);
                        return tomorrow.toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
                      })()}</span>
                    </p>
                  </div>
                  <ChevronRight size={20} className="text-gray-400 flex-shrink-0" />
                </button>

                {/* Row 2: Sécurité et vie privée */}
                <button
                  type="button"
                  onClick={() => setOpenPanel("securite")}
                  className="w-full flex items-start gap-3 py-3 border-b border-gray-100 text-left hover:bg-gray-50 transition-colors"
                >
                  <ShieldCheck size={22} className="text-[#16a34a] flex-shrink-0 mt-0.5" strokeWidth={2} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-bold text-foreground">Mode de paiement</p>
                    <p className="text-[13px] text-muted-foreground mt-0.5 truncate">
                      Paiements sûrs : Nous ne partageons pas vos don...
                    </p>
                    <p className="text-[13px] text-muted-foreground truncate">
                      Informations personnelles sécurisées : Nous proté...
                    </p>
                  </div>
                  <ChevronRight size={20} className="text-gray-400 flex-shrink-0 mt-0.5" />
                </button>

                {/* Row 3: Politique de retour */}
                <button
                  type="button"
                  onClick={() => setOpenPanel("retours")}
                  className="w-full flex items-start gap-3 py-3 text-left hover:bg-gray-50 transition-colors"
                >
                  <RotateCcw size={22} className="text-[#16a34a] flex-shrink-0 mt-0.5" strokeWidth={2} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-bold text-foreground">Politique de retour et de remboursement</p>
                    <p className="text-[13px] text-muted-foreground mt-0.5 line-clamp-2">
                      Éligible aux retours et remboursements dans le délai de protection de commande spécifié.
                    </p>
                  </div>
                  <ChevronRight size={20} className="text-gray-400 flex-shrink-0 mt-0.5" />
                </button>

                {/* Row 5: Avis & commentaires */}
                <button
                  type="button"
                  onClick={() => { setActiveTab("commentaires"); setOpenPanel("commentaires"); }}
                  className="w-full flex items-start gap-3 py-3 border-t border-gray-100 text-left hover:bg-gray-50 transition-colors"
                >
                  <MessageSquare size={22} className="text-[#16a34a] flex-shrink-0 mt-0.5" strokeWidth={2} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-bold text-foreground">Avis & commentaires</p>
                    {reviewStats && reviewStats.count > 0 ? (
                      <div className="flex items-center gap-1 mt-0.5">
                        <span className="text-[13px] font-bold text-foreground tabular-nums">
                          {reviewStats.avg.toFixed(1)}
                        </span>
                        <div className="flex items-center">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              size={13}
                              className={
                                i < Math.round(reviewStats.avg)
                                  ? "text-orange-400 fill-orange-400"
                                  : "text-gray-300 fill-gray-300"
                              }
                            />
                          ))}
                        </div>
                        <span className="text-[13px] text-muted-foreground ml-1">
                          ({reviewStats.count} avis)
                        </span>
                      </div>
                    ) : (
                      <p className="text-[13px] text-muted-foreground mt-0.5">
                        Aucun avis pour le moment
                      </p>
                    )}
                  </div>
                  <ChevronRight size={20} className="text-gray-400 flex-shrink-0 mt-0.5" />
                </button>
              </div>

              {/* ── Action buttons (Play Store style: stacked filled + outline + Share) ── */}
            </div>

          {/* ═══ BAND 3 — Similar products ═══ */}
          {similar.length > 0 && (
            <div ref={recommandationsRef} className="bg-white rounded-xl shadow-sm mx-2 p-4 mt-3 lg:mx-0 lg:bg-transparent lg:shadow-none lg:rounded-none lg:p-0 md:col-span-1 lg:col-span-2 md:border-t-[0.5px] md:border-[#E0E0E0] md:pt-8">
              <h3 className="text-base font-bold text-foreground mb-3">Vous aimerez aussi</h3>
              <div className="flex gap-3 overflow-x-auto -mx-4 px-4 pb-2 scrollbar-hide lg:mx-0 lg:px-0 lg:grid lg:grid-cols-4 lg:overflow-visible">
                {similar.map((p) => (
                  <div key={p.id} className="min-w-[150px] max-w-[150px] lg:min-w-0 lg:max-w-none">
                    <ProductCard
                      product={{
                        id: p.id,
                        name: p.name,
                        price: p.price,
                        image: p.images?.[0] || "",
                        stock: p.stock,
                        description: p.description || "",
                        categoryId: p.category_id || "",
                        subcategoryId: p.subcategory_id || "",
                        original_price: (p as any).original_price,
                        sale_price: (p as any).sale_price,
                        discount_percent: (p as any).discount_percent,
                        has_variants: (p as any).has_variants,
                      }}
                      directNavigate
                      onTap={() => navigate(`/produit/${p.id}`)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ═══ BAND 4 — D'autres clients ont aussi acheté ═══ */}
          <div className="bg-white rounded-xl shadow-sm mx-2 p-4 mt-3 lg:mx-0 lg:bg-transparent lg:shadow-none lg:rounded-none lg:p-0 md:col-span-1 lg:col-span-2 md:border-t-[0.5px] md:border-[#E0E0E0] md:pt-8">
            <h3 className="text-base font-bold text-foreground mb-3">D'autres clients ont aussi acheté</h3>
            {alsoBoughtLoading ? (
              <div className="flex gap-3 overflow-x-auto -mx-4 px-4 pb-2 scrollbar-hide">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="min-w-[150px] max-w-[150px] animate-pulse">
                    <div className="aspect-square bg-muted rounded-lg" />
                    <div className="h-3 bg-muted rounded mt-2 w-3/4" />
                    <div className="h-3 bg-muted rounded mt-1 w-1/2" />
                  </div>
                ))}
              </div>
            ) : !alsoBought || alsoBought.length === 0 ? (
              <p className="text-[14px] text-muted-foreground italic">
                Aucune donnée de livraison disponible pour le moment. Les recommandations apparaîtront dès que des commandes seront enregistrées.
              </p>
            ) : (
              <div className="flex gap-3 overflow-x-auto -mx-4 px-4 pb-2 scrollbar-hide lg:mx-0 lg:px-0 lg:grid lg:grid-cols-4 lg:overflow-visible">
                {alsoBought.map((row: any) => {
                  const p = row.product || row;
                  const count = Number(row.delivered_count || 0);
                  return (
                    <div key={p.id} className="min-w-[150px] max-w-[150px] lg:min-w-0 lg:max-w-none relative">
                      {count > 0 && (
                        <span
                          className="absolute top-1 left-1 z-10 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow"
                          aria-label={`${count} fois livré`}
                          title={`${count} fois livré`}
                        >
                          {count} livré{count > 1 ? "s" : ""}
                        </span>
                      )}
                      <ProductCard
                        product={{
                          id: p.id,
                          name: p.name,
                          price: p.price,
                          image: p.images?.[0] || "",
                          stock: p.stock,
                          description: p.description || "",
                          categoryId: p.category_id || "",
                          subcategoryId: p.subcategory_id || "",
                          original_price: p.original_price,
                          sale_price: p.sale_price,
                          discount_percent: p.discount_percent,
                          has_variants: p.has_variants,
                        }}
                        directNavigate
                        onTap={() => navigate(`/produit/${p.id}`)}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ═══ BAND 5 — Composez votre trousseau (offres groupées style) ═══ */}
          <div className="bg-white rounded-xl shadow-sm mx-2 p-4 mt-3 lg:mx-0 lg:bg-transparent lg:shadow-none lg:rounded-none lg:p-0 md:col-span-1 lg:col-span-2 md:border-t-[0.5px] md:border-[#E0E0E0] md:pt-8">
            <div className="flex items-center justify-between mb-3 gap-2">
              <h3 className="text-base font-bold text-foreground">Composez votre trousseau</h3>
              <button
                type="button"
                onClick={() => navigate("/trousseau")}
                className="shrink-0 inline-flex items-center justify-center gap-1 text-foreground p-1 text-[13px] font-semibold transition-colors hover:text-[#4a7fa5]"
                aria-label="Voir plus de trousseaux"
              >
                <span className="hidden md:inline">Voir plus</span>
                <ChevronRight size={20} />
              </button>
            </div>
            {bundlesLoading ? (
              <div className="flex gap-3 overflow-x-auto -mx-4 px-4 pb-2 scrollbar-hide">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="min-w-[220px] max-w-[220px] h-[320px] rounded-2xl bg-muted animate-pulse" />
                ))}
              </div>
            ) : !publicBundles || publicBundles.length === 0 ? (
              <p className="text-[14px] text-muted-foreground italic">
                Aucun trousseau disponible pour le moment.
              </p>
            ) : (
              <BundleProductAutoSlider
                bundles={publicBundles}
                onOpen={(b) => setSelectedBundle(b)}
              />
            )}
          </div>
        </div>
      </main>

      {/* Mount BottomNav (bar hidden) so its sheets (Cart, Explorer, Account, Delivery) are available */}
      <BottomNav hideBar />

      {/* Bundle preview sheet (style Trousseau page) */}
      <Sheet open={!!selectedBundle} onOpenChange={(o) => !o && setSelectedBundle(null)}>
        <SheetContent
          side="bottom"
          className="h-[90vh] md:h-[88vh] md:max-w-2xl md:mx-auto overflow-y-auto p-3 md:p-6 rounded-t-2xl"
        >
          {selectedBundle && <BundleCard bundle={selectedBundle} />}
        </SheetContent>
      </Sheet>

      {/* ── Bottom action bar (Explorer + Ajouter + Acheter) — masquée quand un panneau d'info est ouvert ── */}
      {openPanel === null && (
      <>
      {/* ── Mobile/tablette : barre d'actions du bas ── */}
      <nav className="fixed bottom-0 left-0 right-0 z-header bg-white shadow-card pb-safe lg:hidden">
        <ProductPageAuthBanner />
        {/* Notice livraison juste au-dessus de "Commander" */}
        <FreeDeliveryBanner product={product} compact />
        <div className="flex items-center gap-2 px-2 py-2">
        {/* Explorer (vertical icon + label, style des onglets retirés) */}
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("open-explore-sheet"))}
          aria-label="Explorer"
          className="flex flex-col items-center justify-center gap-0.5 shrink-0 px-2 py-1 rounded-2xl select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary min-w-[56px]"
        >
          <Compass size={22} strokeWidth={2.5} className="text-black" />
          <span className="text-[10px] font-bold text-black">Explorer</span>
        </button>

        {/* Total panier (entre Explorer et Commander) */}
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("open-checkout-drawer"))}
          aria-label={`Total panier ${totalPrice.toLocaleString("fr-FR")} F`}
          className="flex flex-col items-center justify-center shrink-0 px-2 py-1 rounded-2xl select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary min-w-[68px]"
        >
          <span className="text-[16px] font-extrabold text-destructive tabular-nums leading-none">
            {(totalPrice > 0 ? totalPrice : effectivePrice * quantity).toLocaleString("fr-FR")} F
          </span>
        </button>

        {/* Commander (rassemble ajout au panier + accès au panier) */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={
            isCurrentInCart
              ? () => window.dispatchEvent(new CustomEvent("open-cart-sheet"))
              : handleAdd
          }
          aria-label={isCurrentInCart ? `Voir le panier (${totalItems} article${totalItems > 1 ? "s" : ""})` : "Ajouter au panier"}
          className="flex-1 min-w-0 flex items-center justify-center gap-1.5 rounded-full py-3 px-2 font-bold text-[14px] sm:text-[15px] whitespace-nowrap bg-[#FFD700] text-foreground hover:bg-[#E6C200] active:bg-[#E6C200] transition-colors disabled:opacity-50"
        >
          <ShoppingBag size={18} strokeWidth={2.2} className="shrink-0" />
          <span className="truncate">
            {totalItems > 0 ? `${totalItems} commande${totalItems > 1 ? "s" : ""}` : "Commander"}
          </span>
        </motion.button>
        </div>
      </nav>

      {/* ── Desktop : bandeau fixe centré (Total | Commander) ── */}
      <div
        className="hidden lg:flex fixed bottom-0 left-1/2 z-header bg-white shadow-elevated overflow-hidden"
        style={{
          transform: "translateX(-50%)",
          minWidth: 420,
          minHeight: 64,
          borderRadius: "14px 14px 0 0",
          border: "1px solid hsl(var(--border))",
          borderBottom: "none",
        }}
        role="region"
        aria-label="Actions produit"
      >
        <div className="flex flex-col">
          <FreeDeliveryBanner product={product} compact />
          <div className="flex items-stretch">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("open-checkout-drawer"))}
              className="flex items-center justify-center px-6 min-w-[160px] bg-white border-r border-border hover:bg-gray-50 transition-colors"
              aria-label={`Total panier ${(totalPrice > 0 ? totalPrice : effectivePrice * quantity).toLocaleString("fr-FR")} FCFA`}
            >
              <span className="text-[20px] font-extrabold text-destructive tabular-nums leading-none">
                {(totalPrice > 0 ? totalPrice : effectivePrice * quantity).toLocaleString("fr-FR")} F
              </span>
            </button>
            <button
              type="button"
              onClick={
                isCurrentInCart
                  ? () => window.dispatchEvent(new CustomEvent("open-cart-sheet"))
                  : handleAdd
              }
              className="flex items-center justify-center gap-2 bg-[#FFD700] hover:bg-[#E6C200] active:bg-[#E6C200] text-[#1a1a1a] font-bold transition-colors"
              style={{ padding: "16px 28px", fontSize: 16, minWidth: 200 }}
              aria-label={isCurrentInCart ? "Voir le panier" : "Ajouter au panier"}
            >
              <ShoppingBag size={20} strokeWidth={2.3} />
              <span>{totalItems > 0 ? `${totalItems} commande${totalItems > 1 ? "s" : ""}` : "Commander"}</span>
            </button>
          </div>
        </div>
      </div>
      </>
      )}

      {/* ── Bottom info panel (style AliExpress) — remplace la bande d'actions du bas ──
          Pas d'overlay : la page produit reste visible au-dessus du panneau. */}
      {openPanel !== null && (
        <BottomInfoPanel openPanel={openPanel} onClose={() => setOpenPanel(null)}>
          <div className="px-4 pt-2 pb-3 border-b border-border bg-[#E6F2FB] rounded-t-2xl select-none">
            <div className="flex justify-center pb-2 cursor-grab active:cursor-grabbing">
              <div className="w-10 h-1.5 rounded-full bg-gray-300" aria-hidden="true" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-foreground text-[17px] font-bold text-left">
                {openPanel === "description" && "Description du produit"}
                {openPanel === "commentaires" && "Avis & commentaires"}
                {openPanel === "retours" && "Politique de retour et de remboursement"}
                {openPanel === "securite" && "Mode de paiement"}
              </h3>
              <button
                type="button"
                onClick={() => setOpenPanel(null)}
                aria-label="Fermer"
                title="Fermer"
                className="shrink-0 flex items-center justify-center rounded-full w-8 h-8 hover:bg-gray-100 active:scale-95 transition-all"
              >
                <X size={20} strokeWidth={2.5} aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto py-4" data-scrollable="true">
            {openPanel === "description" && (
              <div className="px-4 space-y-3">
                <h2 className="text-[16px] font-bold text-foreground">{product.name}</h2>
                {product.description && product.description.trim().length > 0 ? (
                  <p className="text-[15px] leading-relaxed text-foreground whitespace-pre-wrap break-words">
                    {product.description}
                  </p>
                ) : (
                  <p className="text-[14px] text-muted-foreground italic">
                    Aucune description disponible pour ce produit.
                  </p>
                )}
              </div>
            )}
            {openPanel === "commentaires" && (
              <div className="space-y-4">
                <ReviewForm productId={product.id} />
                <ProductReviews productId={product.id} />
              </div>
            )}
            {openPanel === "retours" && (
              <div className="px-4 space-y-4">
                <div className="flex items-start gap-3">
                  <RotateCcw size={26} className="text-[#16a34a] flex-shrink-0 mt-0.5" strokeWidth={2} />
                  <div>
                    <p className="text-[16px] font-bold text-foreground">Politique de retour et de remboursement</p>
                    <p className="text-[14px] text-muted-foreground mt-1">
                      Éligible aux retours et remboursements dans le délai de protection de commande spécifié.
                    </p>
                  </div>
                </div>
                <div className="space-y-2 text-[14px] text-foreground/80 leading-relaxed">
                  <p>• Vous disposez de 7 jours après réception pour signaler un problème.</p>
                  <p>• Les articles doivent être retournés neufs, non utilisés et dans leur emballage d'origine.</p>
                  <p>• Remboursement intégral en cas d'erreur, défaut ou produit non conforme.</p>
                  <p>• Échange gratuit pour les articles défectueux à la livraison.</p>
                  <p>• Pour toute demande, contactez-nous via WhatsApp ou la page Aide.</p>
                </div>
              </div>
            )}
            {openPanel === "securite" && (
              <section
                aria-labelledby="payment-panel-title"
                className="-mx-4 bg-white pt-3 pb-5 overflow-hidden"
              >
                {/* Infos importantes */}
                <section aria-label="Conditions et sécurité">
                  <header className="px-4 pt-1 pb-2 flex items-center gap-2">
                    <span aria-hidden="true" className="w-1 h-4 rounded-full bg-[#2C5470]" />
                    <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#574330]">
                      Conditions & sécurité
                    </h3>
                  </header>
                  <ul role="list" className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 px-2 divide-y divide-[#E4DAC4] sm:divide-y-0">
                  {[
                    { title: "Paiement à la livraison", color: "#1F7A3A", icon: "card", text: "Vous payez uniquement lorsque vous recevez votre colis par mobile money. Disponible à Abidjan, Bingerville, Bassam, Songon." },
                    { title: "Preuve de paiement", color: "#A0794D", icon: "shield", text: "Envoie la capture d'écran sur WhatsApp. Sans preuve, la commande n'est pas traitée." },
                    { title: "Réserver votre commande", color: "#2F7A55", icon: "card", text: "Pour réserver un produit, un acompte de 25 % de la facture totale de votre commande est requis pour garder votre commande en magasin jusqu'à ce que vous soyez prêt(e) à la récupérer." },
                    { title: "Expédition à l'intérieur du pays", color: "#7E3F94", icon: "card", text: "Paiement obligatoire avant toute expédition à l'intérieur du pays de la facture totale de votre commande (les articles + les frais de livraison pour le dépôt à la gare sur Abidjan). Le paiement des frais d'expédition de la compagnie sera effectué une fois le livreur à la gare avec votre colis, car ils sont déterminés par la compagnie de transport elle-même et varient en fonction de la taille et de la valeur du colis ; vous leur ferez le dépôt directement." },
                    { title: "Sécurité & vie privée", color: "#2C5470", icon: "shield", text: "Aucune donnée bancaire stockée. Données chiffrées, jamais revendues. Suppression possible à tout moment." },
                  ].map((it) => (
                    <li
                      key={it.title}
                      className="px-2 py-3 sm:py-4 flex items-start gap-3 sm:border-b sm:border-[#E4DAC4]"
                    >
                      <div
                        aria-hidden="true"
                        className="w-12 h-12 rounded-full flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: it.color }}
                      >
                        {it.icon === "shield" ? (
                          <ShieldCheck size={22} strokeWidth={2.2} />
                        ) : (
                          <CreditCard size={22} strokeWidth={2.2} />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[15px] font-semibold text-[#1F1810] leading-snug">{it.title}</p>
                        <p className="text-[13.5px] text-[#2D2419] leading-snug break-words mt-0.5">{it.text}</p>
                      </div>
                    </li>
                  ))}
                  </ul>
                </section>

                {/* Séparateur de section : barre beige sur mobile, fine ligne sur desktop */}
                <div
                  aria-hidden="true"
                  className="mt-4 sm:mt-6 h-2 bg-[#F5EFE3] sm:h-px sm:bg-transparent sm:mx-4 sm:border-t sm:border-[#E4DAC4]"
                />

                {/* Opérateurs : grille responsive */}
                <section aria-label="Moyens de paiement acceptés" className="mt-3">
                  <header id="payment-panel-title" className="px-4 pt-1 pb-2 flex items-center gap-2">
                    <span aria-hidden="true" className="w-1 h-4 rounded-full bg-[#2F7A55]" />
                    <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#574330]">
                      Moyens de paiement
                    </h3>
                  </header>
                  <ul
                    role="list"
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 px-2 divide-y divide-[#E4DAC4] sm:divide-y-0"
                  >
                  {[
                    { name: "Orange Money", logo: logoOrangeMoney, preview: "Compose #144*82*N°*Montant#", number: "+225 07 87 49 68 28", ussd: "#144*82*N°*Montant#", tip: "Tape le code USSD, saisis ton code secret puis valide. Envoie la capture sur WhatsApp.", cash: false, subtitle: null as string | null },
                    { name: "MTN MoMo", logo: logoMtnMomo, preview: "Compose *133# pour valider", number: "+225 05 86 12 16 82", ussd: "*133#", tip: "Menu MoMo → Transfert d'argent → saisis le numéro et le montant, puis valide.", cash: false, subtitle: null },
                    { name: "Moov Money", logo: logoMoovMoney, preview: "Compose *155# pour payer", number: "+225 01 02 62 74 07", ussd: "*155#", tip: "Menu Moov Money → Paiement marchand → numéro et montant, puis valide.", cash: false, subtitle: null },
                    { name: "Wave", logo: logoWave, preview: "Lien Wave envoyé après commande", number: "+225 01 52 08 08 87", ussd: null, tip: "Clique sur le lien Wave reçu, valide le montant dans l'app Wave. 0 % de frais.", cash: false, subtitle: null },
                  ].map((op) => (
                    <li
                      key={op.name}
                      className="px-2 py-3 sm:py-4 flex items-center gap-3 rounded-lg active:bg-[#F5EFE3] focus-within:bg-[#F5EFE3] sm:border-b sm:border-[#E4DAC4]"
                    >
                      <Popover>
                        <PopoverTrigger asChild>
                          <button
                            type="button"
                            aria-label={`Voir les détails de paiement ${op.name}${op.ussd ? `, code USSD ${op.ussd}` : ""}, numéro ${op.number}`}
                            className="shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:ring-[#1F1810]"
                          >
                            {op.logo ? (
                              <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center overflow-hidden border border-[#C9BBA3]">
                                <img
                                  src={op.logo}
                                  alt=""
                                  aria-hidden="true"
                                  loading="lazy"
                                  width={48}
                                  height={48}
                                  className="w-10 h-10 object-contain"
                                />
                              </div>
                            ) : (
                              <div aria-hidden="true" className="w-12 h-12 rounded-full bg-[#2F7A55] flex items-center justify-center text-white shrink-0">
                                <CreditCard size={22} strokeWidth={2.2} />
                              </div>
                            )}
                          </button>
                        </PopoverTrigger>
                        <PopoverContent
                          side="right"
                          align="start"
                          collisionPadding={12}
                          className="w-64 max-w-[calc(100vw-2rem)] p-3 rounded-xl border-[#C9BBA3] bg-white shadow-lg"
                        >
                          <p className="text-[14px] font-bold text-[#1F1810]">{op.name}</p>
                          <p className="text-[12.5px] font-semibold text-[#574330] mt-0.5 break-all">{op.number}</p>
                          {op.ussd && (
                            <p className="text-[12.5px] font-mono text-[#2C5470] mt-1 break-all">{op.ussd}</p>
                          )}
                          <p className="text-[12.5px] text-[#2D2419] mt-2 leading-snug">{op.tip}</p>
                        </PopoverContent>
                      </Popover>
                      <div className="flex-1 min-w-0">
                        <p className="text-[15px] font-semibold text-[#1F1810] truncate">{op.name}</p>
                        {op.cash ? (
                          <>
                            <p className="text-[15px] font-semibold text-[#1F1810] truncate">{op.subtitle}</p>
                            <p className="text-[13.5px] text-[#2D2419] leading-snug break-words">{op.preview}</p>
                          </>
                        ) : (
                          <>
                            <p className="text-[13.5px] text-[#2D2419] leading-snug truncate">{op.preview}</p>
                            <p className="text-[13px] font-semibold text-[#574330] mt-0.5 truncate">{op.number}</p>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                  </ul>
                </section>
              </section>
            )}
          </div>
        </BottomInfoPanel>
      )}
      <PaymentProofModal open={paymentProofOpen} onOpenChange={setPaymentProofOpen} />
      <DeliveryOptionsSheet open={deliverySheetOpen} onClose={() => setDeliverySheetOpen(false)} />
    </div>
  </DesktopLayout>
  );
};

export default ProductPage;
