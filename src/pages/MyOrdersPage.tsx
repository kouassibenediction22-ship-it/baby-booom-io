import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Package, Edit3, MoreVertical, MessageCircle, MapPin, Calendar, Truck, Phone, ShoppingBag, ArrowUpDown, Archive, Trash2, Mail, Star, CornerUpLeft, CornerUpRight, User as UserIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { formatPrice } from "@/hooks/useProducts";
import BottomNav from "@/components/BottomNav";
import DesktopLayout from "@/components/DesktopLayout";
import BaboomSearchBar from "@/components/BaboomSearchBar";
import AddOrderFab from "@/components/AddOrderFab";
import ManualOrderSheet from "@/components/ManualOrderSheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Database } from "@/integrations/supabase/types";

type OrderStatus = Database["public"]["Enums"]["order_status"];

const statusLabels: Record<OrderStatus, string> = {
  received: "Reçue",
  confirmed: "Confirmée",
  preparing: "En préparation",
  reserved_partial: "Réservée",
  reserved_paid: "Payée",
  delivering: "En livraison",
  delivered: "Livrée",
  postponed: "Reportée",
  cancelled: "Annulée",
};

const statusColors: Record<OrderStatus, string> = {
  received: "bg-blue-100 text-blue-700",
  confirmed: "bg-emerald-100 text-emerald-700",
  preparing: "bg-yellow-100 text-yellow-700",
  reserved_partial: "bg-orange-100 text-orange-700",
  reserved_paid: "bg-green-100 text-green-800",
  delivering: "bg-sky-100 text-sky-700",
  delivered: "bg-teal-100 text-teal-800",
  postponed: "bg-slate-100 text-slate-600",
  cancelled: "bg-red-100 text-red-700",
};

const paymentLabels: Record<string, string> = {
  orange_money: "Orange Money",
  wave: "Wave",
  mtn_money: "MTN Money",
  cash: "Espèces",
};

const EDITABLE_STATUSES: OrderStatus[] = ["confirmed", "reserved_partial", "reserved_paid"];

/** Ordre logique des statuts pour un tri "naturel" (les plus actifs en premier). */
const STATUS_RANK: Record<OrderStatus, number> = {
  received: 1,
  confirmed: 2,
  preparing: 3,
  reserved_partial: 4,
  reserved_paid: 5,
  delivering: 6,
  postponed: 7,
  delivered: 8,
  cancelled: 9,
};

type SortKey = "date_desc" | "date_asc" | "status";

/** Couleurs d'avatar style Google Messages (rotation déterministe). */
const AVATAR_COLORS = ["#F5C518", "#3DBE5C", "#E66BB1", "#A974E5", "#4FA8E0", "#E89348"];
const avatarColorFor = (key: string) => {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
};

const MyOrdersPage = () => {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [searchValue, setSearchValue] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("date_desc");
  const [showManualOrder, setShowManualOrder] = useState(false);

  const { data: orders, isLoading } = useQuery({
    queryKey: ["my-orders", "guest"],
    queryFn: async () => {
      const guestOrdersV2: { id: string; token: string }[] = JSON.parse(localStorage.getItem("guest_orders_v2") || "[]");
      const legacyIds: string[] = JSON.parse(localStorage.getItem("guest_order_ids") || "[]");

      const allOrders: any[] = [];

      for (const g of guestOrdersV2) {
        const { data } = await supabase.rpc("get_guest_order", { p_order_id: g.id, p_lookup_token: g.token });
        if (data && data.length > 0) {
          const { data: items } = await supabase.rpc("get_guest_order_items", { p_order_id: g.id, p_lookup_token: g.token });
          allOrders.push({ ...data[0], order_items: items || [] });
        }
      }

      if (legacyIds.length > 0) {
        localStorage.removeItem("guest_order_ids");
      }

      return allOrders.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    },
  });

  const filteredOrders = useMemo(() => {
    if (!orders) return orders;
    const list = [...orders];
    if (sortBy === "date_desc") {
      list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    } else if (sortBy === "date_asc") {
      list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    } else if (sortBy === "status") {
      list.sort((a, b) => {
        const ra = STATUS_RANK[a.status as OrderStatus] ?? 99;
        const rb = STATUS_RANK[b.status as OrderStatus] ?? 99;
        if (ra !== rb) return ra - rb;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
    }
    return list;
  }, [orders, sortBy]);

  const getOrderPreviewImage = (order: any) => {
    const items = order.order_items || [];
    const itemWithImage = items.find((i: any) => i.product_image);
    return itemWithImage?.product_image || null;
  };

  const getItemsPreview = (order: any) => {
    const items = order.order_items || [];
    const names = items.slice(0, 2).map((i: any) => i.product_name);
    const preview = names.join(", ");
    if (items.length > 2) return preview + ` +${items.length - 2}`;
    return preview || "Aucun article";
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  };

  /** Format compact "JJ/MM HH:mm" comme dans Google Messages. */
  const formatDateShort = (dateStr: string) => {
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const time = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    return `${day}/${month} ${time}`;
  };

  // Detail view
  if (selectedOrder) {
    const order = selectedOrder;
    const items = order.order_items || [];
    const canEdit = EDITABLE_STATUSES.includes(order.status as OrderStatus);
    const avatarBg = avatarColorFor(order.id);
    const detailDate = new Date(order.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

    return (
      <DesktopLayout>
      <div
        className="min-h-screen pb-32 lg:pb-0 lg:bg-background"
        style={{
          backgroundColor: "#FFFFFF",
          fontFamily: "'Roboto', 'Google Sans', system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Header — Gmail style sur fond beige */}
        <div
          className="fixed top-0 left-0 right-0 z-50 lg:hidden"
          style={{ backgroundColor: "#FFFFFF", minHeight: 56 }}
        >
          <div className="px-2 flex items-center gap-2" style={{ minHeight: 56 }}>
            <button
              onClick={() => setSelectedOrder(null)}
              className="p-2.5 rounded-full active:bg-black/5"
              aria-label="Retour"
              style={{ color: "#1F1F1F" }}
            >
              <ArrowLeft size={22} strokeWidth={2} />
            </button>
            <h1
              className="flex-1 min-w-0 text-[18px] font-medium truncate leading-none flex items-center"
              style={{ color: "#1F1F1F" }}
            >
              Commande {order.order_number}
            </h1>
            <button className="p-2.5 rounded-full active:bg-black/5 flex items-center justify-center" aria-label="Marquer comme suivi" style={{ color: "#5F6368" }}>
              <Star size={22} strokeWidth={1.8} />
            </button>
          </div>
        </div>

        <main className="pt-[64px] lg:pt-0 px-4 lg:max-w-[800px] lg:mx-auto lg:px-6 lg:py-6">
          {/* Libellé statut (style Gmail) */}
          <div className="pt-3 pb-4">
            <span
              className="inline-block text-[13px] px-3 py-1 rounded-md font-medium"
              style={{ backgroundColor: "#F2D9B8", color: "#5C4423" }}
            >
              {statusLabels[order.status as OrderStatus]}
            </span>
          </div>

          {/* Carte principale style Gmail (fond crème clair) */}
          <div
            className="rounded-2xl px-4 py-4 mb-4"
            style={{ backgroundColor: "#FBF6EE", boxShadow: "0 1px 2px rgba(0,0,0,0.04)" }}
          >
            {/* Ligne expéditeur — avatar coloré + infos + actions */}
            <div className="flex items-start gap-3 mb-4">
              <div
                className="w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden"
                style={{ backgroundColor: avatarBg }}
              >
                <UserIcon size={24} className="text-white" strokeWidth={2} fill="white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[15px] font-medium truncate" style={{ color: "#1F1F1F" }}>
                    {order.customer_name}
                  </p>
                  <span className="text-[13px] flex-shrink-0" style={{ color: "#5F6368" }}>
                    {detailDate}
                  </span>
                </div>
                <p className="text-[13px] mt-0.5" style={{ color: "#5F6368" }}>
                  à moi · {formatTime(order.created_at)}
                </p>
                <div className="flex items-center gap-1 mt-0.5">
                  <Phone size={12} style={{ color: "#5F6368" }} />
                  <span className="text-[13px]" style={{ color: "#5F6368" }}>
                    {order.customer_phone}
                  </span>
                </div>
              </div>
            </div>

            {/* Articles */}
            <div
              className="rounded-xl px-3 py-3 mb-3"
              style={{ backgroundColor: "#FFFFFF" }}
            >
              <p className="text-[13px] font-medium mb-2" style={{ color: "#5F6368" }}>
                Articles commandés ({items.length})
              </p>
              <div className="space-y-3">
                {items.map((item: any, i: number) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0" style={{ backgroundColor: "#F1ECE3" }}>
                      {item.product_image ? (
                        <img src={item.product_image} alt={item.product_name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center" style={{ color: "#9AA0A6" }}>
                          <Package size={28} />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-medium truncate" style={{ color: "#1F1F1F" }}>
                        {item.product_name}
                      </p>
                      <p className="text-[12px]" style={{ color: "#5F6368" }}>
                        Qté : {item.quantity}
                      </p>
                    </div>
                    <p className="text-[14px] font-medium flex-shrink-0" style={{ color: "#1F1F1F" }}>
                      {formatPrice(item.unit_price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Livraison */}
            <div className="rounded-xl px-3 py-3 mb-3 space-y-2" style={{ backgroundColor: "#FFFFFF" }}>
              <p className="text-[13px] font-medium" style={{ color: "#5F6368" }}>
                Livraison
              </p>
              <div className="flex items-center gap-2 text-[14px]" style={{ color: "#1F1F1F" }}>
                <MapPin size={14} style={{ color: "#5F6368" }} className="flex-shrink-0" />
                <span className="truncate">
                  {order.customer_city}
                  {order.customer_commune ? `, ${order.customer_commune}` : ""}
                </span>
              </div>
              {order.delivery_date && (
                <div className="flex items-center gap-2 text-[14px]" style={{ color: "#1F1F1F" }}>
                  <Calendar size={14} style={{ color: "#5F6368" }} className="flex-shrink-0" />
                  <span>{formatDate(order.delivery_date)}</span>
                </div>
              )}
              <div className="flex items-center gap-2 text-[14px]" style={{ color: "#1F1F1F" }}>
                <Truck size={14} style={{ color: "#5F6368" }} className="flex-shrink-0" />
                <span>Frais : {formatPrice(order.delivery_fee)}</span>
              </div>
            </div>

            {/* Total */}
            <div className="rounded-xl px-3 py-3" style={{ backgroundColor: "#FFFFFF" }}>
              <div className="space-y-1.5">
                <div className="flex justify-between text-[14px]" style={{ color: "#1F1F1F" }}>
                  <span>Sous-total</span>
                  <span>{formatPrice(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[14px]" style={{ color: "#1F1F1F" }}>
                  <span>Livraison</span>
                  <span>{formatPrice(order.delivery_fee)}</span>
                </div>
                <div className="h-px my-1.5" style={{ backgroundColor: "#E8E0D2" }} />
                <div className="flex justify-between text-[16px] font-medium" style={{ color: "#1F1F1F" }}>
                  <span>Total</span>
                  <span>{formatPrice(order.total)}</span>
                </div>
              </div>
            </div>

            {/* Notes */}
            {order.notes && (
              <div className="rounded-xl px-3 py-3 mt-3" style={{ backgroundColor: "#FFFFFF" }}>
                <p className="text-[13px] font-medium mb-1" style={{ color: "#5F6368" }}>
                  Notes
                </p>
                <p className="text-[14px]" style={{ color: "#1F1F1F" }}>
                  {order.notes}
                </p>
              </div>
            )}
          </div>

          {/* Bouton modifier (conserve la fonctionnalité) */}
          {canEdit && (
            <button
              onClick={() => navigate(`/mes-commandes/${order.id}/modifier`)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-full text-[15px] font-medium mb-4"
              style={{ backgroundColor: "#8B6F47", color: "#FFFFFF" }}
            >
              <Edit3 size={16} /> Modifier cette commande
            </button>
          )}
        </main>

        <BottomNav />
      </div>
      </DesktopLayout>
    );
  }

  // List view
  return (
    <DesktopLayout>
    <div
      className="min-h-screen pb-20 lg:pb-0 bg-white lg:bg-background"
      style={{ fontFamily: "'Roboto', 'Google Sans', system-ui, -apple-system, sans-serif" }}
    >
      {/* Header — same blue as homepage header */}
      <div className="fixed top-0 left-0 right-0 z-50 lg:hidden" style={{ backgroundColor: "#4a7fa5" }}>
        {/* Line 1 — Back + title + more */}
        <div className="px-3 flex items-center gap-3" style={{ minHeight: 56 }}>
          <button onClick={() => navigate(-1)} aria-label="Retour" className="text-white shrink-0 p-1">
            <ArrowLeft size={24} strokeWidth={2} />
          </button>
          <h1 className="flex-1 text-white text-[18px] font-bold truncate">Mes commandes</h1>
        </div>
        {/* Line 2 — Search bar (same style/behavior as homepage header) */}
        <div className="flex items-center h-[52px] px-3">
          <BaboomSearchBar
            value={searchValue}
            onChange={setSearchValue}
            onSubmit={(q) => {
              if (!q) return;
              navigate(`/rechercher?q=${encodeURIComponent(q)}`);
            }}
            placeholder="Rechercher sur Baby Booom"
            ariaLabel="Rechercher des produits"
          />
        </div>
      </div>

      <main className="pt-[108px] lg:pt-0 lg:max-w-[1000px] lg:mx-auto lg:px-6 lg:py-6">
        {/* Sort selector — affiché uniquement s'il y a des commandes */}
        {!isLoading && (filteredOrders?.length ?? 0) > 0 && (
          <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-[#F0F0F0] lg:border-0 lg:mb-3">
            <span className="text-[13px] text-[#5F6368]">
              {filteredOrders!.length} commande{filteredOrders!.length > 1 ? "s" : ""}
            </span>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortKey)}>
              <SelectTrigger
                className="w-auto h-9 gap-1.5 border-0 bg-transparent text-[14px] font-medium text-[#1F1F1F] shadow-none focus:ring-0 focus:ring-offset-0 hover:bg-[#F5F5F5] rounded-full px-3"
                aria-label="Trier les commandes"
              >
                <ArrowUpDown size={15} className="text-[#5F6368]" />
                <SelectValue placeholder="Trier" />
              </SelectTrigger>
              <SelectContent align="end" className="min-w-[200px]">
                <SelectItem value="date_desc">Date — plus récentes</SelectItem>
                <SelectItem value="date_asc">Date — plus anciennes</SelectItem>
                <SelectItem value="status">Statut</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {isLoading && (
          <div className="divide-y divide-[#F0F0F0]">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="px-4 py-3 flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-muted animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-2/5 animate-pulse" />
                  <div className="h-3 bg-muted rounded w-3/4 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && (!filteredOrders || filteredOrders.length === 0) && (
          <div className="text-center py-20 space-y-4 px-6">
            <Package size={48} className="mx-auto text-[#9AA0A6]" />
            <p className="text-[#5F6368] text-[16px]">Aucune commande pour le moment</p>
            <button
              onClick={() => navigate("/")}
              className="bg-[#4a7fa5] text-white px-6 py-2.5 rounded-full text-[15px] font-medium"
            >
              Découvrir nos produits
            </button>
          </div>
        )}

        {/* Orders list — Google Messages style */}
        <ul className="lg:bg-white lg:rounded-2xl lg:overflow-hidden">
          {filteredOrders?.map((order) => {
            const previewImage = getOrderPreviewImage(order);
            const itemsCount = (order as any).order_items?.length || 0;
            const avatarBg = avatarColorFor(order.id);

            return (
              <li key={order.id}>
                <button
                  onClick={() => setSelectedOrder(order)}
                  className="w-full px-4 py-3 flex items-center gap-4 text-left active:bg-[#F5F5F5] transition-colors"
                >
                  {/* Avatar — couleur unie + icône blanche, ou photo produit */}
                  <div
                    className="w-14 h-14 rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center"
                    style={{ backgroundColor: previewImage ? "transparent" : avatarBg }}
                  >
                    {previewImage ? (
                      <img src={previewImage} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <ShoppingBag size={26} className="text-white" strokeWidth={2} />
                    )}
                  </div>

                  {/* Content — 2 lignes style Messages */}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline gap-2">
                      <p className="text-[17px] font-medium text-[#1F1F1F] truncate">
                        {order.order_number}
                      </p>
                      <span className="text-[13px] text-[#5F6368] flex-shrink-0">
                        {formatDateShort(order.created_at)}
                      </span>
                    </div>
                    <div className="flex justify-between items-start gap-2 mt-0.5">
                      <p className="text-[15px] text-[#5F6368] truncate flex-1 leading-snug">
                        {getItemsPreview(order)}
                      </p>
                      {itemsCount > 0 && (
                        <span
                          className="shrink-0 min-w-[22px] h-[22px] px-1.5 rounded-full text-white text-[12px] font-medium flex items-center justify-center"
                          style={{ backgroundColor: "#8B6F47" }}
                          aria-label={`${itemsCount} article${itemsCount > 1 ? "s" : ""}`}
                        >
                          {itemsCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </main>

      {/* FAB Admin — créer une commande manuelle */}
      {isAdmin && (
        <AddOrderFab onClick={() => setShowManualOrder(true)} />
      )}

      {/* Bottom-sheet de création manuelle (admin) */}
      {showManualOrder && (
        <ManualOrderSheet onClose={() => setShowManualOrder(false)} />
      )}

      <BottomNav />
    </div>
    </DesktopLayout>
  );
};

export default MyOrdersPage;
