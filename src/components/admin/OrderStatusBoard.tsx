import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import type { Database } from "@/integrations/supabase/types";
import { Inbox, CheckCircle, Package, Heart, HeartHandshake, Truck, CheckCheck, Calendar, XCircle } from "lucide-react";

type OrderStatus = Database["public"]["Enums"]["order_status"];

const statusConfig: { status: OrderStatus; label: string; icon: React.ReactNode; bg: string; text: string }[] = [
  { status: "received", label: "Reçues", icon: <Inbox size={18} />, bg: "bg-blue-50", text: "text-blue-700" },
  { status: "confirmed", label: "Confirmées", icon: <CheckCircle size={18} />, bg: "bg-emerald-50", text: "text-emerald-700" },
  { status: "preparing", label: "Préparation", icon: <Package size={18} />, bg: "bg-yellow-50", text: "text-yellow-700" },
  { status: "reserved_partial", label: "Solde à payer", icon: <Heart size={18} />, bg: "bg-orange-50", text: "text-orange-700" },
  { status: "reserved_paid", label: "Payées", icon: <HeartHandshake size={18} />, bg: "bg-green-50", text: "text-green-800" },
  { status: "delivering", label: "En livraison", icon: <Truck size={18} />, bg: "bg-sky-50", text: "text-sky-700" },
  { status: "delivered", label: "Effectuées", icon: <CheckCheck size={18} />, bg: "bg-teal-50", text: "text-teal-800" },
  { status: "postponed", label: "Reportées", icon: <Calendar size={18} />, bg: "bg-slate-50", text: "text-slate-600" },
  { status: "cancelled", label: "Annulées", icon: <XCircle size={18} />, bg: "bg-red-50", text: "text-red-700" },
];

const OrderStatusBoard = () => {
  const navigate = useNavigate();
  const [counts, setCounts] = useState<Record<OrderStatus, number>>({} as any);
  const [loading, setLoading] = useState(true);

  const fetchCounts = async () => {
    const { data, error } = await supabase.from("orders").select("status");
    if (error) return;
    const map: Record<string, number> = {};
    for (const row of data || []) {
      map[row.status] = (map[row.status] || 0) + 1;
    }
    setCounts(map as any);
    setLoading(false);
  };

  useEffect(() => {
    fetchCounts();
    const channel = supabase
      .channel("order-status-board")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        fetchCounts();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const total = Object.values(counts).reduce((s, v) => s + v, 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[#111B21] font-bold text-base">Commandes par statut</h2>
        <span className="text-xs text-muted-foreground font-medium">{total} total</span>
      </div>

      {loading ? (
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-[72px] bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {statusConfig.map(({ status, label, icon, bg, text }) => {
            const count = counts[status] || 0;
            return (
              <button
                key={status}
                onClick={() => navigate(`/admin/orders?status=${status}`)}
                className={`${bg} rounded-xl p-3 flex flex-col items-center gap-1 active:scale-95 transition-transform border border-transparent hover:border-border`}
              >
                <span className={`${text} leading-none`}>{icon}</span>
                <span className={`text-xl font-bold ${text} tabular-nums`}>{count}</span>
                <span className="text-[10px] text-muted-foreground font-medium leading-tight text-center">{label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default OrderStatusBoard;
