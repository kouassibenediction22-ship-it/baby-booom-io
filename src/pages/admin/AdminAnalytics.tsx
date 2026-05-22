import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/hooks/useProducts";
import { format } from "date-fns";
import {
  BarChart3, TrendingUp, ShoppingBag, Target, Package, ArrowUpRight, ArrowDownRight, CalendarIcon, X,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area,
} from "recharts";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const COLORS = ["hsl(var(--primary))", "hsl(var(--wa-teal-dark))", "hsl(var(--wa-teal-medium))", "#34B7F1", "#F5F0E8"];
type Period = "day" | "week" | "month";

const AdminAnalytics = () => {
  const [period, setPeriod] = useState<Period>("day");
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();

  const { data: orders } = useQuery({
    queryKey: ["analytics-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("total, status, created_at, customer_city, payment_method, delivery_fee, subtotal")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: orderItems } = useQuery({
    queryKey: ["analytics-order-items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("order_items")
        .select("product_name, quantity, unit_price");
      if (error) throw error;
      return data;
    },
  });

  // Filter orders by date range
  const filteredOrders = useMemo(() => {
    if (!orders) return [];
    return orders.filter((o) => {
      const d = new Date(o.created_at);
      if (dateFrom && d < new Date(dateFrom.setHours(0, 0, 0, 0))) return false;
      if (dateTo && d > new Date(new Date(dateTo).setHours(23, 59, 59, 999))) return false;
      return true;
    });
  }, [orders, dateFrom, dateTo]);

  const hasDateFilter = dateFrom || dateTo;

  // KPIs (use filteredOrders)
  const delivered = filteredOrders.filter((o) => o.status === "delivered");
  const totalRevenue = delivered.reduce((s, o) => s + o.total, 0);
  const totalOrders = filteredOrders.length;
  const deliveredCount = delivered.length;
  const conversionRate = totalOrders > 0 ? Math.round((deliveredCount / totalOrders) * 100) : 0;
  const avgOrderValue = deliveredCount > 0 ? Math.round(totalRevenue / deliveredCount) : 0;

  // Compare with previous period
  const today = new Date();
  const todayRevenue = delivered.filter((o) => new Date(o.created_at).toDateString() === today.toDateString()).reduce((s, o) => s + o.total, 0);
  const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayRevenue = delivered.filter((o) => new Date(o.created_at).toDateString() === yesterday.toDateString()).reduce((s, o) => s + o.total, 0);
  const revenueChange = yesterdayRevenue > 0 ? Math.round(((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100) : 0;

  // Build time series based on period
  const chartData = useMemo(() => {
    if (!filteredOrders.length) return [];
    const now = dateTo || new Date();

    if (period === "day") {
      return Array.from({ length: 14 }, (_, i) => {
        const d = new Date(now); d.setDate(d.getDate() - (13 - i));
        const key = d.toISOString().split("T")[0];
        const dayOrders = filteredOrders.filter((o) => o.created_at.startsWith(key) && o.status !== "cancelled");
        return {
          label: d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }),
          revenue: dayOrders.reduce((s, o) => s + o.total, 0),
          orders: dayOrders.length,
        };
      });
    }

    if (period === "week") {
      return Array.from({ length: 8 }, (_, i) => {
        const weekEnd = new Date(now); weekEnd.setDate(weekEnd.getDate() - (7 - i) * 7);
        const weekStart = new Date(weekEnd); weekStart.setDate(weekStart.getDate() - 6);
        const weekOrders = filteredOrders.filter((o) => {
          const d = new Date(o.created_at);
          return d >= weekStart && d <= weekEnd && o.status !== "cancelled";
        });
        return {
          label: `S${weekStart.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}`,
          revenue: weekOrders.reduce((s, o) => s + o.total, 0),
          orders: weekOrders.length,
        };
      });
    }

    // month
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const monthOrders = filteredOrders.filter((o) => o.created_at.startsWith(monthKey) && o.status !== "cancelled");
      return {
        label: d.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }),
        revenue: monthOrders.reduce((s, o) => s + o.total, 0),
        orders: monthOrders.length,
      };
    });
  }, [filteredOrders, period, dateTo]);

  // Orders by status
  const statusMap: Record<string, string> = { received: "Reçues", confirmed: "Confirmées", preparing: "Préparation", delivering: "Livraison", delivered: "Livrées", cancelled: "Annulées", reserved_partial: "Rés. partielle", reserved_paid: "Rés. payée", postponed: "Reportées" };
  const statusData = Object.entries(statusMap).map(([key, name]) => ({
    name, value: filteredOrders.filter((o) => o.status === key).length,
  })).filter((d) => d.value > 0);

  // Top products
  const topProducts = useMemo(() => {
    const sales: Record<string, { qty: number; revenue: number }> = {};
    orderItems?.forEach((item) => {
      if (!sales[item.product_name]) sales[item.product_name] = { qty: 0, revenue: 0 };
      sales[item.product_name].qty += item.quantity;
      sales[item.product_name].revenue += item.quantity * item.unit_price;
    });
    return Object.entries(sales).sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 5);
  }, [orderItems]);

  // Revenue by city
  const cityData = useMemo(() => {
    const map: Record<string, number> = {};
    delivered.forEach((o) => { map[o.customer_city] = (map[o.customer_city] || 0) + o.total; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([city, revenue]) => ({ city, revenue }));
  }, [delivered]);

  const kpis = [
    { icon: TrendingUp, label: "Revenu total", value: formatPrice(totalRevenue), sub: todayRevenue > 0 ? `${formatPrice(todayRevenue)} aujourd'hui` : undefined, change: revenueChange, bg: "bg-yellow-50", color: "text-primary" },
    { icon: ShoppingBag, label: "Commandes", value: totalOrders.toString(), sub: `${deliveredCount} livrées`, bg: "bg-blue-50", color: "text-blue-500" },
    { icon: Target, label: "Taux conversion", value: `${conversionRate}%`, bg: "bg-purple-50", color: "text-purple-500" },
    { icon: BarChart3, label: "Panier moyen", value: formatPrice(avgOrderValue), bg: "bg-orange-50", color: "text-orange-500" },
  ];

  const periodLabels: Record<Period, string> = { day: "Jour", week: "Semaine", month: "Mois" };

  return (
    <div className="space-y-4">
      {/* Date range filter */}
      <div className="flex flex-wrap items-center gap-2">
        <CalendarIcon size={16} className="text-muted-foreground" />
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn("text-xs gap-1.5", !dateFrom && "text-muted-foreground")}>
              {dateFrom ? format(dateFrom, "dd/MM/yyyy") : "Date début"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus className={cn("p-3 pointer-events-auto")} />
          </PopoverContent>
        </Popover>
        <span className="text-xs text-muted-foreground">→</span>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={cn("text-xs gap-1.5", !dateTo && "text-muted-foreground")}>
              {dateTo ? format(dateTo, "dd/MM/yyyy") : "Date fin"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="single" selected={dateTo} onSelect={setDateTo} initialFocus className={cn("p-3 pointer-events-auto")} />
          </PopoverContent>
        </Popover>
        {hasDateFilter && (
          <Button variant="ghost" size="sm" onClick={() => { setDateFrom(undefined); setDateTo(undefined); }} className="text-xs gap-1 text-muted-foreground">
            <X size={14} /> Réinitialiser
          </Button>
        )}
      </div>

      {/* Quick date shortcuts */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { label: "Aujourd'hui", fn: () => { const t = new Date(); setDateFrom(t); setDateTo(t); } },
          { label: "7 jours", fn: () => { const t = new Date(); const f = new Date(t); f.setDate(f.getDate() - 6); setDateFrom(f); setDateTo(t); } },
          { label: "30 jours", fn: () => { const t = new Date(); const f = new Date(t); f.setDate(f.getDate() - 29); setDateFrom(f); setDateTo(t); } },
          { label: "Ce mois", fn: () => { const t = new Date(); setDateFrom(new Date(t.getFullYear(), t.getMonth(), 1)); setDateTo(t); } },
          { label: "Tout", fn: () => { setDateFrom(undefined); setDateTo(undefined); } },
        ].map(({ label, fn }) => (
          <button
            key={label}
            onClick={fn}
            className={cn(
              "text-xs px-3 py-1.5 rounded-full font-medium transition-colors",
              (!hasDateFilter && label === "Tout") ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map(({ icon: Icon, label, value, sub, change, bg, color }) => (
          <div key={label} className="bg-card rounded-xl p-4 shadow-sm">
            <div className="flex items-start justify-between">
              <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center`}>
                <Icon size={18} className={color} />
              </div>
              {change !== undefined && change !== 0 && (
                <span className={`flex items-center gap-0.5 text-xs font-bold ${change > 0 ? "text-primary" : "text-destructive"}`}>
                  {change > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                  {Math.abs(change)}%
                </span>
              )}
            </div>
            <p className="text-lg font-bold text-foreground mt-2">{value}</p>
            <p className="text-xs text-muted-foreground">{label}</p>
            {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
          </div>
        ))}
      </div>

      {/* Period selector + Revenue/Orders chart */}
      <div className="bg-card rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-sm text-foreground">Ventes</h3>
          <div className="flex bg-muted rounded-lg p-0.5 gap-0.5">
            {(["day", "week", "month"] as Period[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`text-xs px-3 py-1.5 rounded-md font-medium transition-colors ${
                  period === p ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {periodLabels[p]}
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
            <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
            <Tooltip
              formatter={(value: number, name: string) => [name === "revenue" ? formatPrice(value) : value, name === "revenue" ? "Revenu" : "Commandes"]}
              contentStyle={{ borderRadius: 12, fontSize: 12, background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
            />
            <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fill="url(#colorRevenue)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>

        {/* Orders bar below */}
        <ResponsiveContainer width="100%" height={100} className="mt-2">
          <BarChart data={chartData}>
            <XAxis dataKey="label" tick={{ fontSize: 9 }} stroke="hsl(var(--muted-foreground))" />
            <YAxis tick={{ fontSize: 9 }} stroke="hsl(var(--muted-foreground))" allowDecimals={false} />
            <Tooltip
              formatter={(value: number) => [value, "Commandes"]}
              contentStyle={{ borderRadius: 12, fontSize: 12, background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }}
            />
            <Bar dataKey="orders" fill="hsl(var(--wa-teal-medium))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* 2 columns on desktop */}
      <div className="grid lg:grid-cols-2 gap-4">
        {/* Orders by Status */}
        <div className="bg-card rounded-xl p-4 shadow-sm">
          <h3 className="font-bold text-sm text-foreground mb-3">Répartition par statut</h3>
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} innerRadius={35} label={({ name, value }) => `${name}: ${value}`}>
                  {statusData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">Aucune donnée</p>
          )}
        </div>

        {/* Revenue by City */}
        <div className="bg-card rounded-xl p-4 shadow-sm">
          <h3 className="font-bold text-sm text-foreground mb-3">Revenus par ville</h3>
          {cityData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={cityData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
                <YAxis dataKey="city" type="category" tick={{ fontSize: 10 }} width={80} stroke="hsl(var(--muted-foreground))" />
                <Tooltip formatter={(value: number) => formatPrice(value)} contentStyle={{ borderRadius: 12, fontSize: 12 }} />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">Aucune donnée</p>
          )}
        </div>
      </div>

      {/* Top Products */}
      <div className="bg-card rounded-xl p-4 shadow-sm">
        <h3 className="font-bold text-sm text-foreground mb-3">Top 5 produits</h3>
        {topProducts.length > 0 ? (
          <div className="space-y-3">
            {topProducts.map(([name, data], i) => {
              const maxRevenue = topProducts[0][1].revenue;
              return (
                <div key={name} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="text-xs font-bold text-muted-foreground w-5 shrink-0">{i + 1}</span>
                      <p className="text-sm font-medium text-foreground truncate">{name}</p>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <p className="text-sm font-bold text-foreground">{formatPrice(data.revenue)}</p>
                      <p className="text-[10px] text-muted-foreground">{data.qty} vendus</p>
                    </div>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(data.revenue / maxRevenue) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">Aucune vente</p>
        )}
      </div>
    </div>
  );
};

export default AdminAnalytics;
