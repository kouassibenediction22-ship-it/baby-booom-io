import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/hooks/useProducts";
import { toast } from "sonner";
import { X, Plus, Minus, Trash2, Package, RefreshCw, Sparkles, Pencil, Calendar as CalendarIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import BaboomSearchBar from "@/components/BaboomSearchBar";
import type { Database } from "@/integrations/supabase/types";

type OrderStatus = Database["public"]["Enums"]["order_status"];
type PaymentMethod = "orange_money" | "wave" | "mtn_money" | "cash" | "";
type DeliveryOption = "livraison" | "expedition" | "reservation";

type ManualOrderItem = {
  product_id: string;
  product_name: string;
  product_image: string | null;
  unit_price: number;
  quantity: number;
  parcel_size?: "small" | "large" | null;
};

interface ManualOrderSheetProps {
  onClose: () => void;
  onSuccess?: () => void;
}

/**
 * Bottom-sheet réutilisable : création manuelle d'une commande.
 * Sélection produits + infos client + livraison + paiement + statut.
 * Insère dans `orders` + `order_items` (Supabase).
 */
const ManualOrderSheet = ({ onClose, onSuccess }: ManualOrderSheetProps) => {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("+225 ");
  const [customerCity, setCustomerCity] = useState("Abidjan");
  const [customerCommune, setCustomerCommune] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("0");
  const [notes, setNotes] = useState("");
  const [deliveryDate, setDeliveryDate] = useState<Date | undefined>(undefined);
  const [orderStatus, setOrderStatus] = useState<OrderStatus>("received");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("");
  const [deliveryOption, setDeliveryOption] = useState<DeliveryOption>("livraison");
  const [orderItems, setOrderItems] = useState<ManualOrderItem[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Indique si le tarif a été édité manuellement par l'admin
  const [isFeeManual, setIsFeeManual] = useState(false);

  const { data: products } = useQuery({
    queryKey: ["manual-order-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, price, sale_price, images, stock, parcel_size")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  // Frais de livraison Abidjan : on prend le tarif "petit colis" le plus représentatif (1500 FCFA)
  const { data: deliveryFees } = useQuery({
    queryKey: ["manual-order-delivery-fees", customerCommune, customerCity],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("delivery_fees")
        .select("zone_name, city, small_parcel_fee");
      if (error) throw error;
      return data;
    },
  });

  // Calcul automatique des frais selon l'option choisie
  useEffect(() => {
    // Si l'admin a édité manuellement, on ne recalcule pas automatiquement
    if (isFeeManual) return;
    if (deliveryOption === "reservation") {
      setDeliveryFee("0");
      return;
    }
    if (deliveryOption === "expedition") {
      // Tarif forfaitaire expédition intérieur du pays
      setDeliveryFee("3000");
      return;
    }
    // Livraison Abidjan : essai de match par commune, sinon tarif par défaut
    if (deliveryOption === "livraison") {
      const commune = customerCommune.trim().toLowerCase();
      const match = deliveryFees?.find(
        (f) => commune && f.zone_name.toLowerCase().includes(commune),
      );
      setDeliveryFee(String(match?.small_parcel_fee ?? 1500));
    }
  }, [deliveryOption, customerCommune, deliveryFees, isFeeManual]);

  // Quand l'option de livraison change, on revient en mode auto
  useEffect(() => {
    setIsFeeManual(false);
  }, [deliveryOption]);

  // Recalcul manuel: réinitialise le mode auto
  const recalcDeliveryFee = () => {
    setIsFeeManual(false);
  };

  const filteredProducts = products?.filter(
    (p) =>
      productSearch.length >= 2 &&
      p.name.toLowerCase().includes(productSearch.toLowerCase()) &&
      !orderItems.find((oi) => oi.product_id === p.id),
  );

  const addProduct = (product: NonNullable<typeof products>[number]) => {
    setOrderItems((prev) => [
      ...prev,
      {
        product_id: product.id,
        product_name: product.name,
        product_image: product.images?.[0] || null,
        unit_price: product.sale_price || product.price,
        parcel_size: (product as { parcel_size?: "small" | "large" | null }).parcel_size ?? "small",
        quantity: 1,
      },
    ]);
    setProductSearch("");
  };

  const updateQuantity = (idx: number, delta: number) =>
    setOrderItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, quantity: Math.max(1, it.quantity + delta) } : it)),
    );

  const removeItem = (idx: number) =>
    setOrderItems((prev) => prev.filter((_, i) => i !== idx));

  const subtotal = orderItems.reduce((s, it) => s + it.unit_price * it.quantity, 0);
  const total = subtotal + parseInt(deliveryFee || "0");

  // Détection automatique de la taille du colis :
  // Si au moins un article est "gros colis", la commande entière est "Gros colis".
  const cartParcelType: "petit" | "gros" = orderItems.some(
    (it) => it.parcel_size === "large",
  )
    ? "gros"
    : "petit";

  const handleSubmit = async () => {
    if (!customerName.trim() || !customerPhone.trim() || orderItems.length === 0) {
      toast.error("Remplissez le nom, téléphone et ajoutez au moins un article");
      return;
    }
    setIsSubmitting(true);
    try {
      const deliveryOptionLabel: Record<DeliveryOption, string> = {
        livraison: "Livraison",
        expedition: "Expédition",
        reservation: "Réservation",
      };
      const composedNotes = [
        `Option: ${deliveryOptionLabel[deliveryOption]}`,
        notes?.trim() || null,
      ]
        .filter(Boolean)
        .join(" — ");
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          customer_city: customerCity || "Abidjan",
          customer_commune: customerCommune || null,
          delivery_fee: parseInt(deliveryFee || "0"),
          subtotal,
          total,
          order_number: "",
          status: orderStatus,
          payment_method: paymentMethod || null,
          delivery_date: deliveryDate ? format(deliveryDate, "yyyy-MM-dd") : null,
            notes: composedNotes || null,
          user_id: null,
        })
        .select("id")
        .single();
      if (orderError) throw orderError;

      const items = orderItems.map((it) => ({
        order_id: order.id,
        product_id: it.product_id,
        product_name: it.product_name,
        product_image: it.product_image,
        quantity: it.quantity,
        unit_price: it.unit_price,
      }));
      const { error: itemsError } = await supabase.from("order_items").insert(items);
      if (itemsError) throw itemsError;

      toast.success("Commande créée avec succès !");
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error("Manual order error:", err);
      toast.error("Erreur lors de la création de la commande");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div
        className="relative bg-white rounded-t-2xl max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-[#D1D5DB]" />
        </div>
        <button onClick={onClose} className="absolute top-3 right-4 text-[#667781]" aria-label="Fermer">
          <X size={22} />
        </button>

        <div className="px-5 pb-6 space-y-4">
          <h3 className="font-bold text-[18px] text-[#111B21]">Nouvelle commande manuelle</h3>

          {/* Customer info */}
          <div className="space-y-3">
            <Input
              placeholder="Nom du client *"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="text-[15px]"
            />
            <Input
              placeholder="Téléphone *"
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="text-[15px]"
            />
            <Input
              placeholder="Ville"
              value={customerCity}
              onChange={(e) => setCustomerCity(e.target.value)}
              className="text-[15px]"
            />
            <Input
              placeholder="Commune / Quartier"
              value={customerCommune}
              onChange={(e) => setCustomerCommune(e.target.value)}
              className="text-[15px]"
            />
            <select
              value={deliveryOption}
              onChange={(e) => setDeliveryOption(e.target.value as DeliveryOption)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-[15px]"
              aria-label="Option de livraison"
            >
              <option value="livraison">Option: Livraison</option>
              <option value="expedition">Option: Expédition</option>
              <option value="reservation">Option: Réservation</option>
            </select>
            {/* Taille du colis détectée automatiquement à partir des articles */}
            {(deliveryOption === "livraison" || deliveryOption === "expedition") && (
              <div className="flex items-center justify-between rounded-md border border-input bg-background px-3 py-2">
                <div className="flex flex-col">
                  <span className="text-[12px] text-[#667781]">Taille du colis</span>
                  <span className="text-[15px] font-semibold text-[#111B21]">
                    {orderItems.length === 0
                      ? "—"
                      : cartParcelType === "gros"
                        ? "Gros colis"
                        : "Petit colis"}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0E7490] bg-[#CFFAFE] px-2 py-0.5 rounded-full">
                  <Sparkles size={11} /> Détecté auto
                </span>
              </div>
            )}
            {/* Frais de livraison éditables */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[13px] font-medium text-[#111B21]">
                  Frais (
                  {deliveryOption === "expedition"
                    ? "Expédition"
                    : deliveryOption === "reservation"
                      ? "Réservation"
                      : "Livraison"}
                  )
                </label>
                {isFeeManual ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B45309] bg-[#FEF3C7] px-2 py-0.5 rounded-full">
                    <Pencil size={11} /> Modifié manuellement
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0E7490] bg-[#CFFAFE] px-2 py-0.5 rounded-full">
                    <Sparkles size={11} /> Recalculé auto
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={deliveryFee}
                  onChange={(e) => {
                    setDeliveryFee(e.target.value);
                    setIsFeeManual(true);
                  }}
                  className="text-[15px] flex-1"
                  placeholder="Montant en FCFA"
                />
                <button
                  type="button"
                  onClick={recalcDeliveryFee}
                  disabled={!isFeeManual}
                  className="h-10 px-3 rounded-md border border-input bg-background text-[12px] font-medium text-[#075E54] inline-flex items-center gap-1 disabled:opacity-40"
                  aria-label="Recalculer automatiquement"
                  title="Recalculer automatiquement"
                >
                  <RefreshCw size={14} /> Auto
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={orderStatus}
                onChange={(e) => setOrderStatus(e.target.value as OrderStatus)}
                className="h-10 rounded-md border border-input bg-background px-3 text-[15px]"
                aria-label="Statut de la commande"
              >
                <option value="received">Statut: Nouvelle</option>
                <option value="confirmed">Statut: Confirmée</option>
                <option value="preparing">Statut: En préparation</option>
                <option value="delivering">Statut: En livraison</option>
                <option value="delivered">Statut: Livrée</option>
                <option value="reserved_partial">Statut: Réservée partiel</option>
                <option value="reserved_paid">Statut: Réservée payée</option>
                <option value="postponed">Statut: Reportée</option>
                <option value="cancelled">Statut: Annulée</option>
              </select>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="h-10 rounded-md border border-input bg-background px-3 text-[15px]"
                aria-label="Mode de paiement"
              >
                <option value="">Paiement (aucun)</option>
                <option value="cash">Espèces</option>
                <option value="orange_money">Orange Money</option>
                <option value="wave">Wave</option>
                <option value="mtn_money">MTN Money</option>
              </select>
            </div>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className={cn(
                    "h-10 w-full justify-start text-left font-normal text-[15px]",
                    !deliveryDate && "text-muted-foreground",
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {deliveryDate
                    ? format(deliveryDate, "EEEE d MMMM yyyy", { locale: fr })
                    : "Date de livraison"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={deliveryDate}
                  onSelect={setDeliveryDate}
                  disabled={(date) =>
                    date < new Date(new Date().setHours(0, 0, 0, 0))
                  }
                  initialFocus
                  locale={fr}
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Product search */}
          <div className="space-y-2">
            <label className="text-[13px] font-bold text-[#111B21]">Ajouter des articles</label>
            <BaboomSearchBar
              value={productSearch}
              onChange={setProductSearch}
              placeholder="Rechercher un produit..."
            />
            {filteredProducts && filteredProducts.length > 0 && (
              <div className="bg-[#F0F2F5] rounded-xl max-h-[200px] overflow-y-auto">
                {filteredProducts.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => addProduct(p)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-white/60 transition-colors text-left"
                  >
                    <div className="w-9 h-9 rounded-lg overflow-hidden bg-white shrink-0">
                      {p.images?.[0] ? (
                        <img src={p.images[0]} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package size={14} className="text-[#667781]" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-[#111B21] truncate">{p.name}</p>
                      <p className="text-[11px] text-[#667781]">
                        {formatPrice(p.sale_price || p.price)} · Stock: {p.stock}
                      </p>
                    </div>
                    <Plus size={18} className="text-[#25D366] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Order items */}
          {orderItems.length > 0 && (
            <div className="space-y-2">
              <label className="text-[13px] font-bold text-[#111B21]">
                Articles ({orderItems.length})
              </label>
              {orderItems.map((item, idx) => (
                <div
                  key={item.product_id}
                  className="flex items-center gap-3 bg-[#F0F2F5] rounded-xl p-3"
                >
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-white shrink-0">
                    {item.product_image ? (
                      <img src={item.product_image} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package size={14} className="text-[#667781]" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-[#111B21] truncate">
                      {item.product_name}
                    </p>
                    <p className="text-[12px] text-[#667781]">{formatPrice(item.unit_price)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateQuantity(idx, -1)}
                      className="w-7 h-7 rounded-full bg-white flex items-center justify-center"
                      aria-label="Diminuer"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="text-[14px] font-bold w-6 text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(idx, 1)}
                      className="w-7 h-7 rounded-full bg-white flex items-center justify-center"
                      aria-label="Augmenter"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <button
                    onClick={() => removeItem(idx)}
                    className="text-[#FF3B30]"
                    aria-label="Retirer"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Total */}
          {orderItems.length > 0 && (
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 space-y-2">
              <div className="flex justify-between text-[16px]">
                <span className="text-[#667781]">Sous-total</span>
                <span className="font-bold">{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[16px]">
                <span className="text-[#667781] inline-flex items-center gap-1.5">
                  {deliveryOption === "expedition"
                    ? "Expédition"
                    : deliveryOption === "reservation"
                      ? "Réservation"
                      : "Livraison"}
                  {isFeeManual ? (
                    <Pencil size={12} className="text-[#B45309]" aria-label="Modifié manuellement" />
                  ) : (
                    <Sparkles size={12} className="text-[#0E7490]" aria-label="Recalculé automatiquement" />
                  )}
                </span>
                <span className="font-bold">
                  {parseInt(deliveryFee || "0") > 0
                    ? formatPrice(parseInt(deliveryFee))
                    : "Gratuit"}
                </span>
              </div>
              <div className="flex justify-between text-[18px] pt-2 border-t border-[#E5E7EB]">
                <span className="font-bold text-[#075E54]">Total</span>
                <span className="font-bold text-[#075E54]">{formatPrice(total)}</span>
              </div>
            </div>
          )}

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || orderItems.length === 0}
            className="w-full py-4 rounded-xl bg-[#25D366] text-white font-bold text-[16px] disabled:opacity-50 active:scale-[0.97] transition-transform"
          >
            {isSubmitting ? "Création..." : "Créer la commande"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ManualOrderSheet;