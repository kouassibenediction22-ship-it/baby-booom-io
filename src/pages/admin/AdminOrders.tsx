import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/hooks/useProducts";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Check, CheckCheck, Truck, Calendar, X, CreditCard, Wallet, ChevronDown, Download, FileText, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type OrderStatus = Database["public"]["Enums"]["order_status"];
type DeliveryOption = "livraison" | "expedition" | "reservation";

const deliveryOptionLabels: Record<DeliveryOption, string> = {
  livraison: "Livraison",
  expedition: "Expédition",
  reservation: "Réservation",
};

const detectDeliveryOption = (notes: string | null | undefined): DeliveryOption | null => {
  if (!notes) return null;
  const n = notes.toLowerCase();
  if (n.includes("option: réservation") || n.includes("option: reservation")) return "reservation";
  if (n.includes("option: expédition") || n.includes("option: expedition")) return "expedition";
  if (n.includes("option: livraison")) return "livraison";
  return null;
};

const statusLabels: Record<OrderStatus, string> = {
  received: "Reçue",
  confirmed: "Confirmée",
  preparing: "En préparation",
  reserved_partial: "Réservée — Solde à payer",
  reserved_paid: "Réservée — Payée",
  delivering: "En livraison",
  delivered: "Effectuée",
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

type OrderRow = Database["public"]["Tables"]["orders"]["Row"] & {
  order_items: Database["public"]["Tables"]["order_items"]["Row"][];
  amount_paid?: number | null;
  postponed_date?: string | null;
  postponed_reason?: string | null;
  cancellation_reason?: string | null;
  delivery_person?: string | null;
};

const DesktopOrderRow = ({
  order,
  onAction,
  canShowButton,
}: {
  order: OrderRow;
  onAction: (order: OrderRow, type: string) => void;
  canShowButton: (order: OrderRow, target: string) => boolean;
}) => {
  const [expanded, setExpanded] = useState(false);
  const itemsSummary = order.order_items?.map((i) => `${i.product_name} ×${i.quantity}`).join(", ") || "";
  const isActionable = order.status !== "delivered" && order.status !== "cancelled";
  const parcelType: "gros" | "petit" = order.order_items?.some(
    (it: any) => it?.products?.parcel_size === "large",
  )
    ? "gros"
    : "petit";

  return (
    <>
      <tr
        onClick={() => setExpanded(!expanded)}
        className="border-b border-border hover:bg-muted/30 cursor-pointer transition-colors"
      >
        <td className="px-4 py-3 font-semibold text-foreground whitespace-nowrap">{order.order_number}</td>
        <td className="px-4 py-3">
          <p className="font-medium text-foreground">{order.customer_name}</p>
          <p className="text-xs text-muted-foreground">{order.customer_phone}</p>
        </td>
        <td className="px-4 py-3 text-muted-foreground max-w-[200px] truncate">{itemsSummary}</td>
        <td className="px-4 py-3 text-right font-bold tabular-nums text-foreground">{formatPrice(order.total)}</td>
        <td className="px-4 py-3 text-center">
          <span className={`text-xs px-3 py-1 rounded-full font-bold whitespace-nowrap ${statusColors[order.status]}`}>
            {statusLabels[order.status]}
          </span>
        </td>
        <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
          {new Date(order.created_at).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
        </td>
        <td className="px-4 py-3 text-xs whitespace-nowrap">
          {order.delivery_date ? (
            <span className="font-semibold text-foreground">
              {new Date(order.delivery_date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
            </span>
          ) : (
            <span className="text-muted-foreground italic">—</span>
          )}
        </td>
        <td className="px-4 py-3 text-xs whitespace-nowrap">
          <span
            className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
              parcelType === "gros"
                ? "bg-orange-100 text-orange-700"
                : "bg-blue-100 text-blue-700"
            }`}
          >
            {parcelType === "gros" ? "Gros colis" : "Petit colis"}
          </span>
        </td>
        <td className="px-4 py-3 text-center">
          <ChevronDown size={16} className={`inline transition-transform ${expanded ? "rotate-180" : ""}`} />
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={9} className="bg-muted/20 px-6 py-4">
            <div className="flex gap-8">
              {/* Left: order details */}
              <div className="flex-1 space-y-3">
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <p>Lieu : {order.customer_commune}, {order.customer_city}</p>
                  {(order as any).delivery_person && <p>Livreur : {(order as any).delivery_person}</p>}
                  {(order as any).postponed_date && <p>Reportée au : {new Date((order as any).postponed_date).toLocaleDateString("fr-FR")}</p>}
                  {(order as any).cancellation_reason && <p>Motif : {(order as any).cancellation_reason}</p>}
                </div>
                {order.status === "reserved_partial" && (order as any).amount_paid > 0 && (
                  <div className="bg-orange-50 rounded-lg p-2 text-xs space-y-1 max-w-xs">
                    <p className="font-bold text-orange-700">Acompte : {formatPrice((order as any).amount_paid)}</p>
                    <p className="font-bold text-orange-900">Solde : {formatPrice(order.total - ((order as any).amount_paid || 0))}</p>
                  </div>
                )}
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-1 text-muted-foreground">Produit</th>
                      <th className="text-center py-1 text-muted-foreground">Qté</th>
                      <th className="text-right py-1 text-muted-foreground">Prix</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.order_items?.map((item: any) => (
                      <tr key={item.id} className="border-b border-border/50">
                        <td className="py-1.5 text-foreground">
                          {item.product_name}
                          {(item.variant_size || item.variant_color || item.variant_gender) && (
                            <span className="block text-[11px] text-muted-foreground">
                              {[item.variant_size, item.variant_color, item.variant_gender].filter(Boolean).join(" / ")}
                            </span>
                          )}
                        </td>
                        <td className="py-1.5 text-center tabular-nums">{item.quantity}</td>
                        <td className="py-1.5 text-right tabular-nums font-medium">{formatPrice(item.unit_price * item.quantity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="flex justify-between text-sm font-bold pt-1">
                  <span>Total</span>
                  <span className="tabular-nums">{formatPrice(order.total)}</span>
                </div>
                {order.delivery_fee > 0 && (
                  <p className="text-xs text-muted-foreground">dont livraison {formatPrice(order.delivery_fee)}</p>
                )}
              </div>

              {/* Right: action buttons (sticky) */}
              {isActionable && (
                <div className="w-[220px] shrink-0 space-y-2 sticky top-4 self-start">
                  <p className="text-xs font-bold text-foreground mb-2">Actions</p>
                  {canShowButton(order, "confirm") && (
                    <button onClick={(e) => { e.stopPropagation(); onAction(order, "confirm"); }} className="w-full flex items-center gap-2 justify-center rounded-lg py-2 text-xs font-bold text-white" style={{ backgroundColor: "#25D366" }}>
                      <Check size={14} /> Confirmer
                    </button>
                  )}
                  {canShowButton(order, "partial_payment") && (
                    <button onClick={(e) => { e.stopPropagation(); onAction(order, "partial_payment"); }} className="w-full flex items-center gap-2 justify-center rounded-lg py-2 text-xs font-bold text-white" style={{ backgroundColor: "#FFA500" }}>
                      <CreditCard size={14} /> Paiement partiel
                    </button>
                  )}
                  {canShowButton(order, "full_payment") && (
                    <button onClick={(e) => { e.stopPropagation(); onAction(order, "full_payment"); }} className="w-full flex items-center gap-2 justify-center rounded-lg py-2 text-xs font-bold text-white" style={{ backgroundColor: "#25D366" }}>
                      <Wallet size={14} /> Paiement total
                    </button>
                  )}
                  {canShowButton(order, "delivering") && (
                    <button onClick={(e) => { e.stopPropagation(); onAction(order, "delivering"); }} className="w-full flex items-center gap-2 justify-center rounded-lg py-2 text-xs font-bold text-white" style={{ backgroundColor: "#1E90FF" }}>
                      <Truck size={14} /> En livraison
                    </button>
                  )}
                  {canShowButton(order, "delivered") && (
                    <button onClick={(e) => { e.stopPropagation(); onAction(order, "delivered"); }} className="w-full flex items-center gap-2 justify-center rounded-lg py-2 text-xs font-bold text-white" style={{ backgroundColor: "#128C7E" }}>
                      <CheckCheck size={14} /> Effectuée
                    </button>
                  )}
                  {canShowButton(order, "postponed") && (
                    <button onClick={(e) => { e.stopPropagation(); onAction(order, "postponed"); }} className="w-full flex items-center gap-2 justify-center rounded-lg py-2 text-xs font-bold text-white" style={{ backgroundColor: "#607D8B" }}>
                      <Calendar size={14} /> Reporter
                    </button>
                  )}
                  {canShowButton(order, "cancel") && (
                    <button onClick={(e) => { e.stopPropagation(); onAction(order, "cancel"); }} className="w-full flex items-center gap-2 justify-center rounded-lg py-2 text-xs font-bold text-white mt-2 border-t border-border pt-2" style={{ backgroundColor: "#FF3B30" }}>
                      <X size={14} /> Annuler
                    </button>
                  )}
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

const AdminOrders = () => {
  const queryClient = useQueryClient();
  const [selectedOrder, setSelectedOrder] = useState<OrderRow | null>(null);
  const [actionType, setActionType] = useState<string>("");
  const [partialAmount, setPartialAmount] = useState("");
  const [deliveryPerson, setDeliveryPerson] = useState("");
  const [postponedDate, setPostponedDate] = useState("");
  const [postponedReason, setPostponedReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [filterStatus, setFilterStatus] = useState<OrderStatus | "all">("all");
  const [filterOption, setFilterOption] = useState<DeliveryOption | "all">("all");
  const [search, setSearch] = useState("");

  const { data: orders, isLoading } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*, products(parcel_size))")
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

  const decrementStock = useMutation({
    mutationFn: async (order: OrderRow) => {
      for (const item of order.order_items) {
        if (!item.product_id) continue;
        // Get current stock
        const { data: product } = await supabase
          .from("products")
          .select("stock, stock_alert_threshold, name")
          .eq("id", item.product_id)
          .single();
        if (!product) continue;

        const newStock = product.stock - item.quantity;
        // Update stock
        await supabase.from("products").update({ stock: newStock }).eq("id", item.product_id);
        // Log movement
        await supabase.from("stock_movements").insert({
          product_id: item.product_id,
          quantity_change: -item.quantity,
          new_stock: newStock,
          unit_price: item.unit_price,
          order_id: order.id,
          reason: `Livraison commande ${order.order_number}`,
          movement_type: "order_delivery",
        });

        if (product.stock_alert_threshold && newStock <= product.stock_alert_threshold) {
          toast.warning(`Stock faible : ${product.name} (${newStock} restants)`);
        }
      }
    },
  });

  const restoreStock = useMutation({
    mutationFn: async (order: OrderRow) => {
      for (const item of order.order_items) {
        if (!item.product_id) continue;
        const { data: product } = await supabase
          .from("products")
          .select("stock")
          .eq("id", item.product_id)
          .single();
        if (!product) continue;

        const newStock = product.stock + item.quantity;
        await supabase.from("products").update({ stock: newStock }).eq("id", item.product_id);
        await supabase.from("stock_movements").insert({
          product_id: item.product_id,
          quantity_change: item.quantity,
          new_stock: newStock,
          unit_price: item.unit_price,
          order_id: order.id,
          reason: `Annulation commande ${order.order_number}`,
          movement_type: "order_cancel_restore",
        });
      }
    },
  });

  const openAction = (order: OrderRow, type: string) => {
    setSelectedOrder(order);
    setActionType(type);
    setPartialAmount("");
    setDeliveryPerson("");
    setPostponedDate("");
    setPostponedReason("");
    setCancelReason("");
  };

  const handleConfirmAction = async () => {
    if (!selectedOrder) return;

    switch (actionType) {
      case "confirm":
        await updateStatus.mutateAsync({ id: selectedOrder.id, status: "confirmed" });
        break;
      case "delivered":
        await decrementStock.mutateAsync(selectedOrder);
        await updateStatus.mutateAsync({ id: selectedOrder.id, status: "delivered" });
        toast.success("Stock décrémenté automatiquement");
        break;
      case "partial_payment": {
        const amount = parseInt(partialAmount);
        if (!amount || amount <= 0) { toast.error("Montant invalide"); return; }
        await updateStatus.mutateAsync({
          id: selectedOrder.id,
          status: "reserved_partial",
          extra: { amount_paid: amount } as any,
        });
        break;
      }
      case "full_payment":
        await updateStatus.mutateAsync({
          id: selectedOrder.id,
          status: "reserved_paid",
          extra: { amount_paid: selectedOrder.total } as any,
        });
        break;
      case "delivering":
        await updateStatus.mutateAsync({
          id: selectedOrder.id,
          status: "delivering",
          extra: deliveryPerson ? { delivery_person: deliveryPerson } as any : undefined,
        });
        break;
      case "postponed":
        if (!postponedDate) { toast.error("Sélectionnez une date"); return; }
        await updateStatus.mutateAsync({
          id: selectedOrder.id,
          status: "postponed",
          extra: { postponed_date: postponedDate, postponed_reason: postponedReason || null } as any,
        });
        break;
      case "cancel": {
        const needsRestore = ["confirmed", "reserved_partial", "reserved_paid"].includes(selectedOrder.status);
        if (needsRestore) {
          await restoreStock.mutateAsync(selectedOrder);
          toast.info("Articles remis en stock");
        }
        await updateStatus.mutateAsync({
          id: selectedOrder.id,
          status: "cancelled",
          extra: { cancellation_reason: cancelReason || null } as any,
        });
        break;
      }
    }
    setSelectedOrder(null);
    setActionType("");
  };

  const filteredOrders = orders?.filter((o) => {
    if (filterStatus !== "all" && o.status !== filterStatus) return false;
    if (filterOption !== "all" && detectDeliveryOption(o.notes) !== filterOption) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const haystack = [
        o.order_number,
        o.customer_name,
        o.customer_phone,
        o.customer_city,
        o.customer_commune,
        o.notes,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const canShowButton = (order: OrderRow, target: string): boolean => {
    const s = order.status;
    switch (target) {
      case "confirm": return s === "received";
      case "partial_payment": return ["received", "confirmed"].includes(s);
      case "full_payment": return ["received", "confirmed", "reserved_partial"].includes(s);
      case "delivering": return ["confirmed", "reserved_partial", "reserved_paid"].includes(s);
      case "delivered": return s === "delivering";
      case "postponed": return !["delivered", "cancelled"].includes(s);
      case "cancel": return !["delivered", "cancelled", "delivering"].includes(s);
      default: return false;
    }
  };

  const escapeCsvCell = (v: unknown): string => {
    const s = String(v ?? "");
    if (/^[=+\-@|\t\r]/.test(s)) return `'${s}`;
    return s;
  };

  const exportCSV = () => {
    if (!filteredOrders?.length) return;
    const headers = ["N° Commande", "Client", "Téléphone", "Ville", "Commune", "Articles", "Sous-total", "Livraison", "Total", "Statut", "Date"];
    const rows = filteredOrders.map((o) => [
      escapeCsvCell(o.order_number),
      escapeCsvCell(o.customer_name),
      escapeCsvCell(o.customer_phone),
      escapeCsvCell(o.customer_city),
      escapeCsvCell(o.customer_commune || ""),
      escapeCsvCell(o.order_items?.map((i) => `${i.product_name} x${i.quantity}`).join(" | ") || ""),
      o.subtotal,
      o.delivery_fee,
      o.total,
      escapeCsvCell(statusLabels[o.status].replace(/[^\w\s—àéèêùûôîïüëç]/gi, "").trim()),
      new Date(o.created_at).toLocaleDateString("fr-FR"),
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `commandes_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Export CSV téléchargé !");
  };

  const escHtml = (s: string) =>
    String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  const exportPDF = () => {
    if (!filteredOrders?.length) return;
    const win = window.open("", "_blank");
    if (!win) { toast.error("Popup bloquée"); return; }
    const rows = filteredOrders.map((o) => `
      <tr>
        <td style="padding:6px 8px;border:1px solid #ddd">${escHtml(o.order_number)}</td>
        <td style="padding:6px 8px;border:1px solid #ddd">${escHtml(o.customer_name)}<br/><small>${escHtml(o.customer_phone)}</small></td>
        <td style="padding:6px 8px;border:1px solid #ddd">${o.order_items?.map((i) => `${escHtml(i.product_name)} ×${i.quantity}`).join("<br/>") || ""}</td>
        <td style="padding:6px 8px;border:1px solid #ddd;text-align:right">${o.total.toLocaleString("fr-FR")} FCFA</td>
        <td style="padding:6px 8px;border:1px solid #ddd;text-align:center">${escHtml(statusLabels[o.status])}</td>
        <td style="padding:6px 8px;border:1px solid #ddd">${new Date(o.created_at).toLocaleDateString("fr-FR")}</td>
      </tr>`).join("");
    win.document.write(`<!DOCTYPE html><html><head><title>Commandes</title><style>body{font-family:Arial,sans-serif;padding:20px}table{width:100%;border-collapse:collapse;font-size:12px}th{background:#25D366;color:#fff;padding:8px;border:1px solid #ddd;text-align:left}h1{font-size:18px;margin-bottom:4px}p{margin:0 0 12px;color:#666;font-size:12px}</style></head><body>
      <h1>Commandes Baby Booom</h1>
      <p>Exporté le ${new Date().toLocaleDateString("fr-FR")} — ${filteredOrders.length} commande(s)</p>
      <table><thead><tr><th>N°</th><th>Client</th><th>Articles</th><th>Total</th><th>Statut</th><th>Date</th></tr></thead><tbody>${rows}</tbody></table>
      <script>setTimeout(()=>window.print(),500)<\/script></body></html>`);
    win.document.close();
    toast.success("PDF prêt à imprimer !");
  };

  if (isLoading) return <p className="text-center py-8 text-muted-foreground">Chargement...</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-foreground">Commandes ({orders?.length || 0})</h2>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2">
              <Download size={16} /> Exporter
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={exportCSV} className="gap-2 cursor-pointer">
              <FileText size={14} /> Export CSV
            </DropdownMenuItem>
            <DropdownMenuItem onClick={exportPDF} className="gap-2 cursor-pointer">
              <FileText size={14} /> Export PDF
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Filter chips */}
      <div className="flex flex-wrap gap-2">
        {(["all", ...Object.keys(statusLabels)] as (OrderStatus | "all")[]).map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${
              filterStatus === s
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            }`}
          >
            {s === "all" ? `Toutes (${orders?.length || 0})` : `${statusLabels[s]} (${orders?.filter((o) => o.status === s).length || 0})`}
          </button>
        ))}
      </div>

      {/* Search + delivery option filter */}
      <div className="space-y-2">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher (n°, client, téléphone, commune, option…)"
            className="pl-9 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(["all", "livraison", "expedition", "reservation"] as (DeliveryOption | "all")[]).map((opt) => {
            const count =
              opt === "all"
                ? orders?.length || 0
                : orders?.filter((o) => detectDeliveryOption(o.notes) === opt).length || 0;
            return (
              <button
                key={opt}
                onClick={() => setFilterOption(opt)}
                className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${
                  filterOption === opt
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {opt === "all" ? `Toutes options (${count})` : `${deliveryOptionLabels[opt]} (${count})`}
              </button>
            );
          })}
        </div>
      </div>

      {filteredOrders?.length === 0 && (
        <p className="text-center py-8 text-muted-foreground text-sm">Aucune commande</p>
      )}

      {/* DESKTOP TABLE */}
      <div className="hidden lg:block bg-card rounded-xl shadow-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <th className="text-left px-4 py-3 font-bold text-foreground">N° Commande</th>
              <th className="text-left px-4 py-3 font-bold text-foreground">Client</th>
              <th className="text-left px-4 py-3 font-bold text-foreground">Articles</th>
              <th className="text-right px-4 py-3 font-bold text-foreground">Total FCFA</th>
              <th className="text-center px-4 py-3 font-bold text-foreground">Statut</th>
              <th className="text-left px-4 py-3 font-bold text-foreground">Date</th>
              <th className="text-left px-4 py-3 font-bold text-foreground">Date de livraison</th>
              <th className="text-left px-4 py-3 font-bold text-foreground">Taille du colis</th>
              <th className="text-center px-4 py-3 font-bold text-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders?.map((order) => (
              <DesktopOrderRow
                key={order.id}
                order={order}
                onAction={openAction}
                canShowButton={canShowButton}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* MOBILE CARDS */}
      <div className="lg:hidden space-y-4">
        {filteredOrders?.map((order) => (
          <div key={order.id} className="bg-card rounded-xl shadow-card overflow-hidden">
            <div className="p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-bold text-foreground">{order.order_number}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(order.created_at).toLocaleDateString("fr-FR", {
                      day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
                    })}
                  </p>
                </div>
                <span className={`text-xs px-3 py-1 rounded-full font-bold ${statusColors[order.status]}`}>
                  {statusLabels[order.status]}
                </span>
              </div>
              <div className="text-xs text-muted-foreground space-y-0.5">
                <p>{order.customer_name}</p>
                <p>{order.customer_phone}</p>
                <p>{order.customer_commune}, {order.customer_city}</p>
                {(order as any).delivery_person && <p>Livreur : {(order as any).delivery_person}</p>}
                {(order as any).postponed_date && <p>Reportée au : {new Date((order as any).postponed_date).toLocaleDateString("fr-FR")}</p>}
                {(order as any).cancellation_reason && <p>Motif : {(order as any).cancellation_reason}</p>}
                {order.delivery_date && (
                  <p className="font-semibold text-foreground">
                    Date de livraison : {new Date(order.delivery_date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                )}
                {(() => {
                  const isLarge = order.order_items?.some(
                    (it: any) => it?.products?.parcel_size === "large",
                  );
                  return (
                    <p>
                      Taille du colis :{" "}
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                          isLarge
                            ? "bg-orange-100 text-orange-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {isLarge ? "Gros colis" : "Petit colis"}
                      </span>
                    </p>
                  );
                })()}
              </div>
              {order.status === "reserved_partial" && (order as any).amount_paid > 0 && (
                <div className="bg-orange-50 rounded-lg p-2 text-xs space-y-1">
                  <p className="font-bold text-orange-700">Acompte reçu : {formatPrice((order as any).amount_paid)}</p>
                  <p className="font-bold text-orange-900">Solde restant : {formatPrice(order.total - ((order as any).amount_paid || 0))}</p>
                </div>
              )}
              <div className="border-t border-border pt-2 space-y-1">
                {order.order_items?.map((item: any) => (
                  <div key={item.id} className="flex justify-between text-xs">
                    <span className="text-foreground">
                      {item.product_name} ×{item.quantity}
                      {(item.variant_size || item.variant_color) && (
                        <span className="text-muted-foreground ml-1">({[item.variant_size, item.variant_color, item.variant_gender].filter(Boolean).join(", ")})</span>
                      )}
                    </span>
                    <span className="tabular-nums font-medium">{formatPrice(item.unit_price * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center border-t border-border pt-2">
                <span className="font-bold text-sm text-foreground">{formatPrice(order.total)}</span>
                {order.delivery_fee > 0 && (
                  <span className="text-xs text-muted-foreground">(dont livraison {formatPrice(order.delivery_fee)})</span>
                )}
              </div>
            </div>
            {order.status !== "delivered" && order.status !== "cancelled" && (
              <div className="border-t-2 border-primary/30 bg-card p-4 space-y-3">
                <p className="text-xs font-bold text-foreground">Gestion de la commande</p>
                <div className="space-y-3">
                  {canShowButton(order, "confirm") && (
                    <button onClick={() => openAction(order, "confirm")} className="w-full flex items-center gap-3 justify-center rounded-xl py-3.5 text-sm font-bold text-white" style={{ backgroundColor: "#25D366", minHeight: 52 }}>
                      <Check size={20} /> Confirmer la commande
                    </button>
                  )}
                  {canShowButton(order, "partial_payment") && (
                    <button onClick={() => openAction(order, "partial_payment")} className="w-full flex items-center gap-3 justify-center rounded-xl py-3.5 text-sm font-bold text-white" style={{ backgroundColor: "#FFA500", minHeight: 52 }}>
                      <CreditCard size={20} /> Paiement partiel reçu
                    </button>
                  )}
                  {canShowButton(order, "full_payment") && (
                    <button onClick={() => openAction(order, "full_payment")} className="w-full flex items-center gap-3 justify-center rounded-xl py-3.5 text-sm font-bold text-white" style={{ backgroundColor: "#25D366", minHeight: 52 }}>
                      <Wallet size={20} /> Paiement total reçu
                    </button>
                  )}
                  {canShowButton(order, "delivering") && (
                    <button onClick={() => openAction(order, "delivering")} className="w-full flex items-center gap-3 justify-center rounded-xl py-3.5 text-sm font-bold text-white" style={{ backgroundColor: "#1E90FF", minHeight: 52 }}>
                      <Truck size={20} /> Livraison en cours
                    </button>
                  )}
                  {canShowButton(order, "delivered") && (
                    <button onClick={() => openAction(order, "delivered")} className="w-full flex items-center gap-3 justify-center rounded-xl py-3.5 text-sm font-bold text-white" style={{ backgroundColor: "#128C7E", minHeight: 52 }}>
                      <CheckCheck size={20} /> Commande effectuée ✓✓
                    </button>
                  )}
                  {canShowButton(order, "postponed") && (
                    <button onClick={() => openAction(order, "postponed")} className="w-full flex items-center gap-3 justify-center rounded-xl py-3.5 text-sm font-bold text-white" style={{ backgroundColor: "#607D8B", minHeight: 52 }}>
                      <Calendar size={20} /> Reporter
                    </button>
                  )}
                  {canShowButton(order, "cancel") && (
                    <>
                      <div className="border-t border-border" />
                      <button onClick={() => openAction(order, "cancel")} className="w-full flex items-center gap-3 justify-center rounded-xl py-3.5 text-sm font-bold text-white" style={{ backgroundColor: "#FF3B30", minHeight: 52 }}>
                        <X size={20} /> Annuler la commande ✖
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Confirmation dialogs */}
      <AlertDialog open={!!actionType && !!selectedOrder} onOpenChange={(open) => { if (!open) { setActionType(""); setSelectedOrder(null); } }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {actionType === "confirm" && "Confirmer la commande"}
              {actionType === "delivered" && "Marquer comme effectuée"}
              {actionType === "partial_payment" && "Paiement partiel"}
              {actionType === "full_payment" && "Paiement total"}
              {actionType === "delivering" && "Livraison en cours"}
              {actionType === "postponed" && "Reporter la commande"}
              {actionType === "cancel" && "Annuler la commande"}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                {actionType === "confirm" && (
                  <p>Confirmer la commande <strong>{selectedOrder?.order_number}</strong> ? Le client sera notifié.</p>
                )}
                {actionType === "delivered" && (
                  <p>Marquer comme livrée ? Le stock sera <strong>décrémenté automatiquement</strong> pour chaque article.</p>
                )}
                {actionType === "partial_payment" && (
                  <div className="space-y-2">
                    <p>Total de la commande : <strong>{selectedOrder && formatPrice(selectedOrder.total)}</strong></p>
                    <label className="text-sm font-medium">Montant reçu (FCFA) *</label>
                    <Input
                      type="number"
                      placeholder="Ex: 5000"
                      value={partialAmount}
                      onChange={(e) => setPartialAmount(e.target.value)}
                    />
                    {partialAmount && parseInt(partialAmount) > 0 && selectedOrder && (
                      <p className="text-sm font-bold text-orange-600">
                        Solde restant : {formatPrice(selectedOrder.total - parseInt(partialAmount))}
                      </p>
                    )}
                  </div>
                )}
                {actionType === "full_payment" && (
                  <p>Confirmer la réception du paiement intégral de <strong>{selectedOrder && formatPrice(selectedOrder.total)}</strong> ?</p>
                )}
                {actionType === "delivering" && (
                  <div className="space-y-2">
                    <p>Passer en livraison ? La modification par le client sera <strong>bloquée</strong>.</p>
                    <label className="text-sm font-medium">Nom/numéro du livreur (optionnel)</label>
                    <Input
                      placeholder="Ex: Yango #1234"
                      value={deliveryPerson}
                      onChange={(e) => setDeliveryPerson(e.target.value)}
                    />
                  </div>
                )}
                {actionType === "postponed" && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Nouvelle date de livraison *</label>
                    <Input
                      type="date"
                      value={postponedDate}
                      onChange={(e) => setPostponedDate(e.target.value)}
                    />
                    <label className="text-sm font-medium">Motif du report</label>
                    <select
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={postponedReason}
                      onChange={(e) => setPostponedReason(e.target.value)}
                    >
                      <option value="">-- Sélectionner --</option>
                      <option value="Stock insuffisant">Stock insuffisant</option>
                      <option value="Client absent">Client absent</option>
                      <option value="Zone indisponible">Zone indisponible</option>
                      <option value="Autre">Autre</option>
                    </select>
                  </div>
                )}
                {actionType === "cancel" && (
                  <div className="space-y-2">
                    <p className="text-destructive font-bold">Cette action est irréversible.</p>
                    {["confirmed", "reserved_partial", "reserved_paid"].includes(selectedOrder?.status || "") && (
                      <p className="text-sm">Les articles seront <strong>remis en stock</strong> automatiquement.</p>
                    )}
                    <label className="text-sm font-medium">Motif de l'annulation *</label>
                    <Input
                      placeholder="Ex: Client injoignable"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                    />
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Retour</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmAction}
              className={actionType === "cancel" ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}
            >
              {actionType === "cancel" ? "Oui, annuler" : "Confirmer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminOrders;
