import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Package,
  Plus,
  Check,
  Sparkles,
  AlertCircle,
  Ban,
  RotateCcw,
  ChevronRight,
  FileText,
  PackageCheck,
  Star,
  CreditCard,
  Truck,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/hooks/useProducts";
import { trackLead } from "@/lib/meta-pixel";
import { supabase } from "@/integrations/supabase/client";
import type { BundleRow } from "@/hooks/useBundles";
import { computeBundleSum } from "@/hooks/useBundles";
import BundleCollage, { type CollageLayout } from "@/components/BundleCollage";
import {
  useLargeParcelCategoryIds,
  isLargeProduct,
} from "@/hooks/useLargeParcelCategories";
import { useBundleReviews } from "@/hooks/useBundleReviews";
import BundleInfoPanel, { type BundlePanelKey } from "@/components/BundleInfoPanel";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface BundleCardProps {
  bundle: BundleRow;
}

/**
 * Outlined "field" container with the label placed INSIDE the box (top),
 * above the value content.
 */
const FieldBox = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="rounded-2xl border border-[#cfcfcf] bg-white px-3.5 py-3">
    <span className="block text-[12px] text-[#666] leading-none mb-1.5">
      {label}
    </span>
    {children}
  </div>
);

type VariantOpt = {
  id: string;
  product_id: string;
  size: string | null;
  age?: string | null;
  color: string | null;
  color_hex: string | null;
  gender: string | null;
  image_url: string | null;
  stock_quantity: number;
  is_available: boolean;
};

const variantLabel = (
  v: Pick<VariantOpt, "size" | "age" | "color" | "gender"> | null | undefined,
) => {
  if (!v) return null;
  return [v.size, v.age, v.color, v.gender].filter(Boolean).join(" • ") || null;
};

const itemImageFromVariant = (
  it: BundleRow["items"][number],
  override?: VariantOpt | null,
) =>
  override?.image_url ||
  it.variant?.image_url ||
  it.product?.images?.[0] ||
  "";

const BundleCard = ({ bundle }: BundleCardProps) => {
  const { addToCart } = useCart();
  const queryClient = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);
  const itemRefs = useMemo(() => new Map<string, HTMLLIElement | null>(), []);
  const [variantFocusIds, setVariantFocusIds] = useState<string[] | null>(null);
  const [openPanel, setOpenPanel] = useState<BundlePanelKey | null>(null);

  const { data: largeCategoryIds } = useLargeParcelCategoryIds();
  const { data: bundleReviews } = useBundleReviews(bundle.id);

  const handleAvailabilityClick = () => {
    // Build the list of items needing attention (missing variants first, then OOS)
    const focus = [
      ...missingChoices.map((it) => it.id),
      ...stockBlockers
        .map(({ it }) => it.id)
        .filter((id) => !missingChoices.some((m) => m.id === id)),
    ];

    if (focus.length === 0) {
      // Everything OK → add to cart directly
      handleAdd();
      return;
    }

    // Activate focus mode + scroll/highlight the first concerned item
    setVariantFocusIds(focus);
    const target = focus[0];
    window.setTimeout(() => {
      const el = itemRefs.get(target);
      el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      setHighlightedItemId(target);
      window.setTimeout(() => setHighlightedItemId(null), 1800);
    }, 60);
  };

  // "Prix" row: try to auto-pick the first AVAILABLE variant for each missing
  // item, then add the bundle to the cart. If some items still cannot be
  // resolved automatically, fall back to opening the variant focus mode.
  const handlePriceClick = () => {
    const itemsNeeding = items.filter(
      (it) => it.product?.has_variants && !selected[it.id],
    );

    if (itemsNeeding.length === 0) {
      // Nothing missing → just trigger the standard flow (handles OOS too).
      handleAvailabilityClick();
      return;
    }

    const patch: Record<string, string> = {};
    const unresolved: string[] = [];
    itemsNeeding.forEach((it) => {
      const pool = variantsByProduct[it.product_id] || [];
      const best = pool.find(
        (v) => v.is_available !== false && v.stock_quantity >= (it.quantity || 1),
      );
      if (best) patch[it.id] = best.id;
      else unresolved.push(it.id);
    });

    if (Object.keys(patch).length > 0) {
      setSelected((m) => ({ ...m, ...patch }));
    }

    if (unresolved.length > 0) {
      // Open focus mode so the user can finish the choice manually.
      setVariantFocusIds(unresolved);
      const target = unresolved[0];
      window.setTimeout(() => {
        const el = itemRefs.get(target);
        el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        setHighlightedItemId(target);
        window.setTimeout(() => setHighlightedItemId(null), 1800);
      }, 60);
      toast.message("Quelques variantes restent à choisir");
      return;
    }

    // All missing variants resolved → defer add-to-cart so the new selection
    // is applied before stock checks run.
    window.setTimeout(() => handleAdd(), 50);
  };


  const items = bundle.items ?? [];
  const sum = useMemo(() => computeBundleSum(bundle), [bundle]);
  const original = bundle.original_price ?? sum;
  const savings = Math.max(0, original - bundle.price);
  const discountPct = original > 0 ? Math.round((savings / original) * 100) : 0;

  // Cover: bundle's cover OR a 2x2 mosaic of first 4 items
  const hasCover = !!bundle.cover_image;

  // ----- Per-item variant selection -----
  // Fetch ALL variants for products that have_variants in a single query
  const variantProductIds = useMemo(
    () =>
      Array.from(
        new Set(
          items
            .filter((it) => it.product?.has_variants)
            .map((it) => it.product_id),
        ),
      ),
    [items],
  );

  const [variantsByProduct, setVariantsByProduct] = useState<
    Record<string, VariantOpt[]>
  >({});
  // Selected variant per bundle item (item.id -> variant_id)
  const [selected, setSelected] = useState<Record<string, string | null>>({});

  useEffect(() => {
    // Initialize selected with the admin defaults
    const init: Record<string, string | null> = {};
    items.forEach((it) => {
      init[it.id] = it.variant_id ?? null;
    });
    setSelected(init);
  }, [bundle.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false;
    const fetchVariants = async () => {
      if (variantProductIds.length === 0) return;
      const { data, error } = await supabase
        .from("product_variants")
        .select(
          "id, product_id, size, color, color_hex, gender, image_url, stock_quantity, is_available",
        )
        .in("product_id", variantProductIds);
      if (error || cancelled) return;
      const grouped: Record<string, VariantOpt[]> = {};
      (data || []).forEach((v) => {
        grouped[v.product_id] = grouped[v.product_id] || [];
        grouped[v.product_id].push(v as VariantOpt);
      });
      setVariantsByProduct(grouped);
    };
    fetchVariants();

    // Realtime: refresh variants & invalidate bundle queries on stock change
    const productIds = items.map((it) => it.product_id);
    if (productIds.length === 0) {
      return () => {
        cancelled = true;
      };
    }
    const channel = supabase
      .channel(`bundle-stock-${bundle.id}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "product_variants" },
        (payload) => {
          const row: any = payload.new || payload.old;
          if (row?.product_id && variantProductIds.includes(row.product_id)) {
            fetchVariants();
            queryClient.invalidateQueries({ queryKey: ["bundles-public"] });
          }
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "products" },
        (payload) => {
          const row: any = payload.new;
          if (row?.id && productIds.includes(row.id)) {
            queryClient.invalidateQueries({ queryKey: ["bundles-public"] });
          }
        },
      )
      .subscribe();
    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [variantProductIds.join("|"), bundle.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const getSelectedVariant = (it: BundleRow["items"][number]): VariantOpt | null => {
    if (!it.product?.has_variants) return null;
    const vid = selected[it.id];
    if (!vid) return null;
    return variantsByProduct[it.product_id]?.find((v) => v.id === vid) || null;
  };

  // Collage uses up to 9 images; each respects the selected variant's image
  const collageImages = items
    .slice(0, 9)
    .map((it) => itemImageFromVariant(it, getSelectedVariant(it)))
    .filter(Boolean);
  const mosaicImages = collageImages.slice(0, 4);
  const collageLayout = (bundle.collage_layout as CollageLayout) || "auto";

  // Items still requiring a variant choice
  const missingChoices = items.filter(
    (it) => it.product?.has_variants && !selected[it.id],
  );

  // ----- Stock evaluation per item -----
  // For items WITHOUT variants  -> use product.stock
  // For items WITH variants     -> if a variant is selected, use its stock_quantity & is_available
  //                                if no variant selected yet, use the BEST available variant stock
  const itemStockInfo = (it: BundleRow["items"][number]) => {
    const required = it.is_required !== false;
    const needed = it.quantity || 1;
    if (it.product?.has_variants) {
      const pool = variantsByProduct[it.product_id];
      // Variants not yet loaded — assume OK to avoid a flash of "out of stock"
      if (!pool) return { loaded: false, available: true, stock: Infinity, needed, required };
      const chosen = getSelectedVariant(it);
      if (chosen) {
        const ok = chosen.is_available !== false && chosen.stock_quantity >= needed;
        return {
          loaded: true,
          available: ok,
          stock: chosen.stock_quantity,
          needed,
          required,
        };
      }
      const best = pool.reduce(
        (m, v) => (v.is_available !== false && v.stock_quantity > m ? v.stock_quantity : m),
        0,
      );
      return { loaded: true, available: best >= needed, stock: best, needed, required };
    }
    const stock = it.product?.stock ?? 0;
    return { loaded: true, available: stock >= needed, stock, needed, required };
  };

  const stockBlockers = items
    .map((it) => ({ it, info: itemStockInfo(it) }))
    .filter(({ info }) => info.loaded && info.required && !info.available);

  // Auto-exit focus mode once all targeted items have a chosen variant in stock
  useEffect(() => {
    if (!variantFocusIds || variantFocusIds.length === 0) return;
    const stillBlocked = variantFocusIds.some((id) => {
      const it = items.find((x) => x.id === id);
      if (!it) return false;
      const needsChoice = it.product?.has_variants && !selected[it.id];
      const info = itemStockInfo(it);
      return needsChoice || (info.loaded && info.required && !info.available);
    });
    if (!stillBlocked) {
      setVariantFocusIds(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, variantsByProduct, variantFocusIds]);

  const variantStock = (productId: string, variantId: string) =>
    variantsByProduct[productId]?.find((v) => v.id === variantId);

  // Helpers: is a given size/color available for the current product?
  const isSizeAvailable = (productId: string, size: string, currentColor: string | null) => {
    const pool = variantsByProduct[productId] || [];
    return pool.some(
      (v) =>
        v.size === size &&
        (currentColor == null || v.color === currentColor) &&
        v.is_available !== false &&
        v.stock_quantity > 0,
    );
  };
  const isColorAvailable = (productId: string, color: string, currentSize: string | null) => {
    const pool = variantsByProduct[productId] || [];
    return pool.some(
      (v) =>
        v.color === color &&
        (currentSize == null || v.size === currentSize) &&
        v.is_available !== false &&
        v.stock_quantity > 0,
    );
  };

  const handleAdd = () => {
    if (missingChoices.length > 0) {
      setExpanded(true);
      toast.error(
        `Sélectionnez une variante pour : ${missingChoices
          .map((it) => it.product?.name || "article")
          .join(", ")}`,
      );
      return;
    }

    if (stockBlockers.length > 0) {
      setExpanded(true);
      toast.error(
        `Indisponible : ${stockBlockers
          .map(({ it }) => it.product?.name || "article")
          .join(", ")}`,
      );
      return;
    }

    addToCart(
      // synthetic "product" for Cart compatibility
      {
        id: `bundle-${bundle.id}`,
        name: bundle.name,
        price: bundle.price,
        original_price: original,
        sale_price: null,
        discount_percent: discountPct || null,
        categoryId: "",
        subcategoryId: "",
        description: bundle.description || "",
        image: bundle.cover_image || mosaicImages[0] || "",
        stock: 99,
        has_variants: false,
        parcel_size: "large",
      } as any,
      undefined,
      {
        id: bundle.id,
        name: bundle.name,
        cover_image: bundle.cover_image || mosaicImages[0] || null,
        price: bundle.price,
        original_price: original,
        sub_items: items.map((it) => {
          const chosen = getSelectedVariant(it);
          return {
            product_id: it.product_id,
            product_name: it.product?.name || "",
            product_image: itemImageFromVariant(it, chosen),
            variant_id: chosen?.id ?? it.variant_id ?? null,
            variant_label: variantLabel(chosen) ?? variantLabel(it.variant),
            quantity: it.quantity,
          };
        }),
      },
    );
    trackLead(bundle.name);
    toast.success(`Trousseau « ${bundle.name} » ajouté au panier`);
  };

  // Distinct sizes / colors derived from a product's variant pool
  const getSizes = (productId: string) =>
    Array.from(
      new Set(
        (variantsByProduct[productId] || [])
          .map((v) => v.size)
          .filter((s): s is string => !!s),
      ),
    );
  const getColors = (productId: string) => {
    const list = variantsByProduct[productId] || [];
    const seen = new Set<string>();
    const out: { color: string; color_hex: string | null }[] = [];
    list.forEach((v) => {
      if (v.color && !seen.has(v.color)) {
        seen.add(v.color);
        out.push({ color: v.color, color_hex: v.color_hex });
      }
    });
    return out;
  };

  // Pick a variant id by partial match (size/color) within a product's variants
  const pickVariantBy = (
    productId: string,
    patch: { size?: string; color?: string },
  ) => {
    const list = variantsByProduct[productId] || [];
    // try exact match on whatever's currently selected for the other attribute
    const current = list.find((v) => v.id === selected[`__tmp__`]);
    void current;
    // best match: prefer one matching all provided fields
    const match =
      list.find(
        (v) =>
          (patch.size === undefined || v.size === patch.size) &&
          (patch.color === undefined || v.color === patch.color) &&
          v.is_available !== false,
      ) || list.find((v) => v.is_available !== false);
    return match?.id || null;
  };

  return (
    <article className="bg-white flex flex-col">
      {/* Cover area — kept as a "field" too with rounded border */}
      <div className="relative mx-3 mt-3 rounded-2xl overflow-hidden border border-[#cfcfcf]">
        <div className="relative w-full aspect-[4/3] bg-[#f5f5f5]">
        {hasCover ? (
          <img
            src={bundle.cover_image!}
            alt={bundle.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <BundleCollage
            images={collageImages}
            layout={collageLayout}
            aspectClass="aspect-[4/3]"
          />
        )}

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          <span className="inline-flex items-center gap-1 bg-[#4a7fa5] text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow">
            <Sparkles size={10} /> Trousseau
          </span>
          {discountPct > 0 && (
            <span className="bg-[#FFD700] text-[#0F1111] text-[10px] font-bold px-2 py-0.5 rounded-full shadow">
              -{discountPct}%
            </span>
          )}
        </div>

        <span className="absolute top-2 right-2 bg-black/55 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
          {items.length} article{items.length > 1 ? "s" : ""}
        </span>
        </div>
      </div>

      {/* Body — column of outlined "field boxes" with floating labels */}
      <div className="p-3 flex-1 flex flex-col gap-3">
        {/* Contenu du trousseau (toggle) — sans encadré */}
        <div>
          {variantFocusIds && variantFocusIds.length > 0 && (
            <div className="mb-2 flex items-center justify-between gap-2 bg-[#fff4e0] border border-[#fde2b3] rounded-xl px-3 py-2">
              <p className="text-[12.5px] font-semibold text-[#92400e] leading-snug">
                Sélectionnez les variantes manquantes ({variantFocusIds.length})
              </p>
              <button
                type="button"
                onClick={() => setVariantFocusIds(null)}
                className="text-[12px] font-bold text-[#4a7fa5] underline whitespace-nowrap"
              >
                Tout voir
              </button>
            </div>
          )}
          {/* Expanded list with per-item variant selectors */}
          {items.length > 0 && (
            <ul className="mt-2 flex gap-2.5 overflow-x-auto no-scrollbar pb-1 snap-x">
              {(variantFocusIds && variantFocusIds.length > 0
                ? items.filter((it) => variantFocusIds.includes(it.id))
                : items
              ).map((it) => {
                const chosen = getSelectedVariant(it);
                const img = itemImageFromVariant(it, chosen);
                const sizes = it.product?.has_variants ? getSizes(it.product_id) : [];
                const colors = it.product?.has_variants ? getColors(it.product_id) : [];
                const currentSize = chosen?.size ?? null;
                const currentColor = chosen?.color ?? null;
                const needsChoice = it.product?.has_variants && !selected[it.id];
                const sInfo = itemStockInfo(it);
                const oos = sInfo.loaded && !sInfo.available;
                const lowStock =
                  sInfo.loaded && sInfo.available && sInfo.stock !== Infinity && sInfo.stock <= sInfo.needed + 2;

                return (
                  <li
                    key={it.id}
                    ref={(el) => {
                      itemRefs.set(it.id, el);
                    }}
                    className={`shrink-0 snap-start w-[140px] bg-[#fafafa] rounded-xl p-2 border flex flex-col transition-all duration-300 ${
                      highlightedItemId === it.id
                        ? "ring-2 ring-[#c42525] ring-offset-2 scale-[1.02]"
                        : ""
                    } ${
                      oos
                        ? "border-[#c42525]/60"
                        : needsChoice
                        ? "border-[#c42525]/40"
                        : "border-[#eee]"
                    }`}
                  >
                    {/* Image on top */}
                    <div className={`relative w-full aspect-square rounded-lg bg-[#f0f0f0] overflow-hidden border ${oos ? "border-[#c42525]/40" : "border-[#e6e6e6]"}`}>
                        {img ? (
                          <img
                            src={img}
                            alt={it.product?.name || ""}
                            className={`w-full h-full object-cover ${oos ? "opacity-40 grayscale" : ""}`}
                            loading="lazy"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package size={22} className="text-muted-foreground" />
                          </div>
                        )}
                        {it.quantity > 1 && (
                          <span className="absolute -top-1 -right-1 bg-[#4a7fa5] text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">
                            ×{it.quantity}
                          </span>
                        )}
                        {oos && (
                          <span className="absolute inset-0 flex items-center justify-center">
                            <Ban size={24} className="text-[#c42525]" strokeWidth={2.5} />
                          </span>
                        )}
                    </div>
                    {/* Info below image */}
                    <div className="mt-2 min-w-0">
                        <p className="text-[12.5px] font-semibold text-[#222] line-clamp-2">
                          {it.product?.name || "Article"}
                        </p>
                        {chosen ? (
                          <p className="text-[11px] text-[#1a8917] font-semibold mt-0.5 line-clamp-2">
                            {variantLabel(chosen) || "Variante choisie"}
                          </p>
                        ) : it.product?.has_variants ? (
                          <p className="text-[11px] text-[#c42525] font-semibold mt-0.5">
                            Choisissez une variante ↓
                          </p>
                        ) : (
                          <p className="text-[11px] text-[#888] mt-0.5">Standard</p>
                        )}
                        {/* Stock line */}
                        {sInfo.loaded && (
                          oos ? (
                            <span className="mt-1 inline-flex items-center gap-1 bg-[#fdecec] text-[#c42525] text-[10.5px] font-bold rounded-full px-2 py-0.5">
                              <Ban size={11} strokeWidth={2.5} />
                              Rupture
                            </span>
                          ) : lowStock ? (
                            <span className="mt-1 inline-flex items-center gap-1 bg-[#fff4e0] text-[#d97706] text-[10.5px] font-bold rounded-full px-2 py-0.5">
                              Plus que {sInfo.stock}
                            </span>
                          ) : (
                            <span className="mt-1 inline-flex items-center gap-1 bg-[#e7f6ea] text-[#1a8917] text-[10.5px] font-bold rounded-full px-2 py-0.5">
                              <Check size={11} strokeWidth={2.5} />
                              En stock
                            </span>
                          )
                        )}
                    </div>

                    {/* Variant pickers (size/color) */}
                    {it.product?.has_variants && (
                      <div className="mt-2 space-y-1.5">
                        {sizes.length > 0 && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10.5px] uppercase tracking-wide text-[#888] font-bold">
                              Taille :
                            </span>
                            {sizes.map((s) => {
                              const active = currentSize === s;
                              const avail = isSizeAvailable(it.product_id, s, currentColor);
                              return (
                                <button
                                  key={s}
                                  type="button"
                                  disabled={!avail}
                                  onClick={() => {
                                    const vid = pickVariantBy(it.product_id, {
                                      size: s,
                                      color: currentColor || undefined,
                                    });
                                    if (vid)
                                      setSelected((m) => ({ ...m, [it.id]: vid }));
                                  }}
                                  title={!avail ? "Indisponible" : undefined}
                                  className={`text-[11px] font-semibold rounded-full px-2 py-0.5 border transition-colors ${
                                    active
                                      ? "bg-[#4a7fa5] text-white border-[#4a7fa5]"
                                      : avail
                                      ? "bg-white text-[#333] border-[#ddd] hover:border-[#4a7fa5]"
                                      : "bg-[#f5f5f5] text-[#bbb] border-[#eee] line-through cursor-not-allowed"
                                  }`}
                                >
                                  {s}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {colors.length > 0 && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10.5px] uppercase tracking-wide text-[#888] font-bold">
                              Couleur :
                            </span>
                            {colors.map((c) => {
                              const active = currentColor === c.color;
                              const avail = isColorAvailable(it.product_id, c.color, currentSize);
                              return (
                                <button
                                  key={c.color}
                                  type="button"
                                  disabled={!avail}
                                  onClick={() => {
                                    const vid = pickVariantBy(it.product_id, {
                                      color: c.color,
                                      size: currentSize || undefined,
                                    });
                                    if (vid)
                                      setSelected((m) => ({ ...m, [it.id]: vid }));
                                  }}
                                  title={!avail ? `${c.color} – indisponible` : c.color}
                                  className={`inline-flex items-center gap-1 text-[11px] font-semibold rounded-full pl-1 pr-2 py-0.5 border transition-colors ${
                                    active
                                      ? "bg-[#4a7fa5] text-white border-[#4a7fa5]"
                                      : avail
                                      ? "bg-white text-[#333] border-[#ddd] hover:border-[#4a7fa5]"
                                      : "bg-[#f5f5f5] text-[#bbb] border-[#eee] line-through cursor-not-allowed"
                                  }`}
                                >
                                  {c.color_hex && (
                                    <span
                                      className={`w-3.5 h-3.5 rounded-full border border-white shadow-sm ${!avail ? "opacity-50" : ""}`}
                                      style={{ backgroundColor: c.color_hex }}
                                    />
                                  )}
                                  {c.color}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Bloc engagement (style AliExpress) */}
        <div className="rounded-2xl bg-white border border-[#e5e7eb] overflow-hidden">
          {/* En-tête : badge taille du colis + étiquette livraison animée */}
          <div
            className="flex items-center gap-2 px-3.5 pt-3 pb-2"
            style={{
              background:
                "linear-gradient(180deg, #f3fdf3 0%, #ffffff 100%)",
            }}
          >
            {(() => {
              const largeItems = items.filter((it) =>
                isLargeProduct(it.product as any, largeCategoryIds ?? []),
              );
              const isLarge = largeItems.length > 0;
              const parcelLabel = isLarge ? "Gros colis" : "Petit colis";
              const freeShipping = bundle.price >= 50000;
              const reasonItems = largeItems
                .map((it) => it.product?.name)
                .filter(Boolean) as string[];
              const reasonText = isLarge
                ? reasonItems.length === 0
                  ? "Au moins un article est volumineux."
                  : `À cause de : ${reasonItems.slice(0, 2).join(", ")}${
                      reasonItems.length > 2 ? `, +${reasonItems.length - 2}` : ""
                    }`
                : "Tous les articles sont de petite taille.";
              return (
                <>
                  <TooltipProvider delayDuration={150}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          aria-label={`${parcelLabel}. ${reasonText}`}
                          className={`inline-flex items-center gap-1 text-white text-[12px] font-extrabold rounded-md px-2 py-0.5 leading-none cursor-help ${
                            isLarge ? "bg-[#4a7fa5]" : "bg-[#1a8917]"
                          }`}
                        >
                          <Package size={12} strokeWidth={2.5} />
                          {parcelLabel}
                          <Info size={11} strokeWidth={2.5} className="opacity-90" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="max-w-[260px] text-[12px] leading-snug">
                        <p className="font-bold mb-1">{parcelLabel}</p>
                        <p>{reasonText}</p>
                        {isLarge && reasonItems.length > 2 && (
                          <ul className="list-disc pl-4 mt-1 space-y-0.5">
                            {reasonItems.slice(2).map((n) => (
                              <li key={n}>{n}</li>
                            ))}
                          </ul>
                        )}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <span
                    className={`inline-flex items-center gap-1 text-[13px] font-extrabold rounded-full px-2.5 py-1 leading-none ${
                      freeShipping
                        ? "bg-[#e7f6ea] text-[#1a8917] animate-pulse"
                        : "bg-[#fff4e0] text-[#d97706] animate-pulse"
                    }`}
                    style={{ animationDuration: "1.6s" }}
                  >
                    <Truck size={14} strokeWidth={2.5} />
                    {freeShipping ? "Livraison gratuite" : "Livraison payante"}
                  </span>
                </>
              );
            })()}
          </div>

          <div className="px-3.5">
            {/* Nom du trousseau (affichage simple, sans étiquette ni icône) */}
            <div className="py-3 border-b border-[#eef0f2]">
              <p className="text-[15px] font-bold text-[#0F1111] leading-snug">
                {bundle.name}
              </p>
            </div>

            {/* Prix du trousseau (affichage simple, sans étiquette ni icône) */}
            <div className="py-3 border-b border-[#eef0f2]">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-[#c42525] font-extrabold text-[16px] tabular-nums">
                  {formatPrice(bundle.price)}
                </span>
                {savings > 0 && (
                  <>
                    <span className="text-[#888] text-[13px] line-through tabular-nums">
                      {formatPrice(original)}
                    </span>
                    <span className="text-[12px] font-bold text-[#1a8917]">
                      −{discountPct}%
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Ligne : Disponibilité */}
            <button
              type="button"
              aria-label={
                stockBlockers.length > 0
                  ? `Disponibilité : indisponible, ${stockBlockers.length} article${stockBlockers.length > 1 ? "s" : ""} en rupture. Voir les articles concernés`
                  : missingChoices.length > 0
                    ? `Disponibilité : ${missingChoices.length} variante${missingChoices.length > 1 ? "s" : ""} à choisir. Ouvrir la sélection`
                    : "Disponibilité : en stock. Ajouter le trousseau au panier"
              }
              onClick={handleAvailabilityClick}
              className="w-full text-left flex items-start gap-3 py-3 border-b border-[#eef0f2] hover:bg-[#f9fafb] active:bg-[#f3f4f6] transition-colors -mx-3.5 px-3.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4a7fa5] focus-visible:ring-offset-2 focus-visible:rounded-md"
            >
              <PackageCheck size={22} className="text-[#1a8917] shrink-0 mt-0.5" strokeWidth={2} />
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-bold text-[#0F1111] leading-tight">
                  Disponibilité
                </p>
                <div className="mt-1">
                  {stockBlockers.length > 0 ? (
                    <span className="inline-flex items-center gap-1 bg-[#fdecec] text-[#c42525] text-[12.5px] font-bold rounded-full px-2.5 py-0.5">
                      <Ban size={12} strokeWidth={2.5} />
                      Indisponible — Rupture ({stockBlockers.length})
                    </span>
                  ) : missingChoices.length > 0 ? (
                    <span className="inline-flex items-center gap-1 bg-[#fff4e0] text-[#d97706] text-[12.5px] font-bold rounded-full px-2.5 py-0.5">
                      <AlertCircle size={12} strokeWidth={2.5} />
                      {missingChoices.length} variante{missingChoices.length > 1 ? "s" : ""} à choisir
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 bg-[#e7f6ea] text-[#1a8917] text-[12.5px] font-bold rounded-full px-2.5 py-0.5">
                      <Check size={12} strokeWidth={2.5} />
                      En stock — Ajouter le trousseau
                    </span>
                  )}
                </div>
              </div>
              <ChevronRight size={20} className="text-[#9ca3af] shrink-0 mt-1" />
            </button>

            {/* Ligne 2 : Description */}
            {bundle.description && (
              <button
                type="button"
                aria-label="Ouvrir la description du trousseau"
                onClick={() => setOpenPanel("description")}
                className="w-full text-left flex items-start gap-3 py-3 border-b border-[#eef0f2] hover:bg-[#f9fafb] active:bg-[#f3f4f6] transition-colors -mx-3.5 px-3.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4a7fa5] focus-visible:ring-offset-2 focus-visible:rounded-md"
              >
                <FileText size={22} className="text-[#1a8917] shrink-0 mt-0.5" strokeWidth={2} />
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-bold text-[#0F1111] leading-tight">
                    Description
                  </p>
                  <p className="text-[13px] text-[#6b7280] mt-0.5 leading-snug line-clamp-2">
                    {bundle.description}
                  </p>
                </div>
                <ChevronRight size={20} className="text-[#9ca3af] shrink-0 mt-1" />
              </button>
            )}

            {/* Ligne : Mode de paiement */}
            <button
              type="button"
              aria-label="Voir les modes de paiement"
              onClick={() => setOpenPanel("securite")}
              className="w-full text-left flex items-start gap-3 py-3 border-b border-[#eef0f2] hover:bg-[#f9fafb] active:bg-[#f3f4f6] transition-colors -mx-3.5 px-3.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4a7fa5] focus-visible:ring-offset-2 focus-visible:rounded-md"
            >
              <CreditCard size={22} className="text-[#1a8917] shrink-0 mt-0.5" strokeWidth={2} />
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-bold text-[#0F1111] leading-tight">
                  Mode de paiement
                </p>
              </div>
              <ChevronRight size={20} className="text-[#9ca3af] shrink-0 mt-1" />
            </button>

            {/* Ligne : Politique de retour */}
            <button
              type="button"
              aria-label="Ouvrir la politique de retour et de remboursement"
              onClick={() => setOpenPanel("retours")}
              className="w-full text-left flex items-start gap-3 py-3 border-b border-[#eef0f2] hover:bg-[#f9fafb] active:bg-[#f3f4f6] transition-colors -mx-3.5 px-3.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4a7fa5] focus-visible:ring-offset-2 focus-visible:rounded-md"
            >
              <RotateCcw size={22} className="text-[#1a8917] shrink-0 mt-0.5" strokeWidth={2} />
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-bold text-[#0F1111] leading-tight">
                  Politique de retour et de remboursement
                </p>
              </div>
              <ChevronRight size={20} className="text-[#9ca3af] shrink-0 mt-1" />
            </button>

            {/* Ligne : Avis et commentaires */}
            <button
              type="button"
              aria-label="Voir les avis et commentaires"
              onClick={() => setOpenPanel("commentaires")}
              className="w-full text-left flex items-start gap-3 py-3 hover:bg-[#f9fafb] active:bg-[#f3f4f6] transition-colors -mx-3.5 px-3.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4a7fa5] focus-visible:ring-offset-2 focus-visible:rounded-md"
            >
              <Star size={22} className="text-[#1a8917] shrink-0 mt-0.5" strokeWidth={2} />
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-bold text-[#0F1111] leading-tight">
                  Avis et commentaires
                  {bundleReviews && bundleReviews.length > 0 && (
                    <span className="ml-2 text-[12px] text-[#6b7280] font-semibold">
                      ({bundleReviews.length})
                    </span>
                  )}
                </p>
              </div>
              <ChevronRight size={20} className="text-[#9ca3af] shrink-0 mt-1" />
            </button>
          </div>
        </div>


        {/* CTA */}
        {(() => {
          const blocked = stockBlockers.length > 0;
          if (blocked) {
            return (
              <button
                type="button"
                disabled
                className="mt-1 w-full inline-flex items-center justify-center gap-1.5 rounded-full py-3 text-[15px] font-bold text-[#0F1111] cursor-not-allowed opacity-80"
                style={{ backgroundColor: "#FFD700" }}
                title="Au moins un article est indisponible"
              >
                <Ban size={16} strokeWidth={2.5} />
                Indisponible
              </button>
            );
          }
          return (
            <button
              onClick={handleAdd}
              className="mt-1 w-full inline-flex items-center justify-center gap-1.5 rounded-full py-3 text-[15px] font-bold text-[#0F1111] active:scale-[0.98] transition-transform"
              style={{ backgroundColor: "#FFD700" }}
            >
              <Plus size={16} strokeWidth={2.5} />
              Ajouter le trousseau
            </button>
          );
        })()}
      </div>

      <BundleInfoPanel
        openPanel={openPanel}
        onClose={() => setOpenPanel(null)}
        bundleId={bundle.id}
        bundleName={bundle.name}
        bundleDescription={bundle.description}
      />
    </article>
  );
};

export default BundleCard;