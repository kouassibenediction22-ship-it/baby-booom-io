import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/hooks/useProducts";
import { BarChart3, TrendingUp, Package, ShoppingBag } from "lucide-react";

const AdminStats = () => {
  const { data: orders } = useQuery({
    queryKey: ["admin-orders-stats"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("total, status, created_at");
      if (error) throw error;
      return data;
    },
  });

  const { data: products } = useQuery({
    queryKey: ["admin-products-stats"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("stock, stock_alert_threshold, price");
      if (error) throw error;
      return data;
    },
  });

  const totalRevenue = orders
    ?.filter((o) => o.status === "delivered")
    .reduce((sum, o) => sum + o.total, 0) || 0;

  const todayRevenue = orders
    ?.filter((o) => {
      const d = new Date(o.created_at);
      const today = new Date();
      return d.toDateString() === today.toDateString() && o.status !== "cancelled";
    })
    .reduce((sum, o) => sum + o.total, 0) || 0;

  const totalOrders = orders?.length || 0;
  const lowStockCount = products?.filter((p) => p.stock <= (p.stock_alert_threshold || 5)).length || 0;

  const stats = [
    { icon: TrendingUp, label: "Revenu total", value: formatPrice(totalRevenue), color: "text-primary" },
    { icon: BarChart3, label: "CA du jour", value: formatPrice(todayRevenue), color: "text-primary-dark" },
    { icon: ShoppingBag, label: "Commandes", value: totalOrders.toString(), color: "text-blue-500" },
    { icon: Package, label: "Stock faible", value: lowStockCount.toString(), color: "text-destructive" },
  ];

  return (
    <div className="space-y-4">
      <h2 className="font-bold text-foreground">Statistiques</h2>

      <div className="grid grid-cols-2 gap-3">
        {stats.map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="bg-card rounded-xl p-4 shadow-card text-center">
            <Icon size={24} className={`mx-auto mb-2 ${color}`} />
            <p className="text-lg font-bold text-foreground">{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>

      <div className="bg-card rounded-xl p-4 shadow-card">
        <h3 className="font-bold text-sm text-foreground mb-3">Commandes récentes</h3>
        {orders?.slice(0, 5).map((order) => (
          <div key={order.created_at} className="flex justify-between py-2 border-b border-border last:border-0 text-xs">
            <span className="text-muted-foreground">
              {new Date(order.created_at).toLocaleDateString("fr-FR")}
            </span>
            <span className="font-bold tabular-nums">{formatPrice(order.total)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminStats;
