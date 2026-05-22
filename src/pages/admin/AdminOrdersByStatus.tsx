import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/hooks/useProducts";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";
import { ArrowLeft, SlidersHorizontal, Plus, X, Check, CheckCheck, Truck, Calendar, CreditCard, Wallet, MessageCircle, Package, Minus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import BaboomSearchBar from "@/components/BaboomSearchBar";
import AddOrderFab from "@/components/AddOrderFab";

type OrderStatus = Database["public"]["Enums"]["order_status"];

type OrderRow = Database["public"]["Tables"]["orders"]["Row"] & {
  order_items: Database["public"]["Tables"]["order_items"]["Row"][];
};

const STATUS_SECTIONS = [
  {
    title: "",
    statuses: ["received"] as OrderStatus[],
    dotColor: "#25D366",
  },
  {
    title: "Livraison En Cours",
    statuses: ["confirmed", "preparing", "delivering"] as OrderStatus[],
    dotColor: "#FFA500",
  },
  {
    title: "Réservées",
    statuses: ["reserved_partial", "reserved_paid"] as OrderStatus[],
    dotColor: "#FFA500",
  },
  {
    title: "Livrées",
    statuses: ["delivered"] as OrderStatus[],
    dotColor: "#9E9E9E",
  },
  {
    title: "Annulées",
    statuses: ["cancelled"] as OrderStatus[],
    dotColor: "#FF3B30",
  },
];

const statusLabels: Record<OrderStatus, string> = {
  received: "Nouvelle",
  confirmed: "Confirmée",
  preparing: "En préparation",
  reserved_partial: "Réservée partiel",
  reserved_paid: "Réservée payée",
  delivering: "En livraison",
  delivered: "Livrée",
  postponed: "Reportée",
  cancelled: "Annulée",
};

const statusPillColors: Record<OrderStatus, string> = {
  received: "bg-[#25D366] text-white",
  confirmed: "bg-emerald-500 text-white",
  preparing: "bg-yellow-500 text-white",
  reserved_partial: "bg-orange-500 text-white",
  reserved_paid: "bg-green-600 text-white",
  delivering: "bg-sky-500 text-white",
  delivered: "bg-gray-400 text-white",
  postponed: "bg-slate-500 text-white",
  cancelled: "bg-red-500 text-white",
};

function formatTimestamp(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 0) return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  if (diffDays === 1) return "Hier";
  if (diffDays < 7) return d.toLocaleDateString("fr-FR", { weekday: "short" });
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

// ─── ORDER ROW (Telegram chat style) ────────────────────────
const OrderRow = ({
  order,
  dotColor,
  isNew,
  onClick,
}: {
  order: OrderRow;
  dotColor: string;
  isNew: boolean;
  onClick: () => void;
}) => {
  const firstImage = order.order_items?.[0]?.product_image;
  const itemsPreview = order.order_items?.map((i) => i.product_name).join(", ") || "";

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-[14px] py-[10px] bg-white hover:bg-[#f5f6f6] active:bg-[#eef0f1] transition-colors text-left"
    >
      {/* Avatar */}
      <div className="relative shrink-0">
        <div className="w-[52px] h-[52px] rounded-full overflow-hidden bg-[#DFE5E7]">
          {firstImage ? (
            <img src={firstImage} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-lg font-bold text-[#667781]">
              {order.customer_name?.charAt(0)?.toUpperCase() || "?"}
            </div>
          )}
        </div>
        <div
          className="absolute bottom-0 right-0 w-[12px] h-[12px] rounded-full border-2 border-white"
          style={{ backgroundColor: dotColor }}
        />
      </div>

      {/* Center content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-[15px] text-[#111B21] truncate">
            {order.customer_phone}
          </span>
          <span className="text-[11px] text-[#667781] shrink-0">
            {formatTimestamp(order.created_at)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 mt-0.5">
          <span className="text-[13px] text-[#667781] truncate" style={{ maxWidth: "calc(100% - 32px)" }}>
            ✓ #{order.order_number} · {itemsPreview}
          </span>
          {isNew && (
            <span className="shrink-0 w-5 h-5 rounded-full bg-[#25D366] text-white text-[11px] font-bold flex items-center justify-center">
              1
            </span>
          )}
        </div>
      </div>
    </button>
  );
};

// ─── BOTTOM SHEET ───────────────────────────────────────────
const OrderDetailSheet = ({
  order,
  onClose,
  onAction,
}: {
  order: OrderRow;
  onClose: () => void;
  onAction: (order: OrderRow, type: string) => void;
}) => {
  return (
    <div className="fixed inset-0 z-[100] flex flex-col justify-end" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <div
        className="relative bg-white rounded-t-2xl max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-[#D1D5DB]" />
        </div>
        <button onClick={onClose} className="absolute top-3 right-4 text-[#667781]">
          <X size={22} />
        </button>

        <div className="px-5 pb-6 space-y-5">
          {/* Header */}
          <div>
            <h3 className="font-bold text-[18px] text-[#111B21]">{order.customer_phone}</h3>
            <p className="text-[13px] text-[#667781]">#{order.order_number}</p>
            <span className={`inline-block mt-2 text-[12px] font-bold px-3 py-1 rounded-full ${statusPillColors[order.status]}`}>
              {statusLabels[order.status]}
            </span>
          </div>

          {/* Articles */}
          <div>
            <h4 className="font-bold text-[14px] text-[#111B21] mb-2">Articles commandés</h4>
            <div className="space-y-2">
              {order.order_items?.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#F0F2F5] shrink-0">
                    {item.product_image ? (
                      <img src={item.product_image} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] text-[#667781]"><Package size={12} /></div>
                    )}
                  </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-[#111B21] font-medium truncate">{item.product_name}</p>
                      {((item as any).variant_size || (item as any).variant_color || (item as any).variant_gender) && (
                        <p className="text-[11px] text-[#667781]">
                          {[(item as any).variant_size, (item as any).variant_color, (item as any).variant_gender].filter(Boolean).join(" / ")}
                        </p>
                      )}
                      <p className="text-[12px] text-[#667781]">×{item.quantity} — {formatPrice(item.unit_price)}</p>
                    </div>
                  <span className="text-[13px] font-bold text-[#111B21] shrink-0">{formatPrice(item.unit_price * item.quantity)}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Livraison */}
          <div>
            <h4 className="font-bold text-[14px] text-[#111B21] mb-1">Livraison</h4>
            <p className="text-[13px] text-[#667781]">{order.customer_commune}, {order.customer_city}</p>
            {order.delivery_person && <p className="text-[13px] text-[#667781]">{order.delivery_person}</p>}
          </div>

          {/* Paiement */}
          <div>
            <h4 className="font-bold text-[14px] text-[#111B21] mb-1">Paiement</h4>
            {order.payment_method && (
              <p className="text-[13px] text-[#667781] capitalize">{order.payment_method.replace("_", " ")}</p>
            )}
            <div className="flex justify-between mt-1">
              <span className="text-[13px] text-[#667781]">Sous-total</span>
              <span className="text-[13px]">{formatPrice(order.subtotal)}</span>
            </div>
            {order.delivery_fee > 0 && (
              <div className="flex justify-between">
                <span className="text-[13px] text-[#667781]">Livraison</span>
                <span className="text-[13px]">{formatPrice(order.delivery_fee)}</span>
              </div>
            )}
            <div className="flex justify-between mt-1 pt-1 border-t border-[#E9EDEF]">
              <span className="font-bold text-[15px] text-[#075E54]">Total</span>
              <span className="font-bold text-[15px] text-[#075E54]">{formatPrice(order.total)}</span>
            </div>
          </div>

          {/* Notes */}
          {order.notes && (
            <div>
              <h4 className="font-bold text-[14px] text-[#111B21] mb-1">📝 Instructions</h4>
              <p className="text-[13px] text-[#667781]">{order.notes}</p>
            </div>
          )}

          {/* Actions */}
          {order.status !== "delivered" && order.status !== "cancelled" && (
            <div className="grid grid-cols-3 gap-2 pt-2">
              {order.status === "received" && (
                <button
                  onClick={() => onAction(order, "confirm")}
                  className="flex flex-col items-center gap-1 rounded-xl py-3 bg-[#25D366] text-white text-[12px] font-bold"
                >
                  <Check size={18} />
                  Effectuer
                </button>
              )}
              <button
                onClick={() => {
                  const phone = order.customer_phone.replace(/\s+/g, "").replace("+", "");
                  const msg = encodeURIComponent(`Bonjour, votre commande #${order.order_number} chez Baby Booom.`);
                  window.open(`https://wa.me/${phone}?text=${msg}`, "_blank");
                }}
                className="flex flex-col items-center gap-1 rounded-xl py-3 bg-[#075E54] text-white text-[12px] font-bold"
              >
                <MessageCircle size={18} />
                WhatsApp
              </button>
              {!["delivering"].includes(order.status) && (
                <button
                  onClick={() => onAction(order, "cancel")}
                  className="flex flex-col items-center gap-1 rounded-xl py-3 border border-[#FF3B30] text-[#FF3B30] text-[12px] font-bold"
                >
                  <X size={18} />
                  Annuler
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── VOIR TOUT VIEW ─────────────────────────────────────────
const VoirToutView = ({
  title,
  orders,
  dotColor,
  isNewSection,
  onBack,
  onSelectOrder,
}: {
  title: string;
  orders: OrderRow[];
  dotColor: string;
  isNewSection: boolean;
  onBack: () => void;
  onSelectOrder: (o: OrderRow) => void;
}) => {
  return (
    <div className="fixed inset-0 z-[90] bg-[#F5F0E8] flex flex-col animate-in slide-in-from-right duration-200">
      <header className="bg-[#075E54] px-4 py-3 flex items-center gap-3 shadow-md">
        <button onClick={onBack} className="text-white">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-white font-bold text-[18px] flex-1">{title}</h1>
        <span className="bg-white/20 text-white text-[12px] font-bold px-2.5 py-0.5 rounded-full">
          {orders.length}
        </span>
      </header>
      <div className="flex-1 overflow-y-auto">
        {orders.map((order, i) => (
          <div key={order.id}>
            <OrderRow
              order={order}
              dotColor={dotColor}
              isNew={isNewSection}
              onClick={() => onSelectOrder(order)}
            />
            {i < orders.length - 1 && (
              <div className="flex">
                <div className="w-[78px] shrink-0" />
                <div className="flex-1 h-[1px] bg-[#E9EDEF]" />
              </div>
            )}
          </div>
        ))}
        {orders.length === 0 && (
          <p className="text-center text-[#667781] text-sm py-10">Aucune commande</p>
        )}
      </div>
    </div>
  );
};

// ─── MANUAL ORDER SHEET ─────────────────────────────────────
type ManualOrderItem = {
  product_id: string;
  product_name: string;
  product_image: string | null;
  unit_price: number;
  quantity: number;
};

const ManualOrderSheet = ({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) => {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("+225 ");
  const [customerCity, setCustomerCity] = useState("Abidjan");
  const [customerCommune, setCustomerCommune] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("0");
  const [notes, setNotes] = useState("");
  const [orderStatus, setOrderStatus] = useState<OrderStatus>("received");
  const [paymentMethod, setPaymentMethod] = useState<"orange_money" | "wave" | "mtn_money" | "cash" | "">("");
  const [orderItems, setOrderItems] = useState<ManualOrderItem[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: products } = useQuery({
    queryKey: ["admin-products-for-order"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, price, sale_price, images, stock")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const filteredProducts = products?.filter(
    (p) =>
      productSearch.length >= 2 &&
      p.name.toLowerCase().includes(productSearch.toLowerCase()) &&
      !orderItems.find((oi) => oi.product_id === p.id)
  );

  const addProduct = (product: typeof products extends (infer T)[] | undefined ? T : never) => {
    if (!product) return;
    setOrderItems((prev) => [
      ...prev,
      {
        product_id: product.id,
        product_name: product.name,
        product_image: product.images?.[0] || null,
        unit_price: product.sale_price || product.price,
        quantity: 1,
      },
    ]);
    setProductSearch("");
  };

  const updateQuantity = (idx: number, delta: number) => {
    setOrderItems((prev) =>
      prev.map((item, i) =>
        i === idx ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item
      )
    );
  };

  const removeItem = (idx: number) => {
    setOrderItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const subtotal = orderItems.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const total = subtotal + parseInt(deliveryFee || "0");

  const handleSubmit = async () => {
    if (!customerName.trim() || !customerPhone.trim() || orderItems.length === 0) {
      toast.error("Remplissez le nom, téléphone et ajoutez au moins un article");
      return;
    }
    setIsSubmitting(true);
    try {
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
          notes: notes || null,
          user_id: null,
        })
        .select("id")
        .single();

      if (orderError) throw orderError;

      const items = orderItems.map((item) => ({
        order_id: order.id,
        product_id: item.product_id,
        product_name: item.product_name,
        product_image: item.product_image,
        quantity: item.quantity,
        unit_price: item.unit_price,
      }));

      const { error: itemsError } = await supabase.from("order_items").insert(items);
      if (itemsError) throw itemsError;

      toast.success("Commande créée avec succès !");
      onSuccess();
    } catch (error) {
      console.error("Manual order error:", error);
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
        <button onClick={onClose} className="absolute top-3 right-4 text-[#667781]">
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
            <div className="grid grid-cols-2 gap-2">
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
            </div>
            <Input
              placeholder="Frais de livraison (FCFA)"
              type="number"
              value={deliveryFee}
              onChange={(e) => setDeliveryFee(e.target.value)}
              className="text-[15px]"
            />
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
                onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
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
            <Input
              placeholder="Notes (optionnel)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="text-[15px]"
            />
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
                        <div className="w-full h-full flex items-center justify-center"><Package size={14} className="text-[#667781]" /></div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-[#111B21] truncate">{p.name}</p>
                      <p className="text-[11px] text-[#667781]">{formatPrice(p.sale_price || p.price)} · Stock: {p.stock}</p>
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
              <label className="text-[13px] font-bold text-[#111B21]">Articles ({orderItems.length})</label>
              {orderItems.map((item, idx) => (
                <div key={item.product_id} className="flex items-center gap-3 bg-[#F0F2F5] rounded-xl p-3">
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-white shrink-0">
                    {item.product_image ? (
                      <img src={item.product_image} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center"><Package size={14} className="text-[#667781]" /></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-[#111B21] truncate">{item.product_name}</p>
                    <p className="text-[12px] text-[#667781]">{formatPrice(item.unit_price)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => updateQuantity(idx, -1)} className="w-7 h-7 rounded-full bg-white flex items-center justify-center">
                      <Minus size={14} />
                    </button>
                    <span className="text-[14px] font-bold w-6 text-center">{item.quantity}</span>
                    <button onClick={() => updateQuantity(idx, 1)} className="w-7 h-7 rounded-full bg-white flex items-center justify-center">
                      <Plus size={14} />
                    </button>
                  </div>
                  <button onClick={() => removeItem(idx)} className="text-[#FF3B30]">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Total */}
          {orderItems.length > 0 && (
            <div className="bg-[#075E54]/10 rounded-xl p-4 space-y-1">
              <div className="flex justify-between text-[13px]">
                <span className="text-[#667781]">Sous-total</span>
                <span className="font-bold">{formatPrice(subtotal)}</span>
              </div>
              {parseInt(deliveryFee || "0") > 0 && (
                <div className="flex justify-between text-[13px]">
                  <span className="text-[#667781]">Livraison</span>
                  <span className="font-bold">{formatPrice(parseInt(deliveryFee))}</span>
                </div>
              )}
              <div className="flex justify-between text-[15px] pt-1 border-t border-[#075E54]/20">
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

// ─── MAIN COMPONENT ─────────────────────────────────────────
const AdminOrdersByStatus = () => {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedOrder, setSelectedOrder] = useState<OrderRow | null>(null);
  const [voirTout, setVoirTout] = useState<{ title: string; statuses: OrderStatus[]; dotColor: string } | null>(null);
  const [actionOrder, setActionOrder] = useState<OrderRow | null>(null);
  const [actionType, setActionType] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [activeChip, setActiveChip] = useState<string>("Toutes");
  const [showNewOrder, setShowNewOrder] = useState(false);

  // Auto-open manual order sheet when arriving with ?new=1 (e.g. FAB from /mes-commandes)
  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setShowNewOrder(true);
      searchParams.delete("new");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const { data: orders, isLoading } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as unknown as OrderRow[];
    },
  });

  const updateStatus = useMutation({
    mutationFn: async (params: { id: string; status: OrderStatus; extra?: Record<string, any> }) => {
      const { error } = await supabase
        .from("orders")
        .update({ status: params.status, ...params.extra } as any)
        .eq("id", params.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      toast.success("Statut mis à jour !");
    },
    onError: () => toast.error("Erreur lors de la mise à jour"),
  });

  const handleAction = (order: OrderRow, type: string) => {
    if (type === "confirm") {
      updateStatus.mutate({ id: order.id, status: "confirmed" });
      setSelectedOrder(null);
    } else if (type === "cancel") {
      setActionOrder(order);
      setActionType("cancel");
      setCancelReason("");
      setSelectedOrder(null);
    }
  };

  const confirmCancel = () => {
    if (!actionOrder) return;
    updateStatus.mutate({
      id: actionOrder.id,
      status: "cancelled",
      extra: { cancellation_reason: cancelReason || null } as any,
    });
    setActionOrder(null);
    setActionType("");
  };

  const getOrdersForStatuses = (statuses: OrderStatus[]) =>
    orders?.filter((o) => statuses.includes(o.status)) || [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-8 h-8 border-3 border-[#25D366] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const STATUS_CHIPS: { label: string; statuses: OrderStatus[]; color: string }[] = [
    { label: "Toutes", statuses: [], color: "#075E54" },
    { label: "Nouvelles", statuses: ["received"], color: "#25D366" },
    
    
    { label: "Réservées", statuses: ["reserved_partial", "reserved_paid"], color: "#FF9800" },
    { label: "Livraison", statuses: ["delivering"], color: "#1E90FF" },
    { label: "Livrées", statuses: ["delivered"], color: "#9E9E9E" },
    { label: "Reportées", statuses: ["postponed"], color: "#607D8B" },
    { label: "Annulées", statuses: ["cancelled"], color: "#FF3B30" },
  ];

  const filteredSections = activeChip === "Toutes"
    ? STATUS_SECTIONS
    : STATUS_SECTIONS.filter((s) => {
        const chip = STATUS_CHIPS.find((c) => c.label === activeChip);
        return chip?.statuses.some((st) => s.statuses.includes(st));
      });

  return (
    <div className="bg-[#F5F0E8] min-h-full -mx-3 -mt-4 -mb-8">
      {/* Status chips bar */}
      <div className="bg-white px-3 py-2.5 overflow-x-hidden shadow-sm sticky top-0 z-10">
        <div className="flex gap-2 flex-wrap">
          {STATUS_CHIPS.map((chip) => {
            const isActive = activeChip === chip.label;
            const count = chip.statuses.length === 0
              ? orders?.length || 0
              : orders?.filter((o) => chip.statuses.includes(o.status)).length || 0;
            return (
              <button
                key={chip.label}
                onClick={() => setActiveChip(chip.label)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold whitespace-nowrap transition-colors"
                style={{
                  backgroundColor: isActive ? chip.color : "#F0F2F5",
                  color: isActive ? "#FFFFFF" : "#667781",
                }}
              >
                {chip.label}
                <span
                  className="text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1"
                  style={{
                    backgroundColor: isActive ? "rgba(255,255,255,0.25)" : "#E0E3E6",
                    color: isActive ? "#FFFFFF" : "#667781",
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Orders list — full height white band */}
      <div className="bg-white flex-1 min-h-0">
        <div className="divide-y divide-[#E9EDEF]">
        {(() => {
          const filtered = activeChip === "Toutes"
            ? orders || []
            : (orders || []).filter((o) => {
                const chip = STATUS_CHIPS.find((c) => c.label === activeChip);
                return chip?.statuses.includes(o.status);
              });

          if (filtered.length === 0) {
            return (
              <p className="text-center text-[#667781] text-sm py-16">Aucune commande pour le moment</p>
            );
          }

          return filtered.map((order) => {
            const section = STATUS_SECTIONS.find((s) => s.statuses.includes(order.status));
            const dotColor = section?.dotColor || "#999";
            const isNew = order.status === "received";
            return (
              <OrderRow
                key={order.id}
                order={order}
                dotColor={dotColor}
                isNew={isNew}
                onClick={() => setSelectedOrder(order)}
              />
            );
          });
        })()}
        </div>
      </div>

      {/* FAB — Nouvelle commande manuelle */}
      <AddOrderFab onClick={() => setShowNewOrder(true)} />

      {/* New manual order sheet */}
      {showNewOrder && (
        <ManualOrderSheet
          onClose={() => setShowNewOrder(false)}
          onSuccess={() => {
            setShowNewOrder(false);
            queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
          }}
        />
      )}

      {/* Bottom sheet */}
      {selectedOrder && (
        <OrderDetailSheet
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onAction={handleAction}
        />
      )}

      {/* Voir tout overlay */}
      {voirTout && (
        <VoirToutView
          title={voirTout.title}
          orders={getOrdersForStatuses(voirTout.statuses)}
          dotColor={voirTout.dotColor}
          isNewSection={voirTout.statuses.includes("received")}
          onBack={() => setVoirTout(null)}
          onSelectOrder={(o) => setSelectedOrder(o)}
        />
      )}

      {/* Cancel dialog */}
      {actionType === "cancel" && actionOrder && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center" onClick={() => setActionOrder(null)}>
          <div className="absolute inset-0 bg-black/50" />
          <div className="relative bg-white rounded-2xl mx-6 p-5 w-full max-w-sm space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-[16px] text-[#111B21]">Annuler la commande</h3>
            <p className="text-[13px] text-[#667781]">Annuler #{actionOrder.order_number} ?</p>
            <Input
              placeholder="Motif de l'annulation"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
            <div className="flex gap-3">
              <button onClick={() => setActionOrder(null)} className="flex-1 py-2.5 rounded-xl border border-[#E9EDEF] text-[#667781] font-bold text-[13px]">
                Retour
              </button>
              <button onClick={confirmCancel} className="flex-1 py-2.5 rounded-xl bg-[#FF3B30] text-white font-bold text-[13px]">
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrdersByStatus;
