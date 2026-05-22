import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  Pencil,
  Save,
  X,
  Check,
  Image as ImageIcon,
  Search,
  GripVertical,
  Package,
  Layers,
  Tag,
  Eye,
  EyeOff,
  LayoutGrid,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAdminBundles, useBundleCategories, type BundleRow, type BundleItemRow, computeBundleSum } from "@/hooks/useBundles";
import { useProducts, formatPrice } from "@/hooks/useProducts";
import { useQueryClient } from "@tanstack/react-query";
import BundleCard from "@/components/BundleCard";
import BaboomSearchBar from "@/components/BaboomSearchBar";
import BundleCollage, { COLLAGE_LAYOUTS, type CollageLayout } from "@/components/BundleCollage";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60) || `bundle-${Date.now()}`;

type DraftItem = {
  product_id: string;
  variant_id: string | null;
  quantity: number;
  is_required: boolean;
};

type DraftBundle = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  cover_image: string | null;
  price: number;
  original_price: number | null;
  is_active: boolean;
  is_customizable: boolean;
  collage_layout: CollageLayout;
  bundle_category_id: string | null;
  parcel_size: "small" | "large" | "very_large";
  items: DraftItem[];
};

const emptyDraft = (): DraftBundle => ({
  name: "",
  slug: "",
  description: "",
  cover_image: null,
  price: 0,
  original_price: null,
  is_active: true,
  is_customizable: false,
  collage_layout: "auto",
  bundle_category_id: null,
  parcel_size: "small",
  items: [],
});

const PARCEL_SIZE_LABELS: Record<string, string> = {
  small: "Petit colis",
  large: "Grand colis",
  very_large: "Très grand colis",
};

const AdminBundles = () => {
  const qc = useQueryClient();
  const { data: bundles, isLoading } = useAdminBundles();
  const { data: products } = useProducts();
  const { data: bundleCategories } = useBundleCategories(false);
  const [showCatManager, setShowCatManager] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  const [editing, setEditing] = useState<DraftBundle | null>(null);
  const [variantsCache, setVariantsCache] = useState<Record<string, any[]>>({});
  const [productSearch, setProductSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  // Load variants for any product currently in draft items
  useEffect(() => {
    if (!editing) return;
    const need = editing.items
      .map((i) => i.product_id)
      .filter((pid) => pid && !variantsCache[pid]);
    if (need.length === 0) return;
    (async () => {
      const { data, error } = await supabase
        .from("product_variants")
        .select("id, product_id, size, color, color_hex, gender, image_url, stock_quantity, is_available")
        .in("product_id", need);
      if (error) return;
      const grouped: Record<string, any[]> = {};
      (data || []).forEach((v) => {
        grouped[v.product_id] = grouped[v.product_id] || [];
        grouped[v.product_id].push(v);
      });
      setVariantsCache((prev) => ({ ...prev, ...grouped }));
    })();
  }, [editing, variantsCache]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    const list = (products || []).filter((p) => p.is_active);
    if (!q) return list.slice(0, 30);
    return list.filter((p) => (p.name || "").toLowerCase().includes(q)).slice(0, 30);
  }, [products, productSearch]);

  const computedSum = useMemo(() => {
    if (!editing) return 0;
    return editing.items.reduce((acc, it) => {
      const p = (products || []).find((x) => x.id === it.product_id);
      if (!p) return acc;
      const v = variantsCache[it.product_id]?.find((vv) => vv.id === it.variant_id);
      const variantPrice = (v && (v.sale_price_override ?? v.price_override)) || null;
      const productPrice = p.sale_price ?? p.price;
      const unit = variantPrice ?? productPrice;
      return acc + unit * (it.quantity || 1);
    }, 0);
  }, [editing, products, variantsCache]);

  // Build a synthetic BundleRow from the current draft for live preview
  const previewBundle: BundleRow | null = useMemo(() => {
    if (!editing) return null;
    const items: BundleItemRow[] = editing.items.map((it, idx) => {
      const p = (products || []).find((x) => x.id === it.product_id);
      const v = variantsCache[it.product_id]?.find((vv) => vv.id === it.variant_id) || null;
      return {
        id: `draft-${idx}`,
        bundle_id: editing.id || "draft",
        product_id: it.product_id,
        variant_id: it.variant_id,
        quantity: it.quantity,
        sort_order: idx,
        is_required: it.is_required,
        product: p
          ? {
              id: p.id,
              name: p.name,
              price: p.price,
              sale_price: p.sale_price ?? null,
              images: p.images ?? null,
              stock: p.stock ?? 0,
              has_variants: !!p.has_variants,
              description: p.description ?? null,
              category_id: (p as any).category_id ?? null,
              subcategory_id: (p as any).subcategory_id ?? null,
            }
          : null,
        variant: v
          ? {
              id: v.id,
              size: v.size ?? null,
              color: v.color ?? null,
              color_hex: v.color_hex ?? null,
              gender: v.gender ?? null,
              price_override: v.price_override ?? null,
              sale_price_override: v.sale_price_override ?? null,
              image_url: v.image_url ?? null,
              stock_quantity: v.stock_quantity ?? 0,
            }
          : null,
      } as BundleItemRow;
    });
    return {
      id: editing.id || "draft",
      name: editing.name || "Nouveau trousseau",
      slug: editing.slug || "draft",
      description: editing.description || "",
      cover_image: editing.cover_image,
      price: editing.price || 0,
      original_price: editing.original_price ?? computedSum,
      is_active: editing.is_active,
      is_customizable: editing.is_customizable,
      sort_order: 0,
      tags: null,
      collage_layout: editing.collage_layout || "auto",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      items,
    };
  }, [editing, products, variantsCache, computedSum]);

  const startCreate = () => setEditing(emptyDraft());

  const startEdit = (b: BundleRow) => {
    setEditing({
      id: b.id,
      name: b.name,
      slug: b.slug,
      description: b.description || "",
      cover_image: b.cover_image,
      price: b.price,
      original_price: b.original_price,
      is_active: b.is_active,
      is_customizable: b.is_customizable,
      collage_layout: ((b.collage_layout as CollageLayout) || "auto"),
      bundle_category_id: (b as any).bundle_category_id ?? null,
      parcel_size: ((b as any).parcel_size as DraftBundle["parcel_size"]) || "small",
      items: [...(b.items || [])]
        .sort((a, c) => (a.sort_order ?? 0) - (c.sort_order ?? 0))
        .map((it) => ({
          product_id: it.product_id,
          variant_id: it.variant_id,
          quantity: it.quantity,
          is_required: it.is_required,
        })),
    });
  };

  const handleUploadCover = async (file: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `bundles/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from("product-images").upload(path, file, { upsert: false });
      if (error) throw error;
      const { data } = supabase.storage.from("product-images").getPublicUrl(path);
      setEditing((d) => (d ? { ...d, cover_image: data.publicUrl } : d));
      toast.success("Image téléversée");
    } catch (e: any) {
      toast.error(e.message || "Erreur d'upload");
    } finally {
      setUploading(false);
    }
  };

  const addItem = (productId: string) => {
    setEditing((d) =>
      d
        ? {
            ...d,
            items: [...d.items, { product_id: productId, variant_id: null, quantity: 1, is_required: true }],
          }
        : d,
    );
  };

  const removeItem = (idx: number) => {
    setEditing((d) =>
      d ? { ...d, items: d.items.filter((_, i) => i !== idx) } : d,
    );
  };

  const updateItem = (idx: number, patch: Partial<DraftItem>) => {
    setEditing((d) =>
      d
        ? {
            ...d,
            items: d.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
          }
        : d,
    );
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    setEditing((d) => {
      if (!d) return d;
      const next = [...d.items];
      const j = idx + dir;
      if (j < 0 || j >= next.length) return d;
      [next[idx], next[j]] = [next[j], next[idx]];
      return { ...d, items: next };
    });
  };

  const reorderItems = (from: number, to: number) => {
    setEditing((d) => {
      if (!d) return d;
      if (from === to || from < 0 || to < 0 || from >= d.items.length || to >= d.items.length) return d;
      const next = [...d.items];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return { ...d, items: next };
    });
  };

  const save = async () => {
    if (!editing) return;
    if (!editing.name.trim()) {
      toast.error("Nom requis");
      return;
    }
    if (editing.items.length === 0) {
      toast.error("Ajoutez au moins un article au trousseau");
      return;
    }
    if (!editing.price || editing.price <= 0) {
      toast.error("Définissez un prix de vente du trousseau");
      return;
    }
    setSaving(true);
    try {
      const slug = editing.slug?.trim() || slugify(editing.name);
      const payload = {
        name: editing.name.trim(),
        slug,
        description: editing.description || "",
        cover_image: editing.cover_image,
        price: editing.price,
        original_price: editing.original_price ?? computedSum,
        is_active: editing.is_active,
        is_customizable: editing.is_customizable,
        collage_layout: editing.collage_layout || "auto",
        bundle_category_id: editing.bundle_category_id,
        parcel_size: (editing.parcel_size || "small") as any,
      } as any;

      let bundleId = editing.id;
      if (bundleId) {
        const { error } = await supabase.from("bundles").update(payload).eq("id", bundleId);
        if (error) throw error;
        // Replace items
        const { error: delErr } = await supabase.from("bundle_items").delete().eq("bundle_id", bundleId);
        if (delErr) throw delErr;
      } else {
        const { data, error } = await supabase.from("bundles").insert(payload).select("id").single();
        if (error) throw error;
        bundleId = data.id as string;
      }

      const itemsRows = editing.items.map((it, i) => ({
        bundle_id: bundleId!,
        product_id: it.product_id,
        variant_id: it.variant_id,
        quantity: it.quantity,
        sort_order: i,
        is_required: it.is_required,
      }));
      if (itemsRows.length > 0) {
        const { error } = await supabase.from("bundle_items").insert(itemsRows);
        if (error) throw error;
      }

      // Vérification: relire les items depuis la BDD et comparer l'ordre
      const expectedOrder = editing.items.map(
        (it) => `${it.product_id}::${it.variant_id ?? ""}`,
      );
      const { data: reloaded, error: reloadErr } = await supabase
        .from("bundle_items")
        .select("product_id, variant_id, sort_order")
        .eq("bundle_id", bundleId!)
        .order("sort_order", { ascending: true });
      if (reloadErr) {
        toast.warning("Enregistré, mais vérification de l'ordre impossible");
      } else {
        const reloadedOrder = (reloaded || []).map(
          (r: any) => `${r.product_id}::${r.variant_id ?? ""}`,
        );
        const same =
          reloadedOrder.length === expectedOrder.length &&
          reloadedOrder.every((k, i) => k === expectedOrder[i]);
        if (same) {
          toast.success(
            `Trousseau enregistré ✓ Ordre du collage vérifié (${reloadedOrder.length} photos)`,
          );
        } else {
          toast.error(
            "Enregistré, mais l'ordre rechargé diffère de l'ordre soumis !",
          );
          console.warn("[BundleSave] Ordre attendu:", expectedOrder);
          console.warn("[BundleSave] Ordre rechargé:", reloadedOrder);
        }
      }

      setEditing(null);
      qc.invalidateQueries({ queryKey: ["bundles-admin"] });
      qc.invalidateQueries({ queryKey: ["bundles-public"] });
    } catch (e: any) {
      toast.error(e.message || "Erreur d'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Supprimer ce trousseau ?")) return;
    const { error } = await supabase.from("bundles").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Trousseau supprimé");
    qc.invalidateQueries({ queryKey: ["bundles-admin"] });
    qc.invalidateQueries({ queryKey: ["bundles-public"] });
  };

  const toggleActive = async (b: BundleRow) => {
    const { error } = await supabase.from("bundles").update({ is_active: !b.is_active }).eq("id", b.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    qc.invalidateQueries({ queryKey: ["bundles-admin"] });
    qc.invalidateQueries({ queryKey: ["bundles-public"] });
  };

  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[18px] font-bold text-[#222] flex items-center gap-2">
            <Layers size={18} className="text-[#4a7fa5]" />
            Trousseaux (bundles)
          </h2>
          <p className="text-[13px] text-[#666]">Composez plusieurs articles dans une seule offre.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCatManager((v) => !v)}
            className="bg-white border border-[#4a7fa5]/40 text-[#4a7fa5] rounded-full px-3 py-2 text-[12px] font-semibold inline-flex items-center gap-1.5"
          >
            <Tag size={14} /> Catégories
          </button>
          <button
            onClick={startCreate}
            className="bg-[#4a7fa5] text-white rounded-full px-4 py-2 text-[13px] font-semibold inline-flex items-center gap-1.5"
          >
            <Plus size={16} /> Nouveau trousseau
          </button>
        </div>
      </div>

      {showCatManager && (
        <div className="bg-white border border-[#eee] rounded-2xl p-3 space-y-2">
          <div className="flex items-center gap-2">
            <Tag size={14} className="text-[#4a7fa5]" />
            <h3 className="text-[14px] font-bold text-[#222]">Catégories de la page Trousseaux</h3>
          </div>
          <p className="text-[12px] text-[#666]">
            Chaque catégorie apparaît comme un onglet dans le header et comme une section sur la page <span className="font-mono">/trousseau</span>.
          </p>
          <ul className="divide-y divide-[#eee]">
            {(bundleCategories ?? []).map((c) => (
              <li key={c.id} className="flex items-center gap-2 py-2">
                <input
                  defaultValue={c.name}
                  onBlur={async (e) => {
                    const v = e.target.value.trim();
                    if (!v || v === c.name) return;
                    const { error } = await supabase
                      .from("bundle_categories" as any)
                      .update({ name: v })
                      .eq("id", c.id);
                    if (error) toast.error(error.message);
                    else { toast.success("Catégorie renommée"); qc.invalidateQueries({ queryKey: ["bundle-categories"] }); }
                  }}
                  className="flex-1 border border-[#ddd] rounded-lg px-2 py-1 text-[13px]"
                />
                <button
                  onClick={async () => {
                    const { error } = await supabase
                      .from("bundle_categories" as any)
                      .update({ is_active: !c.is_active })
                      .eq("id", c.id);
                    if (error) toast.error(error.message);
                    else qc.invalidateQueries({ queryKey: ["bundle-categories"] });
                  }}
                  className={`text-[11px] font-bold px-2 py-1 rounded-full ${c.is_active ? "bg-[#16a34a] text-white" : "bg-[#e5e5e5] text-[#555]"}`}
                >
                  {c.is_active ? "Active" : "Inactive"}
                </button>
                <button
                  onClick={async () => {
                    if (!confirm(`Supprimer la catégorie « ${c.name} » ? Les trousseaux liés deviendront sans catégorie.`)) return;
                    const { error } = await supabase.from("bundle_categories" as any).delete().eq("id", c.id);
                    if (error) toast.error(error.message);
                    else { toast.success("Catégorie supprimée"); qc.invalidateQueries({ queryKey: ["bundle-categories"] }); qc.invalidateQueries({ queryKey: ["bundles-admin"] }); qc.invalidateQueries({ queryKey: ["bundles-public"] }); }
                  }}
                  className="text-[#c42525] p-1.5 rounded-full hover:bg-[#c42525]/10"
                  title="Supprimer"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2 pt-2 border-t border-[#eee]">
            <input
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Nouvelle catégorie (ex: Trousseau Voyage)"
              className="flex-1 border border-[#ddd] rounded-lg px-2 py-1.5 text-[13px]"
            />
            <button
              onClick={async () => {
                const name = newCatName.trim();
                if (!name) return;
                const slug = slugify(name);
                const sort_order = ((bundleCategories ?? []).reduce((m, c) => Math.max(m, c.sort_order), 0)) + 1;
                const { error } = await supabase.from("bundle_categories" as any).insert({ name, slug, sort_order });
                if (error) toast.error(error.message);
                else { toast.success("Catégorie créée"); setNewCatName(""); qc.invalidateQueries({ queryKey: ["bundle-categories"] }); }
              }}
              className="bg-[#4a7fa5] text-white rounded-full px-3 py-1.5 text-[12px] font-semibold inline-flex items-center gap-1"
            >
              <Plus size={14} /> Ajouter
            </button>
          </div>
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-white rounded-2xl animate-pulse border border-[#eee]" />
          ))}
        </div>
      ) : (bundles || []).length === 0 ? (
        <div className="bg-white rounded-2xl p-6 text-center border border-[#eee]">
          <Layers size={28} className="mx-auto text-[#4a7fa5] mb-2" />
          <p className="text-[14px] font-bold text-[#222]">Aucun trousseau pour l'instant</p>
          <p className="text-[12px] text-[#666] mt-1">Cliquez sur « Nouveau trousseau » pour en créer un.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {(bundles || []).map((b) => {
            const sum = computeBundleSum(b);
            const orig = b.original_price ?? sum;
            const savings = Math.max(0, orig - b.price);
            const collageImgs = (b.items || [])
              .map((it) => it.variant?.image_url || it.product?.images?.[0] || "")
              .filter(Boolean) as string[];
            const layoutLabel =
              COLLAGE_LAYOUTS.find((o) => o.id === ((b.collage_layout as CollageLayout) || "auto"))?.label || "Auto";
            return (
              <li
                key={b.id}
                className="bg-white rounded-2xl border border-[#eee] p-3 flex items-center gap-3"
              >
                <div className="shrink-0 flex items-center gap-1.5">
                  {b.cover_image && (
                    <div
                      className="w-16 h-16 rounded-xl overflow-hidden border border-[#e6e6e6]"
                      title="Image de couverture"
                    >
                      <img src={b.cover_image} alt={b.name} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div
                    className="w-16 h-16 rounded-xl overflow-hidden border border-[#e6e6e6] relative"
                    title={`Aperçu collage : ${layoutLabel}`}
                  >
                    <BundleCollage
                      images={collageImgs}
                      layout={(b.collage_layout as CollageLayout) || "auto"}
                      aspectClass="aspect-square"
                    />
                    <span className="absolute bottom-0 left-0 right-0 bg-black/55 text-white text-[9px] font-semibold px-1 py-[1px] text-center leading-tight truncate">
                      {layoutLabel}
                    </span>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-bold text-[#222] truncate">{b.name}</p>
                  <p className="text-[12px] text-[#666]">
                    {(b.items || []).length} article{(b.items || []).length > 1 ? "s" : ""} •{" "}
                    <span className="font-bold text-[#c42525]">{formatPrice(b.price)}</span>
                    {savings > 0 && (
                      <span className="text-[#888] line-through ml-1">{formatPrice(orig)}</span>
                    )}
                  </p>
                  <p className="text-[11px] text-[#888] inline-flex items-center gap-1 mt-0.5">
                    <LayoutGrid size={11} />
                    Collage : <span className="font-semibold">{layoutLabel}</span>
                    {b.cover_image && <span className="ml-1 text-[#aaa]">+ couverture</span>}
                    <span className="ml-2 inline-flex items-center px-1.5 py-[1px] rounded-full bg-[#eef3f8] text-[#4a7fa5] font-semibold">
                      {PARCEL_SIZE_LABELS[(b as any).parcel_size as string] || "Petit colis"}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => toggleActive(b)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      b.is_active ? "bg-[#16a34a] text-white" : "bg-[#e5e5e5] text-[#555]"
                    }`}
                    title={b.is_active ? "Actif (cliquer pour désactiver)" : "Inactif (cliquer pour activer)"}
                  >
                    {b.is_active ? "Actif" : "Inactif"}
                  </button>
                  <button
                    onClick={() => startEdit(b)}
                    className="text-[#4a7fa5] p-2 rounded-full hover:bg-[#4a7fa5]/10"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => remove(b.id)}
                    className="text-[#c42525] p-2 rounded-full hover:bg-[#c42525]/10"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Editor modal */}
      {editing && (
        <div className="fixed inset-0 z-[200] bg-black/50 flex items-end md:items-center justify-center" onClick={() => setEditing(null)}>
          <div
            className={`bg-white w-full ${
              showPreview ? "md:max-w-6xl" : "md:max-w-3xl"
            } md:rounded-2xl rounded-t-2xl max-h-[92vh] overflow-hidden flex flex-col`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-[#eee] px-4 py-3 flex items-center gap-2">
              <h3 className="text-[16px] font-bold text-[#222] flex-1">
                {editing.id ? "Modifier le trousseau" : "Nouveau trousseau"}
              </h3>
              <button
                onClick={() => setShowPreview((v) => !v)}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold text-[#4a7fa5] bg-[#4a7fa5]/10"
                title="Afficher / masquer l'aperçu"
              >
                {showPreview ? <EyeOff size={14} /> : <Eye size={14} />}
                {showPreview ? "Masquer aperçu" : "Aperçu"}
              </button>
              <button onClick={() => setEditing(null)} className="p-2 rounded-full hover:bg-[#f5f5f5]">
                <X size={18} />
              </button>
            </div>

            {/* Split layout: form + side preview */}
            <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Cover & Collage */}
              <section className="space-y-3">
                <div>
                  <label className="text-[12px] font-bold text-[#444] uppercase tracking-wide">Image de couverture (optionnelle)</label>
                  <div className="mt-1.5 flex items-center gap-3">
                    <div className="w-24 h-24 rounded-xl bg-[#f5f5f5] border border-[#e6e6e6] overflow-hidden flex items-center justify-center">
                      {editing.cover_image ? (
                        <img src={editing.cover_image} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon size={22} className="text-[#bbb]" />
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <label className="inline-flex items-center gap-1.5 bg-[#4a7fa5] text-white text-[12px] font-semibold px-3 py-1.5 rounded-full cursor-pointer">
                        <ImageIcon size={14} />
                        {uploading ? "Téléversement…" : "Choisir une image"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => e.target.files?.[0] && handleUploadCover(e.target.files[0])}
                        />
                      </label>
                      {editing.cover_image && (
                        <button
                          onClick={() => setEditing((d) => (d ? { ...d, cover_image: null } : d))}
                          className="block text-[12px] text-[#c42525]"
                        >
                          Retirer l'image
                        </button>
                      )}
                      <p className="text-[11px] text-[#888]">
                        Sans image, le <b>collage automatique</b> ci-dessous est utilisé.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Collage layout selector */}
                <div className="bg-[#f9f9f9] rounded-xl p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <LayoutGrid size={16} className="text-[#4a7fa5]" />
                    <label className="text-[12px] font-bold text-[#444] uppercase tracking-wide">
                      Collage automatique
                    </label>
                    <span className="text-[11px] text-[#888]">
                      (style Amazon — les photos sont disposées côte à côte en CSS)
                    </span>
                  </div>

                  {/* Live mini preview */}
                  <div className="grid grid-cols-[140px_1fr] gap-3 items-start">
                    <div className="rounded-lg overflow-hidden border border-[#e6e6e6] shadow-sm">
                      <BundleCollage
                        images={editing.items
                          .map((it) => {
                            const p = (products || []).find((x) => x.id === it.product_id);
                            const v = variantsCache[it.product_id]?.find(
                              (vv) => vv.id === it.variant_id,
                            );
                            return v?.image_url || p?.images?.[0] || "";
                          })
                          .filter(Boolean)}
                        layout={editing.collage_layout}
                        aspectClass="aspect-square"
                      />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {COLLAGE_LAYOUTS.map((opt) => {
                        const active = editing.collage_layout === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setEditing((d) => (d ? { ...d, collage_layout: opt.id } : d))
                            }
                            title={opt.hint}
                            className={`text-left rounded-lg border px-2 py-1.5 text-[11.5px] font-semibold transition-colors ${
                              active
                                ? "border-[#4a7fa5] bg-[#4a7fa5]/10 text-[#4a7fa5]"
                                : "border-[#e6e6e6] bg-white text-[#444] hover:border-[#4a7fa5]/40"
                            }`}
                          >
                            <span className="block truncate">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <p className="text-[11px] text-[#888] mt-2">
                    Astuce : « Auto » choisit la meilleure disposition selon le nombre d'articles.
                  </p>

                  {/* Drag-and-drop photo reorder */}
                  {editing.items.length > 1 && (
                    <div className="mt-3 pt-3 border-t border-[#e6e6e6]">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <GripVertical size={14} className="text-[#4a7fa5] shrink-0" />
                          <label className="text-[12px] font-bold text-[#444] uppercase tracking-wide truncate">
                            Ordre des photos du collage
                          </label>
                        </div>
                        <span className="text-[11px] text-[#888] shrink-0">
                          Glissez-déposez pour réordonner
                        </span>
                      </div>
                      <ul className="flex flex-wrap gap-2">
                        {editing.items.map((it, idx) => {
                          const p = (products || []).find((x) => x.id === it.product_id);
                          const v = variantsCache[it.product_id]?.find(
                            (vv) => vv.id === it.variant_id,
                          );
                          const img = v?.image_url || p?.images?.[0] || "";
                          const isDragging = dragIndex === idx;
                          const isOver = overIndex === idx && dragIndex !== null && dragIndex !== idx;
                          return (
                            <li
                              key={`${it.product_id}-${it.variant_id ?? "na"}-${idx}`}
                              draggable
                              onDragStart={(e) => {
                                setDragIndex(idx);
                                e.dataTransfer.effectAllowed = "move";
                                try {
                                  e.dataTransfer.setData("text/plain", String(idx));
                                } catch {
                                  /* noop */
                                }
                              }}
                              onDragEnter={() => setOverIndex(idx)}
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.dataTransfer.dropEffect = "move";
                              }}
                              onDragLeave={() => {
                                setOverIndex((cur) => (cur === idx ? null : cur));
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                const from =
                                  dragIndex ??
                                  Number(e.dataTransfer.getData("text/plain") || -1);
                                if (from >= 0 && from !== idx) reorderItems(from, idx);
                                setDragIndex(null);
                                setOverIndex(null);
                              }}
                              onDragEnd={() => {
                                setDragIndex(null);
                                setOverIndex(null);
                              }}
                              title={`${p?.name || "Article"} — Position ${idx + 1}${
                                v ? ` (${[v.size, v.color].filter(Boolean).join(" / ")})` : ""
                              }`}
                              className={`relative w-16 h-16 rounded-xl overflow-hidden border-2 cursor-grab active:cursor-grabbing transition-all bg-white ${
                                isOver
                                  ? "border-[#4a7fa5] ring-2 ring-[#4a7fa5]/30 scale-105"
                                  : "border-[#e6e6e6]"
                              } ${isDragging ? "opacity-40" : "opacity-100"}`}
                            >
                              {img ? (
                                <img
                                  src={img}
                                  alt={p?.name || ""}
                                  className="w-full h-full object-cover pointer-events-none"
                                  draggable={false}
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-[#f0f0f0]">
                                  <Package size={16} className="text-[#bbb]" />
                                </div>
                              )}
                              <span className="absolute top-0.5 left-0.5 bg-[#4a7fa5] text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center shadow">
                                {idx + 1}
                              </span>
                              <span className="absolute bottom-0.5 right-0.5 bg-black/55 text-white rounded-full p-0.5">
                                <GripVertical size={10} />
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                      <p className="text-[11px] text-[#888] mt-2">
                        La 1ʳᵉ photo occupe la place principale (héros) selon le layout choisi.
                      </p>
                    </div>
                  )}
                </div>
              </section>

              {/* Identity */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="text-[12px] font-bold text-[#444] uppercase tracking-wide">Nom</label>
                  <input
                    value={editing.name}
                    onChange={(e) =>
                      setEditing((d) =>
                        d ? { ...d, name: e.target.value, slug: d.slug || slugify(e.target.value) } : d,
                      )
                    }
                    placeholder="Ex: Trousseau Bain Complet"
                    className="mt-1 w-full border border-[#ddd] rounded-lg px-3 py-2 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4a7fa5]/30"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-bold text-[#444] uppercase tracking-wide">Slug</label>
                  <input
                    value={editing.slug}
                    onChange={(e) => setEditing((d) => (d ? { ...d, slug: slugify(e.target.value) } : d))}
                    placeholder="trousseau-bain-complet"
                    className="mt-1 w-full border border-[#ddd] rounded-lg px-3 py-2 text-[14px] font-mono focus:outline-none focus:ring-2 focus:ring-[#4a7fa5]/30"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-[12px] font-bold text-[#444] uppercase tracking-wide">Description</label>
                  <textarea
                    value={editing.description}
                    onChange={(e) => setEditing((d) => (d ? { ...d, description: e.target.value } : d))}
                    rows={2}
                    placeholder="Décrivez ce que contient ce trousseau…"
                    className="mt-1 w-full border border-[#ddd] rounded-lg px-3 py-2 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#4a7fa5]/30"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-[12px] font-bold text-[#444] uppercase tracking-wide">
                    Catégorie de la page Trousseaux
                  </label>
                  <select
                    value={editing.bundle_category_id ?? ""}
                    onChange={(e) =>
                      setEditing((d) =>
                        d ? { ...d, bundle_category_id: e.target.value || null } : d,
                      )
                    }
                    className="mt-1 w-full border border-[#ddd] rounded-lg px-3 py-2 text-[14px] bg-white focus:outline-none focus:ring-2 focus:ring-[#4a7fa5]/30"
                  >
                    <option value="">— Sans catégorie —</option>
                    {(bundleCategories ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-[#888] mt-1">
                    Détermine dans quelle section du site (et quel onglet du header) apparaîtra ce trousseau.
                  </p>
                </div>
              </section>

              {/* Pricing */}
              <section className="bg-[#f9f9f9] rounded-xl p-3 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[12px] font-bold text-[#444] uppercase tracking-wide">Prix de vente (FCFA)</label>
                    <input
                      type="number"
                      min={0}
                      value={editing.price || ""}
                      onChange={(e) => setEditing((d) => (d ? { ...d, price: Number(e.target.value) || 0 } : d))}
                      className="mt-1 w-full border border-[#ddd] rounded-lg px-3 py-2 text-[14px] font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[12px] font-bold text-[#444] uppercase tracking-wide">Prix barré (auto si vide)</label>
                    <input
                      type="number"
                      min={0}
                      value={editing.original_price ?? ""}
                      onChange={(e) =>
                        setEditing((d) =>
                          d ? { ...d, original_price: e.target.value === "" ? null : Number(e.target.value) } : d,
                        )
                      }
                      placeholder={String(computedSum)}
                      className="mt-1 w-full border border-[#ddd] rounded-lg px-3 py-2 text-[14px] tabular-nums"
                    />
                  </div>
                </div>
                <div className="text-[12px] text-[#666]">
                  Somme calculée des produits :{" "}
                  <span className="font-bold text-[#222]">{formatPrice(computedSum)}</span>
                  {editing.price > 0 && computedSum > editing.price && (
                    <span className="ml-2 text-[#16a34a] font-semibold">
                      → Économie : {formatPrice(computedSum - editing.price)} (
                      {Math.round(((computedSum - editing.price) / computedSum) * 100)}%)
                    </span>
                  )}
                </div>
              </section>

              {/* Toggles */}
              <section className="flex flex-wrap gap-3">
                <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.is_active}
                    onChange={(e) => setEditing((d) => (d ? { ...d, is_active: e.target.checked } : d))}
                    className="w-4 h-4"
                  />
                  Actif (visible sur le site)
                </label>
                <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.is_customizable}
                    onChange={(e) => setEditing((d) => (d ? { ...d, is_customizable: e.target.checked } : d))}
                    className="w-4 h-4"
                  />
                  Personnalisable par le client
                </label>
                <div className="w-full">
                  <label className="text-[12px] font-bold text-[#444] uppercase tracking-wide">
                    Taille du colis (calcul des frais de livraison)
                  </label>
                  <select
                    value={editing.parcel_size || "small"}
                    onChange={(e) =>
                      setEditing((d) =>
                        d ? { ...d, parcel_size: e.target.value as DraftBundle["parcel_size"] } : d,
                      )
                    }
                    className="mt-1 w-full border border-[#ddd] rounded-lg px-3 py-2 text-[14px] bg-white"
                  >
                    <option value="small">Petit colis</option>
                    <option value="large">Grand colis</option>
                    <option value="very_large">Très grand colis</option>
                  </select>
                </div>
              </section>

              {/* Items */}
              <section>
                <h4 className="text-[14px] font-bold text-[#222] mb-2 flex items-center gap-2">
                  <Tag size={16} className="text-[#4a7fa5]" />
                  Articles inclus ({editing.items.length})
                </h4>

                {/* Selected items */}
                {editing.items.length === 0 ? (
                  <p className="text-[12px] text-[#888] mb-2">Aucun article. Ajoutez-en depuis la liste ci-dessous.</p>
                ) : (
                  <ul className="space-y-2 mb-3">
                    {editing.items.map((it, idx) => {
                      const p = (products || []).find((x) => x.id === it.product_id);
                      const variants = variantsCache[it.product_id] || [];
                      const v = variants.find((vv) => vv.id === it.variant_id);
                      const img = v?.image_url || p?.images?.[0] || "";
                      return (
                        <li key={idx} className="bg-white border border-[#e6e6e6] rounded-xl p-2 flex items-start gap-2">
                          <div className="flex flex-col items-center gap-1 pt-1">
                            <button onClick={() => moveItem(idx, -1)} className="text-[#999] hover:text-[#4a7fa5]" title="Monter">
                              <GripVertical size={14} />
                            </button>
                          </div>
                          <div className="w-12 h-12 rounded-lg bg-[#f5f5f5] overflow-hidden border border-[#e6e6e6] shrink-0">
                            {img ? (
                              <img src={img} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Package size={16} className="text-[#bbb]" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-semibold text-[#222] truncate">
                              {p?.name || "Produit introuvable"}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              {p?.has_variants && variants.length > 0 ? (
                                <select
                                  value={it.variant_id || ""}
                                  onChange={(e) => updateItem(idx, { variant_id: e.target.value || null })}
                                  className="text-[12px] border border-[#ddd] rounded-md px-2 py-1 bg-white max-w-full"
                                >
                                  <option value="">— Variante par défaut —</option>
                                  {variants.map((vv: any) => {
                                    const lab = [vv.size, vv.color, vv.gender].filter(Boolean).join(" • ");
                                    return (
                                      <option key={vv.id} value={vv.id}>
                                        {lab || vv.id.slice(0, 6)} (stock {vv.stock_quantity})
                                      </option>
                                    );
                                  })}
                                </select>
                              ) : (
                                <span className="text-[11px] text-[#888]">Sans variante</span>
                              )}
                              <label className="inline-flex items-center gap-1 text-[12px] text-[#555]">
                                Qté
                                <input
                                  type="number"
                                  min={1}
                                  value={it.quantity}
                                  onChange={(e) =>
                                    updateItem(idx, { quantity: Math.max(1, Number(e.target.value) || 1) })
                                  }
                                  className="w-14 border border-[#ddd] rounded-md px-2 py-0.5 text-[12px] tabular-nums"
                                />
                              </label>
                              <label className="inline-flex items-center gap-1 text-[12px] text-[#555]">
                                <input
                                  type="checkbox"
                                  checked={it.is_required}
                                  onChange={(e) => updateItem(idx, { is_required: e.target.checked })}
                                />
                                Obligatoire
                              </label>
                            </div>
                          </div>
                          <button
                            onClick={() => removeItem(idx)}
                            className="text-[#c42525] p-2 rounded-full hover:bg-[#c42525]/10"
                            title="Retirer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {/* Product picker */}
                <div className="bg-[#f9f9f9] rounded-xl p-2">
                  <div className="mb-2">
                    <BaboomSearchBar
                      value={productSearch}
                      onChange={setProductSearch}
                      placeholder="Rechercher un produit à ajouter…"
                    />
                  </div>
                  <ul className="max-h-56 overflow-y-auto divide-y divide-[#eee]">
                    {filteredProducts.map((p) => {
                      const already = editing.items.some((it) => it.product_id === p.id);
                      return (
                        <li key={p.id} className="flex items-center gap-2 py-1.5">
                          <div className="w-8 h-8 rounded bg-[#f0f0f0] overflow-hidden">
                            {p.images?.[0] && (
                              <img src={p.images[0]} alt="" className="w-full h-full object-cover" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-semibold text-[#222] truncate">{p.name}</p>
                            <p className="text-[11px] text-[#888]">{formatPrice(p.price)}</p>
                          </div>
                          <button
                            onClick={() => addItem(p.id)}
                            disabled={already}
                            className={`text-[12px] font-semibold px-2.5 py-1 rounded-full ${
                              already
                                ? "bg-[#e5e5e5] text-[#888]"
                                : "bg-[#4a7fa5] text-white hover:bg-[#3a6a8f]"
                            }`}
                          >
                            {already ? <Check size={12} /> : <Plus size={12} />}
                          </button>
                        </li>
                      );
                    })}
                    {filteredProducts.length === 0 && (
                      <li className="py-3 text-center text-[12px] text-[#888]">Aucun produit trouvé</li>
                    )}
                  </ul>
                </div>
              </section>
            </div>{/* /form column */}

            {/* Side preview (desktop) */}
            {showPreview && previewBundle && (
              <aside className="hidden md:flex flex-col w-[360px] border-l border-[#eee] bg-[#F5F0E8]">
                <div className="px-4 py-3 bg-[#4a7fa5] text-white flex items-center gap-2">
                  <Eye size={16} />
                  <h4 className="text-[14px] font-bold flex-1">Aperçu en direct</h4>
                </div>
                <div className="p-4 overflow-y-auto">
                  <p className="text-[11.5px] text-[#666] mb-3">
                    Rendu sur la page <span className="font-mono">/trousseau</span>.
                  </p>
                  <BundleCard bundle={previewBundle} />
                </div>
              </aside>
            )}
            </div>{/* /split */}

            {/* Footer */}
            <div className="bg-white border-t border-[#eee] px-4 py-3 flex items-center justify-end gap-2">
              <button
                onClick={() => setShowPreview((v) => !v)}
                className="md:hidden px-4 py-2 rounded-full text-[13px] font-semibold text-[#4a7fa5] bg-[#4a7fa5]/10 inline-flex items-center gap-1.5 mr-auto"
              >
                {showPreview ? <EyeOff size={14} /> : <Eye size={14} />}
                {showPreview ? "Masquer aperçu" : "Aperçu"}
              </button>
              <button
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-full text-[13px] font-semibold text-[#555] bg-[#f0f0f0]"
              >
                Annuler
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="px-4 py-2 rounded-full text-[13px] font-bold text-white bg-[#4a7fa5] inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Save size={14} />
                {saving ? "Enregistrement…" : "Enregistrer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live preview drawer (mobile only) */}
      {editing && showPreview && previewBundle && (
        <div
          className="md:hidden fixed inset-0 z-[210] bg-black/60 flex items-end justify-center"
          onClick={() => setShowPreview(false)}
        >
          <div
            className="bg-[#F5F0E8] w-full rounded-t-2xl max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-[#4a7fa5] text-white px-4 py-3 flex items-center gap-2">
              <Eye size={16} />
              <h4 className="text-[15px] font-bold flex-1">Aperçu client</h4>
              <button
                onClick={() => setShowPreview(false)}
                className="p-1.5 rounded-full hover:bg-white/15"
                aria-label="Fermer l'aperçu"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-4">
              <p className="text-[12px] text-[#666] mb-3">
                Voici comment ce trousseau apparaîtra sur la page <span className="font-mono">/trousseau</span>.
                Vous pouvez tester la sélection de variantes ci-dessous.
              </p>
              <BundleCard bundle={previewBundle} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBundles;
