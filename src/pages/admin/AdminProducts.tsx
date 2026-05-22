import { useState, useRef, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Plus, X, Loader2, Upload, MoreVertical, Grid3X3, EyeOff, GripVertical, Search, AlertTriangle, Tag, ShoppingCart, Headphones } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import ProductVariantsManager, { type VariantRow } from "@/components/admin/ProductVariantsManager";
import { formatPrice, useCategories } from "@/hooks/useProducts";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Tables } from "@/integrations/supabase/types";
import { useNavigate } from "react-router-dom";
import BaboomSearchBar from "@/components/BaboomSearchBar";

type Product = Tables<"products">;

interface ProductFormData {
  name: string;
  description: string;
  price: number;
  stock: number;
  stock_alert_threshold: number;
  category_id: string;
  subcategory_id: string;
 parcel_size: "small" | "large" | "very_large";
  is_active: boolean;
  images: string[];
  original_price: number | null;
  sale_price: number | null;
  has_variants: boolean;
  apply_sale: boolean;
}

const emptyForm: ProductFormData = {
  name: "",
  description: "",
  price: 0,
  stock: 0,
  stock_alert_threshold: 5,
  category_id: "",
  subcategory_id: "",
  parcel_size: "small",
  is_active: true,
  images: [],
  original_price: null,
  sale_price: null,
  has_variants: false,
  apply_sale: false,
};

const AdminProducts = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [form, setForm] = useState<ProductFormData>(emptyForm);
  const [variants, setVariants] = useState<VariantRow[]>([]);
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState<string>("all");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const { data: categories } = useCategories();

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const { data: products, isLoading } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, categories(name, id), subcategories(name)")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const reorderMutation = useMutation({
    mutationFn: async (updates: { id: string; sort_order: number }[]) => {
      for (const u of updates) {
        const { error } = await supabase.from("products").update({ sort_order: u.sort_order }).eq("id", u.id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
    onError: () => toast.error("Erreur lors de la réorganisation"),
  });

  const handleDrop = useCallback((catProducts: any[], dragId: string, dropId: string) => {
    if (dragId === dropId) return;
    const items = [...catProducts];
    const dragIdx = items.findIndex((p) => p.id === dragId);
    const dropIdx = items.findIndex((p) => p.id === dropId);
    if (dragIdx === -1 || dropIdx === -1) return;
    const [moved] = items.splice(dragIdx, 1);
    items.splice(dropIdx, 0, moved);
    const updates = items.map((p, i) => ({ id: p.id, sort_order: i }));
    reorderMutation.mutate(updates);
    setDraggedId(null);
    setDragOverId(null);
  }, [reorderMutation]);

  const selectedCategory = categories?.find((c) => c.id === form.category_id);

  const openEdit = async (product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      description: product.description || "",
      price: product.price,
      stock: product.stock,
      stock_alert_threshold: product.stock_alert_threshold || 5,
      category_id: product.category_id || "",
      subcategory_id: product.subcategory_id || "",
      parcel_size: (product.parcel_size || "small") as any,
      is_active: product.is_active ?? true,
      images: product.images || [],
      original_price: (product as any).original_price || null,
      sale_price: (product as any).sale_price || null,
      has_variants: (product as any).has_variants || false,
      apply_sale: !!(product as any).sale_price,
    });
    setImageUrl("");
    // Charge les variantes AVANT d'ouvrir la fiche, sinon le composant
    // ProductVariantsManager se monte avec variants=[] et s'hydrate vide,
    // ce qui efface définitivement les variantes existantes au prochain save.
    setVariants([]);
    const { data: existingVariants } = await supabase
      .from("product_variants")
      .select("*")
      .eq("product_id", product.id);
    setVariants((existingVariants || []).map((v: any) => ({
      id: v.id,
      size: v.size,
      age: v.age,
      color: v.color,
      color_hex: v.color_hex,
      gender: v.gender,
      stock_quantity: v.stock_quantity,
      price_override: v.price_override,
      sale_price_override: v.sale_price_override,
      sku: v.sku,
      is_available: v.is_available,
      image_url: v.image_url,
    })));
    setIsDialogOpen(true);
  };

  const openAdd = () => {
    setEditingProduct(null);
    setForm(emptyForm);
    setVariants([]);
    setImageUrl("");
    setIsDialogOpen(true);
  };

  const saveVariants = async (productId: string) => {
    // Delete existing variants
    await supabase.from("product_variants").delete().eq("product_id", productId);
    if (variants.length > 0) {
      const rows = variants.map((v) => ({
        product_id: productId,
        size: v.size || null,
        age: v.age || null,
        color: v.color || null,
        color_hex: v.color_hex || null,
        gender: v.gender || null,
        stock_quantity: v.stock_quantity,
        price_override: v.price_override,
        sale_price_override: v.sale_price_override,
        sku: v.sku || null,
        is_available: v.is_available,
        image_url: v.image_url || null,
      }));
      await supabase.from("product_variants").insert(rows);
    }
  };

  const buildProductData = (data: ProductFormData) => {
    const discountPercent = data.apply_sale && data.sale_price && data.price > 0
      ? Math.round((data.price - data.sale_price) / data.price * 100)
      : null;
    return {
      name: data.name,
      description: data.description,
      price: data.price,
      stock: data.has_variants ? variants.reduce((s, v) => s + v.stock_quantity, 0) : data.stock,
      stock_alert_threshold: data.stock_alert_threshold,
      category_id: data.category_id || null,
      subcategory_id: data.subcategory_id || null,
      parcel_size: data.parcel_size,
      is_active: data.is_active,
      images: data.images,
      original_price: data.apply_sale ? data.price : null,
      sale_price: data.apply_sale ? data.sale_price : null,
      discount_percent: discountPercent,
      has_variants: data.has_variants,
    };
  };

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ProductFormData }) => {
      const productData = buildProductData(data);
      const { error } = await supabase.from("products").update(productData).eq("id", id);
      if (error) throw error;
      await saveVariants(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Produit mis à jour");
      setIsDialogOpen(false);
    },
    onError: (err) => toast.error("Erreur: " + err.message),
  });

  const createMutation = useMutation({
    mutationFn: async (data: ProductFormData) => {
      const productData = buildProductData(data);
      const { data: inserted, error } = await supabase.from("products").insert(productData).select("id").single();
      if (error) throw error;
      if (inserted && data.has_variants) {
        await saveVariants(inserted.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Produit créé");
      setIsDialogOpen(false);
    },
    onError: (err) => toast.error("Erreur: " + err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      toast.success("Produit supprimé");
    },
  });

  const handleSubmit = () => {
    if (!form.name.trim()) {
      toast.error("Le nom du produit est requis");
      return;
    }
    if (form.apply_sale && form.sale_price && form.sale_price >= form.price) {
      toast.error("Le prix réduit doit être inférieur au prix normal");
      return;
    }
    if (editingProduct) {
      updateMutation.mutate({ id: editingProduct.id, data: form });
    } else {
      createMutation.mutate(form);
    }
  };

  const addImage = () => {
    if (imageUrl.trim()) {
      setForm((prev) => ({ ...prev, images: [...prev.images, imageUrl.trim()] }));
      setImageUrl("");
    }
  };

  const removeImage = (index: number) => {
    setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
  };

  const isSaving = updateMutation.isPending || createMutation.isPending;

  // Filter and group products
  const filteredProducts = products?.filter((p) => {
    const matchesVisibility = showHidden ? !p.is_active : p.is_active;
    const matchesSearch = !searchQuery.trim() || 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.description || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategoryId === "all" || 
      (filterCategoryId === "uncategorized" ? !p.category_id : p.category_id === filterCategoryId);
    return matchesVisibility && matchesSearch && matchesCategory;
  }) || [];
  const groupedProducts: Record<string, typeof filteredProducts> = {};
  const uncategorized: typeof filteredProducts = [];

  filteredProducts.forEach((p) => {
    const catName = (p as any).categories?.name;
    if (catName) {
      if (!groupedProducts[catName]) groupedProducts[catName] = [];
      groupedProducts[catName].push(p);
    } else {
      uncategorized.push(p);
    }
  });

  if (isLoading) return <p className="text-center py-8 text-muted-foreground font-['Roboto']">Chargement...</p>;

  return (
    <div className="font-['Roboto'] bg-white min-h-screen -mx-4 -mt-4 px-4 pt-4 sm:-mx-6 sm:-mt-6 sm:px-6 sm:pt-6">
      {/* 3-dot menu overlay */}
      {menuOpen && (
        <div className="fixed inset-0 z-[100]" onClick={() => setMenuOpen(false)}>
          <div
            className="absolute top-[52px] right-4 bg-background rounded-lg shadow-lg border border-border py-1 min-w-[200px] z-[101]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => { setMenuOpen(false); navigate("/admin/categories"); }}
              className="w-full text-left px-4 py-3 text-[15px] text-foreground hover:bg-muted flex items-center gap-3"
            >
              <Grid3X3 size={18} className="text-muted-foreground" />
              Catégories
            </button>
            <button
              onClick={() => { setMenuOpen(false); setShowHidden(!showHidden); }}
              className="w-full text-left px-4 py-3 text-[15px] text-foreground hover:bg-muted flex items-center gap-3"
            >
              <EyeOff size={18} className="text-muted-foreground" />
              {showHidden ? "Produits actifs" : "Produits masqués"}
            </button>
          </div>
        </div>
      )}

      {/* 3-dot menu trigger - positioned in header area */}
      <div className="fixed top-0 right-0 z-[60] pt-3 pr-4">
        <button onClick={() => setMenuOpen(!menuOpen)} className="text-white p-1">
          <MoreVertical size={22} />
        </button>
      </div>

      {/* Title section */}
      <div className="py-4">
        <h2 className="text-[22px] font-bold text-foreground leading-tight">
          {showHidden ? "Produits masqués" : "Gestionnaire de produits"}
        </h2>
        <p className="text-[13px] text-muted-foreground mt-0.5">
          {filteredProducts.length} article{filteredProducts.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Search bar */}
      <div className="mb-4">
        <BaboomSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Rechercher un produit..."
        />
      </div>

      {/* Category filter */}
      <div className="mb-4">
        <Select value={filterCategoryId} onValueChange={setFilterCategoryId}>
          <SelectTrigger className="w-full rounded-full bg-muted/50 border-border text-[14px]">
            <SelectValue placeholder="Filtrer par catégorie" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les catégories</SelectItem>
            {categories?.map((cat) => (
              <SelectItem key={cat.id} value={cat.id}>
                {cat.icon} {cat.name}
              </SelectItem>
            ))}
            <SelectItem value="uncategorized">Sans catégorie</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Action buttons — WhatsApp Business style */}
      <div className="space-y-0 mb-6">
        {/* Ajouter un nouvel article */}
        <button
          onClick={openAdd}
          className="w-full flex items-center gap-4 py-4 border-b border-border"
        >
          <div className="w-[120px] h-[90px] rounded-lg bg-muted/50 flex items-center justify-center shrink-0">
            <Plus size={28} className="text-muted-foreground" />
          </div>
          <span className="text-[16px] font-medium text-foreground">Ajouter un nouvel article</span>
        </button>

        {/* Ajouter une collection (navigate to categories) */}
        <button
          onClick={() => navigate("/admin/categories")}
          className="w-full flex items-center gap-4 py-4 border-b border-border"
        >
          <div className="w-[120px] h-[90px] rounded-lg bg-muted/50 flex items-center justify-center shrink-0">
            <Plus size={28} className="text-muted-foreground" />
          </div>
          <span className="text-[16px] font-medium text-foreground">Ajouter une catégorie</span>
        </button>
      </div>

      {/* Products grouped by category */}
      <div className="space-y-6">
        {Object.entries(groupedProducts).map(([catName, catProducts]) => (
          <div key={catName}>
            {/* Category header */}
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[16px] font-bold text-foreground">{catName}</h3>
              <button
                onClick={() => {
                  const cat = categories?.find(c => c.name === catName);
                  if (cat) navigate(`/categories?cat=${cat.slug}&sub=all`);
                }}
                className="text-[14px] font-semibold text-primary bg-primary/10 rounded-full px-4 py-1.5"
              >
                Voir tout
              </button>
            </div>

            {/* Product list */}
            <div className="space-y-0">
              {catProducts.map((product) => (
                <div
                  key={product.id}
                  draggable
                  onDragStart={() => setDraggedId(product.id)}
                  onDragEnd={() => { setDraggedId(null); setDragOverId(null); }}
                  onDragOver={(e) => { e.preventDefault(); setDragOverId(product.id); }}
                  onDrop={(e) => { e.preventDefault(); handleDrop(catProducts, draggedId!, product.id); }}
                  className={`w-full flex items-center gap-3 py-3 border-b border-border text-left transition-opacity ${
                    draggedId === product.id ? "opacity-40" : ""
                  } ${dragOverId === product.id && draggedId !== product.id ? "border-t-2 border-t-primary" : ""}`}
                >
                  {/* Drag handle */}
                  <div className="shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground touch-none">
                    <GripVertical size={18} />
                  </div>

                  {/* Product image */}
                  <div
                    className="w-[110px] h-[85px] rounded-lg bg-muted/30 overflow-hidden shrink-0 cursor-pointer"
                    onClick={() => openEdit(product)}
                  >
                    {product.images?.[0] ? (
                      <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                        Pas d'image
                      </div>
                    )}
                  </div>

                  {/* Product info */}
                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => openEdit(product)}>
                    <p className="text-[15px] font-medium text-foreground truncate">{product.name}</p>
                    {product.description && (
                      <p className="text-[13px] text-muted-foreground truncate mt-0.5">{product.description}</p>
                    )}
                    <p className="text-[14px] text-muted-foreground mt-1">{formatPrice(product.price)}</p>
                  </div>

                  {/* Plus button */}
                  <div
                    className="shrink-0 w-10 h-10 rounded-full border border-border flex items-center justify-center cursor-pointer"
                    onClick={() => openEdit(product)}
                  >
                    <Plus size={20} className="text-foreground" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Uncategorized products */}
        {uncategorized.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[16px] font-bold text-foreground">Sans catégorie</h3>
              <button
                onClick={() => navigate("/admin/products")}
                className="text-[14px] font-semibold text-primary bg-primary/10 rounded-full px-4 py-1.5"
              >
                Voir tout
              </button>
            </div>
            <div className="space-y-0">
              {uncategorized.map((product) => (
                <div
                  key={product.id}
                  draggable
                  onDragStart={() => setDraggedId(product.id)}
                  onDragEnd={() => { setDraggedId(null); setDragOverId(null); }}
                  onDragOver={(e) => { e.preventDefault(); setDragOverId(product.id); }}
                  onDrop={(e) => { e.preventDefault(); handleDrop(uncategorized, draggedId!, product.id); }}
                  className={`w-full flex items-center gap-3 py-3 border-b border-border text-left transition-opacity ${
                    draggedId === product.id ? "opacity-40" : ""
                  } ${dragOverId === product.id && draggedId !== product.id ? "border-t-2 border-t-primary" : ""}`}
                >
                  <div className="shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground touch-none">
                    <GripVertical size={18} />
                  </div>
                  <div className="w-[110px] h-[85px] rounded-lg bg-muted/30 overflow-hidden shrink-0 cursor-pointer" onClick={() => openEdit(product)}>
                    {product.images?.[0] ? (
                      <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                        Pas d'image
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => openEdit(product)}>
                    <p className="text-[15px] font-medium text-foreground truncate">{product.name}</p>
                    {product.description && (
                      <p className="text-[13px] text-muted-foreground truncate mt-0.5">{product.description}</p>
                    )}
                    <p className="text-[14px] text-muted-foreground mt-1">{formatPrice(product.price)}</p>
                  </div>
                  <div className="shrink-0 w-10 h-10 rounded-full border border-border flex items-center justify-center cursor-pointer" onClick={() => openEdit(product)}>
                    <Plus size={20} className="text-foreground" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Edit / Add Dialog — WhatsApp Business Catalog style */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto p-0 gap-0 rounded-none sm:rounded-2xl bg-background">
          {/* Header bar */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-border sticky top-0 bg-background z-10">
            <div className="flex items-center gap-3">
              <button onClick={() => setIsDialogOpen(false)} className="text-foreground">
                <X size={22} />
              </button>
              <h2 className="text-[18px] font-medium text-foreground">
                {editingProduct ? "Modifier un article" : "Nouvel article"}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              {editingProduct && (
                <button
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="text-destructive text-[14px] font-medium"
                >
                  Supprimer
                </button>
              )}
              <button
                onClick={handleSubmit}
                disabled={isSaving}
                className="text-primary font-medium text-[15px] disabled:opacity-50"
              >
                {isSaving ? <Loader2 size={16} className="animate-spin" /> : "Enregistrer"}
              </button>
            </div>
          </div>

          <div className="h-[2px] bg-primary" />

          <div className="px-4 pt-4 pb-6 space-y-5">
            {/* Image upload area */}
            <div className="w-full">
              {form.images.length > 0 ? (
                <div className="relative w-full">
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {form.images.map((img, i) => (
                      <div key={i} className="relative shrink-0 w-[75%] aspect-square">
                        <img src={img} alt="" className="w-full h-full rounded-lg object-cover" />
                        <button
                          onClick={() => removeImage(i)}
                          className="absolute top-2 right-2 bg-foreground/60 text-background rounded-full w-6 h-6 flex items-center justify-center"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                    {form.images.length < 10 && (
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="shrink-0 w-[75%] aspect-square rounded-lg border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center text-muted-foreground gap-1"
                      >
                        <Plus size={24} />
                        <span className="text-[11px]">Ajouter</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full aspect-square rounded-lg bg-muted/40 border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center gap-3 text-muted-foreground"
                >
                  {uploading ? (
                    <Loader2 size={32} className="animate-spin" />
                  ) : (
                    <>
                      <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
                        <Upload size={24} />
                      </div>
                      <span className="text-sm font-medium">AJOUTER UNE PHOTO</span>
                    </>
                  )}
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={async (e) => {
                  const files = e.target.files;
                  if (!files || files.length === 0) return;
                  setUploading(true);
                  const newUrls: string[] = [];
                  for (const file of Array.from(files)) {
                    const ext = file.name.split(".").pop();
                    const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
                    const { error } = await supabase.storage.from("product-images").upload(path, file);
                    if (error) {
                      toast.error(`Erreur upload: ${error.message}`);
                      continue;
                    }
                    const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(path);
                    newUrls.push(urlData.publicUrl);
                  }
                  if (newUrls.length > 0) {
                    setForm((prev) => ({ ...prev, images: [...prev.images, ...newUrls] }));
                    toast.success(`${newUrls.length} image(s) uploadée(s)`);
                  }
                  setUploading(false);
                  e.target.value = "";
                }}
              />
              <div className="flex gap-2 mt-3">
                <Input
                  placeholder="Ou coller une URL d'image"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addImage())}
                  className="text-sm rounded-lg border-muted-foreground/30"
                />
                <Button type="button" variant="outline" size="sm" onClick={addImage} className="rounded-lg shrink-0">+</Button>
              </div>
            </div>

            {/* Form fields */}
            <div className="space-y-4">
              <fieldset className="border border-muted-foreground/30 rounded-lg px-3 pt-0 pb-2">
                <legend className="text-[12px] text-muted-foreground px-1">Nom de l'article (obligatoire)</legend>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full bg-transparent text-foreground text-[15px] outline-none"
                  maxLength={150}
                />
                <p className="text-right text-[11px] text-muted-foreground">{form.name.length}/150</p>
              </fieldset>

              <fieldset className="border border-muted-foreground/30 rounded-lg px-3 pt-0 pb-2">
                <legend className="text-[12px] text-muted-foreground px-1">Prix (facultatif)</legend>
                <div className="flex items-center gap-1">
                  <span className="text-[13px] text-muted-foreground">F CFA</span>
                  <input
                    type="number"
                    value={form.price || ""}
                    onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) }))}
                    className="w-full bg-transparent text-foreground text-[15px] outline-none"
                  />
                </div>
              </fieldset>

              {/* Sale Price Block */}
              <div className="border border-muted-foreground/30 rounded-lg px-3 py-3 space-y-3">
                <label className="flex items-center gap-2 text-[14px] text-foreground font-medium">
                  <Checkbox
                    checked={form.apply_sale}
                    onCheckedChange={(c) => setForm((f) => ({ ...f, apply_sale: !!c, sale_price: !!c ? f.sale_price : null }))}
                  />
                  <Tag size={14} className="text-destructive" />
                  Appliquer un prix réduit
                </label>
                {form.apply_sale && (
                  <div className="space-y-2">
                    <fieldset className="border border-muted-foreground/30 rounded-lg px-3 pt-0 pb-2">
                      <legend className="text-[12px] text-muted-foreground px-1">Prix réduit (FCFA)*</legend>
                      <div className="flex items-center gap-1">
                        <span className="text-[13px] text-muted-foreground">F CFA</span>
                        <input
                          type="number"
                          value={form.sale_price ?? ""}
                          onChange={(e) => setForm((f) => ({ ...f, sale_price: e.target.value ? Number(e.target.value) : null }))}
                          className="w-full bg-transparent text-foreground text-[15px] outline-none"
                        />
                      </div>
                    </fieldset>
                    {form.sale_price && form.price > 0 && form.sale_price < form.price && (
                      <p className="text-[13px] text-primary font-medium">
                        🏷️ -{Math.round((form.price - form.sale_price) / form.price * 100)}% • Économie : {formatPrice(form.price - form.sale_price)}
                      </p>
                    )}
                    {form.sale_price && form.price > 0 && form.sale_price >= form.price && (
                      <p className="text-[13px] text-destructive font-medium">
                        Le prix réduit doit être inférieur au prix normal
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Variants Block */}
              <div className="border border-muted-foreground/30 rounded-lg px-3 py-3 space-y-3">
                <label className="flex items-center gap-2 text-[14px] text-foreground font-medium">
                  <Checkbox
                    checked={form.has_variants}
                    onCheckedChange={(c) => setForm((f) => ({ ...f, has_variants: !!c }))}
                  />
                  Ce produit a des variantes
                </label>
                {form.has_variants && (
                  <ProductVariantsManager
                    key={editingProduct?.id || "new-product"}
                    variants={variants}
                    onChange={setVariants}
                    productId={editingProduct?.id}
                  />
                )}
              </div>

              <fieldset className="border border-muted-foreground/30 rounded-lg px-3 pt-0 pb-2">
                <legend className="text-[12px] text-muted-foreground px-1">Description (facultative)</legend>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full bg-transparent text-foreground text-[15px] outline-none resize-none"
                  maxLength={5000}
                />
                <p className="text-right text-[11px] text-muted-foreground">{form.description.length}/5000</p>
              </fieldset>

              <fieldset className="border border-muted-foreground/30 rounded-lg px-3 pt-0 pb-2">
                <legend className="text-[12px] text-muted-foreground px-1">Catégorie</legend>
                <Select value={form.category_id} onValueChange={(v) => setForm((f) => ({ ...f, category_id: v, subcategory_id: "" }))}>
                  <SelectTrigger className="border-0 shadow-none p-0 h-auto text-[15px] focus:ring-0">
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories?.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </fieldset>

              <fieldset className="border border-muted-foreground/30 rounded-lg px-3 pt-0 pb-2">
                <legend className="text-[12px] text-muted-foreground px-1">Sous-catégorie</legend>
                <Select value={form.subcategory_id} onValueChange={(v) => setForm((f) => ({ ...f, subcategory_id: v }))}>
                  <SelectTrigger className="border-0 shadow-none p-0 h-auto text-[15px] focus:ring-0">
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedCategory?.subcategories?.map((sc: any) => (
                      <SelectItem key={sc.id} value={sc.id}>{sc.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </fieldset>

              <fieldset className="border border-muted-foreground/30 rounded-lg px-3 pt-0 pb-2">
                <legend className="text-[12px] text-muted-foreground px-1">Taille du colis</legend>
                <Select value={form.parcel_size} onValueChange={(v) => setForm((f) => ({ ...f, parcel_size: v as "small" | "large" | "very_large" }))}>
                  <SelectTrigger className="border-0 shadow-none p-0 h-auto text-[15px] focus:ring-0">
                    <SelectValue placeholder="Sélectionner" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="small">Petit colis</SelectItem>
                    <SelectItem value="large">Gros colis</SelectItem>
                    <SelectItem value="very_large">Très grand colis</SelectItem>
                  </SelectContent>
                </Select>
              </fieldset>

              <div className="grid grid-cols-2 gap-3">
                <fieldset className="border border-muted-foreground/30 rounded-lg px-3 pt-0 pb-2">
                  <legend className="text-[12px] text-muted-foreground px-1">Stock</legend>
                  <input
                    type="number"
                    value={form.stock || ""}
                    onChange={(e) => setForm((f) => ({ ...f, stock: Number(e.target.value) }))}
                    className="w-full bg-transparent text-foreground text-[15px] outline-none"
                  />
                </fieldset>
                <fieldset className="border border-muted-foreground/30 rounded-lg px-3 pt-0 pb-2">
                  <legend className="text-[12px] text-muted-foreground px-1">Seuil d'alerte</legend>
                  <input
                    type="number"
                    value={form.stock_alert_threshold || ""}
                    onChange={(e) => setForm((f) => ({ ...f, stock_alert_threshold: Number(e.target.value) }))}
                    className="w-full bg-transparent text-foreground text-[15px] outline-none"
                  />
                </fieldset>
              </div>

              <div className="flex items-center justify-between py-2">
                <span className="text-[15px] text-foreground">Produit actif</span>
                <button
                  onClick={() => setForm((f) => ({ ...f, is_active: !f.is_active }))}
                  className={`w-12 h-7 rounded-full transition-colors ${form.is_active ? "bg-primary" : "bg-muted"} relative`}
                >
                  <div className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform ${form.is_active ? "left-[22px]" : "left-0.5"}`} />
                </button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent className="rounded-2xl max-w-[340px] p-6 gap-5">
          <AlertDialogHeader className="gap-3">
            <div className="mx-auto w-14 h-14 rounded-full bg-destructive/10 flex items-center justify-center">
              <AlertTriangle size={28} className="text-destructive" />
            </div>
            <AlertDialogTitle className="text-center text-[17px] font-bold text-foreground">
              Supprimer ce produit ?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-[14px] text-muted-foreground">
              Cette action est irréversible. Le produit{" "}
              <span className="font-semibold text-foreground">"{editingProduct?.name}"</span>{" "}
              sera définitivement supprimé.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-2 sm:flex-col">
            <AlertDialogAction
              onClick={() => {
                if (editingProduct) {
                  deleteMutation.mutate(editingProduct.id);
                  setIsDialogOpen(false);
                }
                setDeleteConfirmOpen(false);
              }}
              className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-xl h-11 text-[15px] font-medium"
            >
              Oui, supprimer
            </AlertDialogAction>
            <AlertDialogCancel className="w-full rounded-xl h-11 text-[15px] font-medium mt-0">
              Annuler
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminProducts;
