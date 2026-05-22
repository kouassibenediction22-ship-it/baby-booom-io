import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/hooks/useProducts";
import type { Database } from "@/integrations/supabase/types";

type PaymentMethod = Database["public"]["Enums"]["payment_method"];

const methodConfig: Record<PaymentMethod, { label: string; icon: string; bg: string; text: string }> = {
  orange_money: { label: "Orange Money", icon: "OM", bg: "bg-orange-50", text: "text-orange-700" },
  wave: { label: "Wave", icon: "W", bg: "bg-blue-50", text: "text-blue-700" },
  mtn_money: { label: "MTN Money", icon: "MT", bg: "bg-yellow-50", text: "text-yellow-700" },
  cash: { label: "Espèces", icon: "F", bg: "bg-emerald-50", text: "text-emerald-700" },
};

const RevenueByPayment = () => {
  const [data, setData] = useState<{ method: PaymentMethod; total: number; count: number }[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    const { data: orders, error } = await supabase
      .from("orders")
      .select("payment_method, total")
      .eq("status", "delivered");
    if (error) return;

    const map: Record<string, { total: number; count: number }> = {};
    for (const o of orders || []) {
      const m = o.payment_method || "cash";
      if (!map[m]) map[m] = { total: 0, count: 0 };
      map[m].total += o.total;
      map[m].count += 1;
    }

    const result = Object.entries(map)
      .map(([method, v]) => ({ method: method as PaymentMethod, ...v }))
      .sort((a, b) => b.total - a.total);

    setData(result);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    const channel = supabase
      .channel("revenue-by-payment")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => fetchData())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const grandTotal = data.reduce((s, d) => s + d.total, 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[#111B21] font-bold text-base">CA par paiement</h2>
        <span className="text-xs text-muted-foreground font-medium">{formatPrice(grandTotal)}</span>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : data.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4">Aucune commande effectuée</p>
      ) : (
        <div className="space-y-2">
          {data.map(({ method, total, count }) => {
            const config = methodConfig[method] || methodConfig.cash;
            const pct = grandTotal > 0 ? Math.round((total / grandTotal) * 100) : 0;
            return (
              <div key={method} className={`${config.bg} rounded-xl p-3 flex items-center gap-3`}>
                <span className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${config.text} ${config.bg} border`}>{config.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className={`text-sm font-semibold ${config.text}`}>{config.label}</span>
                    <span className={`text-sm font-bold ${config.text} tabular-nums`}>{formatPrice(total)}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-1.5 bg-black/5 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${config.text.replace("text-", "bg-")} opacity-60`} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-[10px] text-muted-foreground tabular-nums">{count} cmd · {pct}%</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RevenueByPayment;
