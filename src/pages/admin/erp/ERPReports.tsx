import { useState, useEffect, useMemo, lazy, Suspense } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatFCFA } from "@/lib/erp-utils";

const AdminAnalytics = lazy(() => import("@/pages/admin/AdminAnalytics"));
const AdminStats = lazy(() => import("@/pages/admin/AdminStats"));
const RevenueByPayment = lazy(() => import("@/components/admin/RevenueByPayment"));
const TopSellingProducts = lazy(() => import("@/components/admin/TopSellingProducts"));
const OrdersChart30Days = lazy(() => import("@/components/admin/OrdersChart30Days"));
const ERPCharts = lazy(() => import("@/components/admin/ERPCharts"));

type ReportType = "daily" | "weekly" | "monthly" | "yearly" | "custom" | "top";
type ViewType = "erp" | "analytics" | "stats" | "ca_paiement" | "top10" | "30jours";

const erpTabs = [
  { id: "daily" as ReportType, label: "Jour" },
  { id: "weekly" as ReportType, label: "Semaine" },
  { id: "monthly" as ReportType, label: "Mois" },
  { id: "yearly" as ReportType, label: "Année" },
  { id: "custom" as ReportType, label: "Perso" },
  { id: "top" as ReportType, label: "Top" },
];

const viewTabs = [
  { id: "erp" as ViewType, label: "Rapports ERP" },
  { id: "analytics" as ViewType, label: "Analytics" },
  { id: "stats" as ViewType, label: "Statistiques" },
  { id: "ca_paiement" as ViewType, label: "CA par paiement" },
  { id: "top10" as ViewType, label: "Top 10 produits" },
  { id: "30jours" as ViewType, label: "30 derniers jours" },
];

const ERPReports = () => {
  const [activeView, setActiveView] = useState<ViewType>("erp");
  const [activeTab, setActiveTab] = useState<ReportType>("daily");
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [dateFrom, setDateFrom] = useState(new Date().toISOString().split('T')[0]);
  const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    const { data: o } = await supabase.from('orders').select('*, order_items(*)').eq('status', 'delivered');
    setOrders(o || []);
    const { data: p } = await supabase.from('products').select('*');
    setProducts(p || []);
  };

  const getDateRange = (): [string, string] => {
    const d = new Date(date);
    if (activeTab === "daily") return [date, date];
    if (activeTab === "weekly") {
      const start = new Date(d); start.setDate(d.getDate() - d.getDay() + 1);
      const end = new Date(start); end.setDate(start.getDate() + 6);
      return [start.toISOString().split('T')[0], end.toISOString().split('T')[0]];
    }
    if (activeTab === "monthly") {
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      return [start.toISOString().split('T')[0], end.toISOString().split('T')[0]];
    }
    if (activeTab === "yearly") return [`${d.getFullYear()}-01-01`, `${d.getFullYear()}-12-31`];
    return [dateFrom, dateTo];
  };

  const [rangeStart, rangeEnd] = getDateRange();

  const filteredOrders = useMemo(() => orders.filter(o => o.created_at.split('T')[0] >= rangeStart && o.created_at.split('T')[0] <= rangeEnd), [orders, rangeStart, rangeEnd]);

  const ca = filteredOrders.reduce((s, o) => s + (o.subtotal || 0), 0);

  let totalItemsSold = 0;
  for (const order of filteredOrders) {
    for (const item of (order.order_items || [])) {
      totalItemsSold += item.quantity;
    }
  }

  const weeklyChartData = useMemo(() => {
    if (activeTab !== "weekly") return [];
    const days = [];
    const start = new Date(rangeStart);
    for (let i = 0; i < 7; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const ds = d.toISOString().split('T')[0];
      const dayCA = orders.filter(o => o.created_at.split('T')[0] === ds).reduce((s: number, o: any) => s + (o.subtotal || 0), 0);
      days.push({ name: d.toLocaleDateString('fr-FR', { weekday: 'short' }), CA: dayCA });
    }
    return days;
  }, [activeTab, rangeStart, orders]);

  const monthlyChartData = useMemo(() => {
    if (activeTab !== "yearly") return [];
    const d = new Date(date);
    return Array.from({ length: 12 }, (_, i) => {
      const ms = `${d.getFullYear()}-${String(i + 1).padStart(2, '0')}`;
      return {
        name: new Date(d.getFullYear(), i).toLocaleDateString('fr-FR', { month: 'short' }),
        Ventes: orders.filter(o => o.created_at.substring(0, 7) === ms).reduce((s: number, o: any) => s + (o.subtotal || 0), 0),
        Dépenses: 0,
      };
    });
  }, [activeTab, date, orders]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; ca: number }>();
    for (const order of filteredOrders) {
      for (const item of (order.order_items || [])) {
        const prod = products.find(p => p.id === item.product_id);
        const existing = map.get(item.product_id) || { name: item.product_name || prod?.name || '?', qty: 0, ca: 0 };
        existing.qty += item.quantity;
        existing.ca += item.unit_price * item.quantity;
        map.set(item.product_id, existing);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.ca - a.ca).slice(0, 10);
  }, [filteredOrders, products]);

  return (
    <div className="space-y-4 mt-2">
      {/* View selector */}
      <div className="flex flex-wrap gap-1.5">
        {viewTabs.map(t => (
          <button key={t.id} onClick={() => setActiveView(t.id)}
            className={`text-[12px] px-3.5 py-1.5 rounded-full font-medium transition-colors ${
              activeView === t.id ? 'bg-[#2AABEE] text-white shadow-sm' : 'bg-white text-gray-500 border border-gray-200'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      <Suspense fallback={<div className="text-center py-8 text-sm text-muted-foreground">Chargement…</div>}>
        {activeView === "analytics" && <AdminAnalytics />}
        {activeView === "stats" && <AdminStats />}
        {activeView === "ca_paiement" && <RevenueByPayment />}
        {activeView === "top10" && <TopSellingProducts />}
        {activeView === "30jours" && <OrdersChart30Days />}
      </Suspense>

      {activeView === "erp" && (
        <>
          {/* Period tabs */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex">
              {erpTabs.map(t => (
                <button key={t.id} onClick={() => setActiveTab(t.id)}
                  className={`flex-1 py-2.5 text-[12px] font-medium whitespace-nowrap px-2 relative transition-colors ${activeTab === t.id ? 'text-[#2AABEE]' : 'text-gray-400'}`}>
                  {t.label}
                  {activeTab === t.id && <span className="absolute bottom-0 left-1/4 right-1/4 h-[2.5px] bg-[#2AABEE] rounded-t-full" />}
                </button>
              ))}
            </div>
          </div>

          {/* Date picker */}
          <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-gray-100">
            {activeTab === "custom" ? (
              <div className="flex gap-2">
                <div className="flex-1">
                  <label className="text-[10px] text-gray-400">Du</label>
                  <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-full border border-gray-200 rounded-xl px-2 py-1.5 text-[12px] focus:outline-none focus:border-[#2AABEE]" />
                </div>
                <div className="flex-1">
                  <label className="text-[10px] text-gray-400">Au</label>
                  <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="w-full border border-gray-200 rounded-xl px-2 py-1.5 text-[12px] focus:outline-none focus:border-[#2AABEE]" />
                </div>
              </div>
            ) : activeTab !== "top" && (
              <input type="date" value={date} onChange={e => setDate(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-[13px] focus:outline-none focus:border-[#2AABEE]" />
            )}
            <p className="text-[11px] text-gray-400 mt-2">Période: {rangeStart} → {rangeEnd}</p>
          </div>

          {activeTab !== "top" && (
            <>
              {/* KPI grid */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { l: "Chiffre d'affaires", v: formatFCFA(ca), c: "text-[#2AABEE]" },
                  { l: "Articles vendus", v: totalItemsSold.toString(), c: "text-[#2AABEE]" },
                ].map(kpi => (
                  <div key={kpi.l} className="bg-white rounded-2xl p-3 shadow-sm border border-gray-100">
                    <p className="text-[11px] text-gray-400">{kpi.l}</p>
                    <p className={`font-bold text-[14px] ${kpi.c}`}>{kpi.v}</p>
                  </div>
                ))}
              </div>

              {/* Charts */}
              <Suspense fallback={<div className="h-[200px] bg-muted rounded-xl animate-pulse" />}>
                <ERPCharts activeTab={activeTab} weeklyChartData={weeklyChartData} monthlyChartData={monthlyChartData} />
              </Suspense>

              {/* Order list */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-50">
                  <h3 className="text-[13px] font-semibold text-gray-800">Ventes ({filteredOrders.length})</h3>
                </div>
                {filteredOrders.slice(0, 10).map((o: any, idx: number) => (
                  <div key={o.id} className={`flex justify-between px-4 py-2.5 text-[12px] ${idx < Math.min(filteredOrders.length, 10) - 1 ? 'border-b border-gray-50' : ''}`}>
                    <span className="text-gray-500">{o.order_number} • {o.customer_name}</span>
                    <span className="font-bold text-[#2AABEE]">{formatFCFA(o.total)}</span>
                  </div>
                ))}
                {filteredOrders.length === 0 && <p className="text-[13px] text-gray-400 text-center py-6">Aucune vente</p>}
              </div>
            </>
          )}

          {activeTab === "top" && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-50">
                <h3 className="text-[13px] font-semibold text-gray-800">Top produits</h3>
              </div>
              {topProducts.map((p, i) => (
                <div key={i} className={`flex items-center gap-3 px-4 py-3 ${i < topProducts.length - 1 ? 'border-b border-gray-50' : ''}`}>
                  <span className="w-7 h-7 bg-[#2AABEE] text-white rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-gray-800 truncate">{p.name}</p>
                    <p className="text-[11px] text-gray-400">{p.qty} vendus</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[13px] font-bold text-[#2AABEE]">{formatFCFA(p.ca)}</p>
                  </div>
                </div>
              ))}
              {topProducts.length === 0 && <p className="text-[13px] text-gray-400 text-center py-8">Aucune vente</p>}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ERPReports;
