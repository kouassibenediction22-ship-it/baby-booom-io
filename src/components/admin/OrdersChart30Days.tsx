import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/hooks/useProducts";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

interface DayData {
  date: string;
  label: string;
  orders: number;
  revenue: number;
}

const OrdersChart30Days = () => {
  const [data, setData] = useState<DayData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    const since = new Date();
    since.setDate(since.getDate() - 29);
    const sinceStr = since.toISOString().split("T")[0];

    const { data: orders, error } = await supabase
      .from("orders")
      .select("created_at, total, status")
      .gte("created_at", sinceStr + "T00:00:00")
      .neq("status", "cancelled");
    if (error) return;

    const map: Record<string, { orders: number; revenue: number }> = {};

    // Pre-fill 30 days
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      map[key] = { orders: 0, revenue: 0 };
    }

    for (const o of orders || []) {
      const key = o.created_at.split("T")[0];
      if (map[key]) {
        map[key].orders += 1;
        map[key].revenue += o.total;
      }
    }

    const result: DayData[] = Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({
        date,
        label: new Date(date).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }),
        ...v,
      }));

    setData(result);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    const channel = supabase
      .channel("orders-chart-30d")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => fetchData())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const totalOrders = data.reduce((s, d) => s + d.orders, 0);
  const totalRevenue = data.reduce((s, d) => s + d.revenue, 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[#111B21] font-bold text-base">30 derniers jours</h2>
        <div className="text-right">
          <span className="text-xs text-muted-foreground">{totalOrders} cmd · </span>
          <span className="text-xs font-bold text-[#075E54]">{formatPrice(totalRevenue)}</span>
        </div>
      </div>

      {loading ? (
        <div className="h-[200px] bg-muted rounded-xl animate-pulse" />
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3">
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 9, fill: "#999" }}
                tickLine={false}
                axisLine={false}
                interval={Math.floor(data.length / 6)}
              />
              <YAxis tick={{ fontSize: 9, fill: "#999" }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #eee" }}
                formatter={(value: number, name: string) => [
                  name === "orders" ? `${value} commandes` : formatPrice(value),
                  name === "orders" ? "Commandes" : "CA",
                ]}
                labelFormatter={(l) => l}
              />
              <Bar dataKey="orders" fill="#25D366" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default OrdersChart30Days;
