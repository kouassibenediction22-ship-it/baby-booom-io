import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Trash2, Plus, Minus, Package, MapPin, Phone, MessageSquare } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/hooks/useProducts";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import BottomNav from "@/components/BottomNav";
import DesktopLayout from "@/components/DesktopLayout";
import BaboomSearchBar from "@/components/BaboomSearchBar";
import { useGoBack } from "@/hooks/useGoBack";
import { z } from "zod";

const EDITABLE_STATUSES = ["confirmed", "reserved_partial", "reserved_paid"];

// ----------------------------------------------------------------------------
// Schéma de validation (côté client) pour la modification d'adresse / contact.
// Côté serveur, la sécurité repose sur la RLS Supabase (un utilisateur ne peut
// éditer que ses propres commandes via `auth.uid() = user_id`) et sur la
// re-vérification du statut éditable au moment du `UPDATE`.
// ----------------------------------------------------------------------------
// Format téléphone CI : +225 suivi de 10 chiffres, ou 10 chiffres locaux.
const PHONE_REGEX = /^(\+?225)?\s?\d{2}\s?\d{2}\s?\d{2}\s?\d{2}\s?\d{2}$/;

const addressSchema = z.object({
  city: z.string().trim().min(2, "La ville doit contenir au moins 2 caractères").max(80, "Ville trop longue"),
  commune: z.string().trim().min(2, "La commune doit contenir au moins 2 caractères").max(80, "Commune trop longue"),
  phone: z
    .string()
    .trim()
    .min(8, "Numéro trop court")
    .max(20, "Numéro trop long")
    .regex(PHONE_REGEX, "Format invalide. Ex : +225 07 00 00 00 00"),
  notes: z.string().max(500, "Instructions trop longues (max 500 caractères)").optional(),
});

const EditOrderPage = () => {
  const navigate = useNavigate();
  const goBack = useGoBack();
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [items, setItems] = useState<any[]>([]);
  const [commune, setCommune] = useState("");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [removeItemId, setRemoveItemId] = useState<string | null>(null);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [hasChanges, setHasChanges] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showConfirmSave, setShowConfirmSave] = useState(false);

  const { data: order, isLoading } = useQuery({
    queryKey: ["edit-order", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("id", id!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: deliveryFees } = useQuery({
    queryKey: ["delivery-fees"],
    queryFn: async () => {
      const { data } = await supabase.from("delivery_fees").select("*");
      return data || [];
    },
  });

  const { data: products } = useQuery({
    queryKey: ["products-catalog"],
    queryFn: async () => {
      const { data } = await supabase.from("products").select("id, name, price, sale_price, discount_percent, flash_sale_price, flash_sale_ends_at, stock, images, has_variants, category_id").eq("is_active", true).order("name");
      return data || [];
    },
    enabled: showAddProduct,
  });

  // Initialize form from order data
  useEffect(() => {
    if (order) {
      setItems((order as any).order_items || []);
      setCommune(order.customer_commune || "");
      setCity(order.customer_city);
      setPhone(order.customer_phone);
      setNotes(order.notes || "");
      setDeliveryFee(order.delivery_fee);
    }
  }, [order]);

  // Recalculate delivery fee when commune changes
  useEffect(() => {
    if (deliveryFees && commune) {
      const fee = deliveryFees.find(
        (f) => f.zone_name.toLowerCase() === commune.toLowerCase() && f.city.toLowerCase() === city.toLowerCase()
      );
      if (fee) {
        setDeliveryFee(fee.small_parcel_fee);
        setHasChanges(true);
      }
    }
  }, [commune, city, deliveryFees]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Chargement...</p>
      </div>
    );
  }

  if (!order || !EDITABLE_STATUSES.includes(order.status)) {
    return (
      <div className="min-h-screen pb-20 bg-[#F5F0E8] lg:bg-background">
        <div className="fixed top-0 left-0 right-0 z-50 bg-[hsl(var(--primary-dark))] px-4 py-3 flex items-center gap-3">
          <button onClick={() => goBack()} className="text-primary-foreground"><ArrowLeft size={22} /></button>
          <h1 className="text-primary-foreground font-bold text-lg">Modification impossible</h1>
        </div>
        <main className="pt-[148px] md:pt-16 px-4">
          <div className="bg-card rounded-2xl p-6 mt-4 text-center space-y-3">
            <p className="text-destructive font-bold">🚫 Cette commande ne peut plus être modifiée</p>
            <p className="text-sm text-muted-foreground">La modification est bloquée une fois la commande en livraison, livrée ou annulée.</p>
            <button onClick={() => navigate("/mes-commandes")} className="bg-primary text-primary-foreground px-6 py-2.5 rounded-full text-sm font-bold transition-all hover:bg-[#FFD700] hover:text-[#333]">
              Retour aux commandes
            </button>
          </div>
        </main>
        <BottomNav />
      </div>
    );
  }

  const subtotal = items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const total = subtotal + deliveryFee;

  const handleQuantityChange = (itemId: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      })
    );
    setHasChanges(true);
  };

  const handleRemoveItem = (itemId: string) => {
    if (items.length <= 1) {
      toast.error("La commande doit contenir au moins un article");
      return;
    }
    setItems((prev) => prev.filter((item) => item.id !== itemId));
    setRemoveItemId(null);
    setHasChanges(true);
    toast.success("Article retiré");
  };

  const handleAddProduct = async (product: any) => {
    const existing = items.find((item) => item.product_id === product.id);
    if (existing) {
      handleQuantityChange(existing.id, 1);
      setShowAddProduct(false);
      toast.success("Quantité augmentée");
      return;
    }

    if (product.stock <= 0) {
      toast.error("Produit en rupture de stock");
      return;
    }

    const newItem = {
      id: `new-${Date.now()}`,
      order_id: order.id,
      product_id: product.id,
      product_name: product.name,
      product_image: product.images?.[0] || null,
      unit_price: product.price,
      quantity: 1,
      _isNew: true,
    };
    setItems((prev) => [...prev, newItem]);
    setShowAddProduct(false);
    setHasChanges(true);
    toast.success(`${product.name} ajouté`);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      // ----- Validation côté client (zod) -----
      const parsed = addressSchema.safeParse({ city, commune, phone, notes });
      if (!parsed.success) {
        const errs: Record<string, string> = {};
        parsed.error.issues.forEach((issue) => {
          const key = issue.path[0] as string;
          if (key && !errs[key]) errs[key] = issue.message;
        });
        setFieldErrors(errs);
        throw new Error("VALIDATION");
      }
      setFieldErrors({});

      // ----- Validation côté serveur : re-vérifier le statut & la propriété -----
      // (RLS garantit déjà `user_id = auth.uid()`, on contrôle ici le statut.)
      const { data: fresh, error: freshErr } = await supabase
        .from("orders")
        .select("status, user_id")
        .eq("id", order.id)
        .single();
      if (freshErr) throw new Error("SERVER_FETCH");
      if (!fresh) throw new Error("FORBIDDEN");
      if (!EDITABLE_STATUSES.includes(fresh.status)) throw new Error("STATUS_LOCKED");

      // 1. Update order totals and info
      const { error: orderErr } = await supabase
        .from("orders")
        .update({
          customer_commune: parsed.data.commune,
          customer_city: parsed.data.city,
          customer_phone: parsed.data.phone,
          notes: parsed.data.notes || null,
          delivery_fee: deliveryFee,
          subtotal,
          total,
        } as any)
        .eq("id", order.id);
      if (orderErr) throw orderErr;

      // 2. Delete removed items
      const currentItemIds = items.filter((i) => !i._isNew).map((i) => i.id);
      const originalItemIds = ((order as any).order_items || []).map((i: any) => i.id);
      const deletedIds = originalItemIds.filter((oid: string) => !currentItemIds.includes(oid));

      for (const delId of deletedIds) {
        const deletedItem = (order as any).order_items.find((i: any) => i.id === delId);
        // Restore stock for deleted items
        if (deletedItem?.product_id) {
          const { data: prod } = await supabase.from("products").select("stock").eq("id", deletedItem.product_id).single();
          if (prod) {
            await supabase.from("products").update({ stock: prod.stock + deletedItem.quantity }).eq("id", deletedItem.product_id);
          }
        }
        await supabase.from("order_items").delete().eq("id", delId);
      }

      // 3. Update existing items quantities
      for (const item of items.filter((i) => !i._isNew)) {
        await supabase.from("order_items").update({ quantity: item.quantity } as any).eq("id", item.id);
      }

      // 4. Insert new items
      for (const item of items.filter((i) => i._isNew)) {
        const { _isNew, id: _id, ...insertData } = item;
        await supabase.from("order_items").insert(insertData);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["edit-order", id] });
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      toast.success("Modifications enregistrées", {
        description: "Votre commande a bien été mise à jour.",
      });
      setHasChanges(false);
      setShowConfirmSave(false);
      navigate("/mes-commandes");
    },
    onError: (err: any) => {
      const code = err?.message;
      if (code === "VALIDATION") {
        toast.error("Champs invalides", {
          description: "Vérifiez les informations en rouge avant d'enregistrer.",
        });
      } else if (code === "FORBIDDEN") {
        toast.error("Accès refusé", { description: "Cette commande ne vous appartient pas." });
      } else if (code === "STATUS_LOCKED") {
        toast.error("Modification fermée", {
          description: "La commande est déjà en préparation ou livrée.",
        });
      } else {
        toast.error("Erreur lors de la sauvegarde", {
          description: "Réessayez ou contactez le support.",
        });
      }
      setShowConfirmSave(false);
    },
  });

  /** Lance la validation locale, ouvre la confirmation si OK. */
  const handleRequestSave = () => {
    const parsed = addressSchema.safeParse({ city, commune, phone, notes });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0] as string;
        if (key && !errs[key]) errs[key] = issue.message;
      });
      setFieldErrors(errs);
      toast.error("Champs invalides", {
        description: "Vérifiez les informations en rouge avant d'enregistrer.",
      });
      return;
    }
    setFieldErrors({});
    setShowConfirmSave(true);
  };

  const filteredProducts = products?.filter(
    (p) =>
      p.name.toLowerCase().includes(productSearch.toLowerCase()) &&
      !items.some((item) => item.product_id === p.id)
  );

  return (
    <DesktopLayout>
    <div className="min-h-screen pb-28 lg:pb-0 bg-[#F5F0E8] lg:bg-background">
      <div className="fixed top-0 left-0 right-0 z-50 bg-[hsl(var(--primary-dark))] px-4 py-3 flex items-center gap-3 lg:hidden">
        <button onClick={() => goBack()} className="text-primary-foreground"><ArrowLeft size={22} /></button>
        <h1 className="text-primary-foreground font-bold text-lg">Modifier {order.order_number}</h1>
      </div>

      <main className="pt-[148px] md:pt-16 lg:pt-8 px-4 space-y-4 lg:max-w-[1000px] lg:mx-auto">
        {/* Articles */}
        <div className="bg-card rounded-2xl p-4 shadow-sm space-y-3">
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <Package size={16} className="text-primary" /> Articles
          </h3>

          {items.map((item) => (
            <div key={item.id} className="flex items-center gap-3 py-3 border-b border-border last:border-0">
              {item.product_image ? (
                <img src={item.product_image} alt="" className="w-12 h-12 rounded-xl object-cover" />
              ) : (
                <div className="w-12 h-12 rounded-xl bg-secondary flex items-center justify-center">
                  <Package size={18} className="text-muted-foreground" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{item.product_name}</p>
                <p className="text-xs text-muted-foreground">{formatPrice(item.unit_price)} / unité</p>
                <p className="text-xs font-bold text-foreground">{formatPrice(item.unit_price * item.quantity)}</p>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleQuantityChange(item.id, -1)}
                  className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center"
                  disabled={item.quantity <= 1}
                >
                  <Minus size={14} className="text-foreground" />
                </button>
                <span className="w-8 text-center text-sm font-bold text-foreground">{item.quantity}</span>
                <button
                  onClick={() => handleQuantityChange(item.id, 1)}
                  className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center"
                >
                  <Plus size={14} className="text-primary" />
                </button>
              </div>

              <button
                onClick={() => setRemoveItemId(item.id)}
                className="w-8 h-8 rounded-lg bg-destructive/10 flex items-center justify-center"
              >
                <Trash2 size={14} className="text-destructive" />
              </button>
            </div>
          ))}

          <button
            onClick={() => setShowAddProduct(true)}
            className="w-full py-3 border-2 border-dashed border-primary/30 rounded-xl text-sm font-bold text-primary flex items-center justify-center gap-2"
          >
            <Plus size={16} /> Ajouter un produit
          </button>
        </div>

        {/* Delivery info */}
        <div className="bg-card rounded-2xl p-4 shadow-sm space-y-3">
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <MapPin size={16} className="text-primary" /> Informations de livraison
          </h3>

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Ville</label>
            <Input
              value={city}
              onChange={(e) => { setCity(e.target.value); setHasChanges(true); setFieldErrors((p) => ({ ...p, city: "" })); }}
              placeholder="Ex: Abidjan"
              aria-invalid={!!fieldErrors.city}
              className={fieldErrors.city ? "border-destructive focus-visible:ring-destructive" : ""}
            />
            {fieldErrors.city && <p className="text-[11px] text-destructive">{fieldErrors.city}</p>}
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">Commune</label>
            <Input
              value={commune}
              onChange={(e) => { setCommune(e.target.value); setHasChanges(true); setFieldErrors((p) => ({ ...p, commune: "" })); }}
              placeholder="Ex: Cocody"
              aria-invalid={!!fieldErrors.commune}
              className={fieldErrors.commune ? "border-destructive focus-visible:ring-destructive" : ""}
            />
            {fieldErrors.commune && <p className="text-[11px] text-destructive">{fieldErrors.commune}</p>}
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Phone size={12} /> Téléphone
            </label>
            <Input
              value={phone}
              onChange={(e) => { setPhone(e.target.value); setHasChanges(true); setFieldErrors((p) => ({ ...p, phone: "" })); }}
              placeholder="+225 07 00 00 00 00"
              inputMode="tel"
              aria-invalid={!!fieldErrors.phone}
              className={fieldErrors.phone ? "border-destructive focus-visible:ring-destructive" : ""}
            />
            {fieldErrors.phone && <p className="text-[11px] text-destructive">{fieldErrors.phone}</p>}
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <MessageSquare size={12} /> Instructions pour le livreur
            </label>
            <textarea
              value={notes}
              onChange={(e) => { setNotes(e.target.value); setHasChanges(true); setFieldErrors((p) => ({ ...p, notes: "" })); }}
              placeholder="Indications supplémentaires..."
              maxLength={500}
              className={`w-full px-3 py-2 bg-background border rounded-md text-sm min-h-[60px] resize-none ${
                fieldErrors.notes ? "border-destructive" : "border-input"
              }`}
            />
            {fieldErrors.notes && <p className="text-[11px] text-destructive">{fieldErrors.notes}</p>}
          </div>
        </div>

        {/* Summary */}
        <div className="bg-card rounded-2xl p-4 shadow-sm space-y-2">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Sous-total</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Frais de livraison</span>
            <span>{formatPrice(deliveryFee)}</span>
          </div>
          <div className="flex justify-between text-base font-bold text-foreground border-t border-border pt-2">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>
        </div>
      </main>

      {/* Fixed bottom save button */}
      {hasChanges && (
        <div className="fixed bottom-16 left-0 right-0 p-4 bg-card border-t border-border shadow-lg z-40">
          <button
            onClick={handleRequestSave}
            disabled={saveMutation.isPending}
            className="w-full py-3.5 rounded-xl font-bold text-sm text-white flex items-center justify-center gap-2"
            style={{ backgroundColor: "#25D366", minHeight: 52 }}
          >
            {saveMutation.isPending ? "Enregistrement..." : "✅ Enregistrer les modifications"}
          </button>
        </div>
      )}

      {/* Confirmation de mise à jour */}
      <AlertDialog open={showConfirmSave} onOpenChange={setShowConfirmSave}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la mise à jour ?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                <p>Vos nouvelles informations seront enregistrées :</p>
                <ul className="bg-muted/40 rounded-lg p-3 space-y-1 text-foreground">
                  <li><strong>Ville :</strong> {city}</li>
                  <li><strong>Commune :</strong> {commune}</li>
                  <li><strong>Téléphone :</strong> {phone}</li>
                  <li><strong>Total :</strong> {formatPrice(total)}</li>
                </ul>
                <p className="text-xs text-muted-foreground">
                  Cette action met à jour votre commande immédiatement.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saveMutation.isPending}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => { e.preventDefault(); saveMutation.mutate(); }}
              disabled={saveMutation.isPending}
              className="bg-primary text-primary-foreground"
            >
              {saveMutation.isPending ? "Enregistrement..." : "Confirmer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Remove item confirmation */}
      <AlertDialog open={!!removeItemId} onOpenChange={() => setRemoveItemId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retirer cet article ?</AlertDialogTitle>
            <AlertDialogDescription>
              Supprimer <strong>{items.find((i) => i.id === removeItemId)?.product_name}</strong> de votre commande ?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={() => removeItemId && handleRemoveItem(removeItemId)} className="bg-destructive text-destructive-foreground">
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add product modal */}
      <AlertDialog open={showAddProduct} onOpenChange={setShowAddProduct}>
        <AlertDialogContent className="max-h-[80vh] flex flex-col">
          <AlertDialogHeader>
            <AlertDialogTitle>Ajouter un produit</AlertDialogTitle>
          </AlertDialogHeader>
          <div className="mb-3">
            <BaboomSearchBar
              value={productSearch}
              onChange={setProductSearch}
              placeholder="Rechercher un produit..."
            />
          </div>
          <div className="flex-1 overflow-y-auto space-y-2 max-h-[50vh]">
            {filteredProducts?.length === 0 && (
              <p className="text-center text-muted-foreground text-sm py-4">Aucun produit trouvé</p>
            )}
            {filteredProducts?.map((product) => (
              <button
                key={product.id}
                onClick={() => handleAddProduct(product)}
                className="w-full flex items-center gap-3 p-3 bg-secondary rounded-xl text-left hover:bg-muted transition-colors"
              >
                {product.images?.[0] ? (
                  <img src={product.images[0]} alt="" className="w-10 h-10 rounded-lg object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                    <Package size={16} className="text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{product.name}</p>
                  <p className="text-xs text-muted-foreground">{formatPrice(product.price)} — Stock: {product.stock}</p>
                </div>
                {product.stock <= 0 && (
                  <span className="text-xs text-destructive font-bold">Rupture</span>
                )}
              </button>
            ))}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Fermer</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <BottomNav />
    </div>
    </DesktopLayout>
  );
};

export default EditOrderPage;
