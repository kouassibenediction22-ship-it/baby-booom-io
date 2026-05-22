import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Check, X, Tag, Zap, Gift, Baby, Star, Sparkles, Heart, Plus, GripVertical, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import { formatPrice } from "@/hooks/useProducts";
import BaboomSearchBar from "@/components/BaboomSearchBar";

/* ═══════ Types ═══════ */
interface ProductSection {
  id: string;
  slug: string;
  label: string;
  icon: string;
  color_hex: string;
  is_active: boolean;
  display_order: number;
}

interface ProductRow {
  id: string;
  name: string;
  price: number;
  stock: number;
  images: string[] | null;
  tags: string[] | null;
  flash_sale_price: number | null;
  flash_sale_ends_at: string | null;
  brand_name: string | null;
  badge_label: string | null;
  is_featured: boolean | null;
  categories: { name: string } | null;
}

const iconMap: Record<string, React.ReactNode> = {
  Zap: <Zap size={16} />,
  Tag: <Tag size={16} />,
  Gift: <Gift size={16} />,
  Baby: <Baby size={16} />,
  Star: <Star size={16} />,
  Sparkles: <Sparkles size={16} />,
  Heart: <Heart size={16} />,
};



/* ═══════ Section A: Tag Products ═══════ */
const TaggingPanel = ({ sections }: { sections: ProductSection[] }) => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [activeTags, setActiveTags] = useState<Set<string>>(new Set());
  const [flashPrice, setFlashPrice] = useState("");
  const [flashEnds, setFlashEnds] = useState("");
  const [brandName, setBrandName] = useState("");
  const [badgeLabel, setBadgeLabel] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);

  const { data: products } = useQuery({
    queryKey: ["admin-products-tagging", search],
    queryFn: async () => {
      let q = supabase
        .from("products")
        .select("id, name, price, stock, images, tags, flash_sale_price, flash_sale_ends_at, brand_name, badge_label, is_featured, categories(name)")
        .order("name");
      if (search.trim()) q = q.ilike("name", `%${search.trim()}%`);
      const { data, error } = await q.limit(50);
      if (error) throw error;
      return data as unknown as ProductRow[];
    },
  });

  const applyMutation = useMutation({
    mutationFn: async () => {
      const ids = Array.from(selected);
      const tagsArr = Array.from(activeTags);
      for (const id of ids) {
        const updateData: Record<string, unknown> = { tags: tagsArr };
        if (activeTags.has("vente_flash") && flashPrice) updateData.flash_sale_price = parseInt(flashPrice);
        if (activeTags.has("vente_flash") && flashEnds) updateData.flash_sale_ends_at = flashEnds;
        if (activeTags.has("marques") && brandName) updateData.brand_name = brandName;
        if (badgeLabel) updateData.badge_label = badgeLabel;
        updateData.is_featured = isFeatured;

        const { error } = await supabase.from("products").update(updateData).eq("id", id);
        if (error) throw error;

        await supabase.from("activity_logs").insert({
          action_type: "product_tagged",
          entity_type: "product",
          entity_id: id,
          description: `Étiquettes mises à jour: ${tagsArr.join(", ") || "aucune"}`,
          metadata: { tags: tagsArr },
        });
      }
    },
    onSuccess: () => {
      toast.success(`${selected.size} produit(s) mis à jour avec succès`);
      queryClient.invalidateQueries({ queryKey: ["admin-products-tagging"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setSelected(new Set());
      setActiveTags(new Set());
      setFlashPrice("");
      setFlashEnds("");
      setBrandName("");
      setBadgeLabel("");
      setIsFeatured(false);
    },
    onError: () => toast.error("Erreur lors de la mise à jour"),
  });

  const toggleSelect = (id: string) => {
    const next = new Set(selected);
    next.has(id) ? next.delete(id) : next.add(id);
    setSelected(next);
  };

  const selectAll = () => {
    if (!products) return;
    if (selected.size === products.length) setSelected(new Set());
    else setSelected(new Set(products.map((p) => p.id)));
  };

  const toggleTag = (slug: string) => {
    const next = new Set(activeTags);
    next.has(slug) ? next.delete(slug) : next.add(slug);
    setActiveTags(next);
  };

  // When a single product is selected, pre-fill its tags
  useEffect(() => {
    if (selected.size === 1 && products) {
      const p = products.find((p) => p.id === Array.from(selected)[0]);
      if (p) {
        setActiveTags(new Set(p.tags || []));
        setFlashPrice(p.flash_sale_price?.toString() || "");
        setFlashEnds(p.flash_sale_ends_at || "");
        setBrandName(p.brand_name || "");
        setBadgeLabel(p.badge_label || "");
        setIsFeatured(p.is_featured || false);
      }
    }
  }, [selected, products]);

  return (
    <div className="space-y-4">
      {/* Search */}
      <BaboomSearchBar
        value={search}
        onChange={setSearch}
        placeholder="Rechercher un produit par nom..."
      />

      {/* Select all */}
      <div className="flex items-center justify-between">
        <button onClick={selectAll} className="text-sm text-[#4a7fa5] font-medium">
          {products && selected.size === products.length ? "Désélectionner" : "Tout sélectionner"}
        </button>
        {selected.size > 0 && (
          <span className="text-xs bg-[#4a7fa5] text-white px-2 py-1 rounded-full">
            {selected.size} produit(s) sélectionné(s)
          </span>
        )}
      </div>

      {/* Product list */}
      <div className="max-h-[300px] overflow-y-auto border border-border rounded-lg divide-y divide-border">
        {products?.map((p) => (
          <div
            key={p.id}
            onClick={() => toggleSelect(p.id)}
            className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors ${selected.has(p.id) ? "bg-[#4a7fa5]/10" : "hover:bg-muted/50"}`}
          >
            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 ${selected.has(p.id) ? "bg-[#4a7fa5] border-[#4a7fa5]" : "border-border"}`}>
              {selected.has(p.id) && <Check size={12} className="text-white" />}
            </div>
            <div className="w-10 h-10 rounded bg-muted overflow-hidden shrink-0">
              {p.images?.[0] ? (
                <img src={p.images[0]} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  <Tag size={14} />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
              <p className="text-xs text-muted-foreground">
                {(p.categories as any)?.name || "—"} · {formatPrice(p.price)}
              </p>
            </div>
            {p.tags && p.tags.length > 0 && (
              <div className="flex gap-1 shrink-0">
                {p.tags.slice(0, 3).map((t) => {
                  const sec = sections.find((s) => s.slug === t);
                  return (
                    <span key={t} className="text-[9px] font-bold px-1.5 py-0.5 rounded-full text-white" style={{ backgroundColor: sec?.color_hex || "#888" }}>
                      {sec?.slug?.replace("_", " ") || t}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        ))}
        {products?.length === 0 && (
          <p className="text-center py-6 text-sm text-muted-foreground">Aucun produit trouvé</p>
        )}
      </div>

      {/* Tagging panel */}
      {selected.size > 0 && (
        <div className="bg-card border border-border rounded-xl p-4 space-y-4 animate-fade-in">
          <h3 className="font-semibold text-sm text-foreground">Étiquettes / Sections</h3>
          <div className="flex flex-wrap gap-2">
            {sections.filter((s) => s.is_active).map((sec) => {
              const isOn = activeTags.has(sec.slug);
              return (
                <button
                  key={sec.slug}
                  onClick={() => toggleTag(sec.slug)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all border"
                  style={{
                    backgroundColor: isOn ? sec.color_hex : "transparent",
                    color: isOn ? "#fff" : sec.color_hex,
                    borderColor: sec.color_hex,
                  }}
                >
                  {sec.label}
                </button>
              );
            })}
          </div>

          {/* Conditional: Flash sale */}
          {activeTags.has("vente_flash") && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-2">
              <p className="text-xs font-semibold text-red-700">Options Vente Flash</p>
              <input
                type="number"
                value={flashPrice}
                onChange={(e) => setFlashPrice(e.target.value)}
                placeholder="Prix promotionnel (FCFA)"
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-300"
              />
              <input
                type="datetime-local"
                value={flashEnds}
                onChange={(e) => setFlashEnds(e.target.value)}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-300"
              />
              {flashPrice && (
                <p className="text-xs text-red-600">
                  Économie : {formatPrice(Math.max(0, (products?.find((p) => selected.has(p.id))?.price || 0) - parseInt(flashPrice || "0")))}
                </p>
              )}
            </div>
          )}

          {/* Conditional: Brand */}
          {activeTags.has("marques") && (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 space-y-2">
              <p className="text-xs font-semibold text-purple-700">Nom de la marque</p>
              <input
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="Ex: Chicco, Philips Avent..."
                className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
              />
            </div>
          )}

          {/* Badge label */}
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1">Badge personnalisé (optionnel, max 15 car.)</p>
            <input
              type="text"
              maxLength={15}
              value={badgeLabel}
              onChange={(e) => setBadgeLabel(e.target.value)}
              placeholder="Ex: -30%, Nouveau, Best-seller"
              className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-foreground/20"
            />
            {badgeLabel && (
              <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: sections.find((s) => activeTags.has(s.slug))?.color_hex || "#4a7fa5" }}>
                {badgeLabel}
              </span>
            )}
          </div>

          {/* Featured toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <div
              onClick={() => setIsFeatured(!isFeatured)}
              className={`w-10 h-5 rounded-full transition-colors relative ${isFeatured ? "bg-[#4a7fa5]" : "bg-muted"}`}
            >
              <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-transform ${isFeatured ? "translate-x-5" : "translate-x-0.5"}`} />
            </div>
            <span className="text-sm text-foreground">Mettre en avant sur l'accueil</span>
          </label>

          {/* Apply button */}
          <button
            onClick={() => applyMutation.mutate()}
            disabled={applyMutation.isPending}
            className="w-full bg-[#4a7fa5] text-white font-semibold py-2.5 rounded-lg hover:bg-[#3a6a8f] transition-colors disabled:opacity-50"
          >
            {applyMutation.isPending ? "Enregistrement..." : "Appliquer les étiquettes"}
          </button>
        </div>
      )}
    </div>
  );
};

/* ═══════ Section B: Overview by Section ═══════ */
const SectionOverview = ({ sections }: { sections: ProductSection[] }) => {
  const queryClient = useQueryClient();
  const [activeSection, setActiveSection] = useState("all");

  const { data: products } = useQuery({
    queryKey: ["admin-tagged-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, price, images, tags, badge_label, categories(name)")
        .not("tags", "eq", "{}");
      if (error) throw error;
      return data as unknown as ProductRow[];
    },
  });

  const removeTag = async (productId: string, tagSlug: string) => {
    const product = products?.find((p) => p.id === productId);
    if (!product) return;
    const newTags = (product.tags || []).filter((t) => t !== tagSlug);
    const { error } = await supabase.from("products").update({ tags: newTags }).eq("id", productId);
    if (error) { toast.error("Erreur"); return; }
    toast.success("Étiquette retirée");
    queryClient.invalidateQueries({ queryKey: ["admin-tagged-products"] });
    queryClient.invalidateQueries({ queryKey: ["products"] });
  };

  const filtered = activeSection === "all" ? products : products?.filter((p) => p.tags?.includes(activeSection));

  return (
    <div className="space-y-4">
      {/* Section filter */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
        <button
          onClick={() => setActiveSection("all")}
          className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${activeSection === "all" ? "bg-foreground text-background" : "bg-secondary text-foreground"}`}
        >
          Toutes ({products?.length || 0})
        </button>
        {sections.filter((s) => s.is_active).map((sec) => {
          const count = products?.filter((p) => p.tags?.includes(sec.slug)).length || 0;
          return (
            <button
              key={sec.slug}
              onClick={() => setActiveSection(sec.slug)}
              className="shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all border"
              style={{
                backgroundColor: activeSection === sec.slug ? sec.color_hex : "transparent",
                color: activeSection === sec.slug ? "#fff" : sec.color_hex,
                borderColor: sec.color_hex,
              }}
            >
              {sec.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Products grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {filtered?.map((p) => (
          <div key={p.id} className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="aspect-square bg-muted relative">
              {p.images?.[0] ? (
                <img src={p.images[0]} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  <Tag size={24} />
                </div>
              )}
              {p.badge_label && (
                <span className="absolute top-1 left-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full text-white bg-foreground">
                  {p.badge_label}
                </span>
              )}
            </div>
            <div className="p-2 space-y-1">
              <p className="text-xs font-medium text-foreground line-clamp-2">{p.name}</p>
              <p className="text-xs font-bold text-[#4a6fa5]">{formatPrice(p.price)}</p>
              <div className="flex flex-wrap gap-1">
                {p.tags?.map((t) => {
                  const sec = sections.find((s) => s.slug === t);
                  return (
                    <span
                      key={t}
                      className="inline-flex items-center gap-0.5 text-[8px] font-bold px-1.5 py-0.5 rounded-full text-white cursor-pointer hover:opacity-80"
                      style={{ backgroundColor: sec?.color_hex || "#888" }}
                      onClick={() => removeTag(p.id, t)}
                      title="Cliquer pour retirer"
                    >
                      {sec?.slug?.replace("_", " ") || t}
                      <X size={8} />
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
      {(!filtered || filtered.length === 0) && (
        <p className="text-center py-8 text-sm text-muted-foreground">Aucun produit étiqueté dans cette section</p>
      )}
    </div>
  );
};

/* ═══════ Section C: Manage Sections ═══════ */
const SectionManager = ({ sections, refetch }: { sections: ProductSection[]; refetch: () => void }) => {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newColor, setNewColor] = useState("#4a7fa5");
  const [newIcon, setNewIcon] = useState("Tag");

  const createSection = async () => {
    if (!newLabel.trim()) return;
    const slug = newLabel.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    const { error } = await supabase.from("product_sections").insert({
      slug,
      label: newLabel.trim(),
      icon: newIcon,
      color_hex: newColor,
      display_order: (sections.length + 1) * 10,
    });
    if (error) { toast.error("Erreur: " + error.message); return; }
    toast.success("Section créée");
    setShowCreate(false);
    setNewLabel("");
    refetch();
  };

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from("product_sections").update({ is_active: !current }).eq("id", id);
    refetch();
  };

  const deleteSection = async (id: string) => {
    if (!confirm("Supprimer cette section ?")) return;
    await supabase.from("product_sections").delete().eq("id", id);
    toast.success("Section supprimée");
    refetch();
  };

  const productCounts = useQuery({
    queryKey: ["section-product-counts"],
    queryFn: async () => {
      const { data } = await supabase.from("products").select("tags");
      const counts: Record<string, number> = {};
      data?.forEach((p: any) => {
        (p.tags || []).forEach((t: string) => { counts[t] = (counts[t] || 0) + 1; });
      });
      return counts;
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">Sections configurées</h3>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-1 text-xs font-semibold text-[#4a7fa5]"
        >
          <Plus size={14} /> Nouvelle section
        </button>
      </div>

      {showCreate && (
        <div className="bg-card border border-border rounded-xl p-4 space-y-3 animate-fade-in">
          <input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Nom de la section"
            className="w-full border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#4a7fa5]/30"
          />
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs text-muted-foreground">Couleur</label>
              <input type="color" value={newColor} onChange={(e) => setNewColor(e.target.value)} className="w-full h-8 rounded cursor-pointer" />
            </div>
            <div className="flex-1">
              <label className="text-xs text-muted-foreground">Icône</label>
              <select value={newIcon} onChange={(e) => setNewIcon(e.target.value)} className="w-full border border-border rounded-lg px-2 py-1.5 text-sm">
                {Object.keys(iconMap).map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={createSection} className="flex-1 bg-[#4a7fa5] text-white py-2 rounded-lg text-sm font-semibold">Créer</button>
            <button onClick={() => setShowCreate(false)} className="flex-1 bg-secondary text-foreground py-2 rounded-lg text-sm">Annuler</button>
          </div>
        </div>
      )}

      {/* Sections table */}
      <div className="border border-border rounded-xl overflow-hidden divide-y divide-border">
        {sections.map((sec) => (
          <div key={sec.id} className="flex items-center gap-3 px-3 py-3 bg-card">
            <GripVertical size={14} className="text-muted-foreground shrink-0" />
            <div className="w-6 h-6 rounded-full flex items-center justify-center text-white shrink-0" style={{ backgroundColor: sec.color_hex }}>
              {iconMap[sec.icon] || <Tag size={12} />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{sec.label}</p>
              <p className="text-[10px] text-muted-foreground">{sec.slug} · {productCounts.data?.[sec.slug] || 0} produits</p>
            </div>
            <button onClick={() => toggleActive(sec.id, sec.is_active)} className="p-1.5 rounded-lg hover:bg-muted transition-colors" title={sec.is_active ? "Désactiver" : "Activer"}>
              {sec.is_active ? <Eye size={16} className="text-[#FFD700]" /> : <EyeOff size={16} className="text-muted-foreground" />}
            </button>
            <button onClick={() => deleteSection(sec.id)} className="p-1.5 rounded-lg hover:bg-red-50 transition-colors text-red-500">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ═══════ Main Component ═══════ */
const AdminProductTags = () => {
  const [subTab, setSubTab] = useState<"tag" | "overview" | "manage">("tag");

  const { data: sections, refetch } = useQuery({
    queryKey: ["product-sections"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_sections")
        .select("*")
        .order("display_order");
      if (error) throw error;
      return data as ProductSection[];
    },
  });

  const subTabs = [
    { id: "tag" as const, label: "Étiqueter" },
    { id: "overview" as const, label: "Vue d'ensemble" },
    { id: "manage" as const, label: "Sections" },
  ];

  return (
    <div className="space-y-4">
      {/* Sub-tabs */}
      <div className="flex gap-1 bg-secondary rounded-lg p-1">
        {subTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors ${subTab === t.id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sections && subTab === "tag" && <TaggingPanel sections={sections} />}
      {sections && subTab === "overview" && <SectionOverview sections={sections} />}
      {sections && subTab === "manage" && <SectionManager sections={sections} refetch={refetch} />}
    </div>
  );
};

export default AdminProductTags;
