import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatFCFA, ACTION_TYPE_LABELS } from "@/lib/erp-utils";
import { TrendingUp, ShoppingCart, AlertTriangle, Package, ChevronRight, Activity, Users, Eye, UserPlus, UserCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";

const sb = supabase as any;

const ERPDashboard = () => {
  const navigate = useNavigate();
  const [kpis, setKpis] = useState({
    caToday: 0, caMonth: 0, caYear: 0, caAllTime: 0,
    ordersTotal: 0, ordersToday: 0, ordersMonth: 0,
    lowStock: 0, outOfStock: 0, stockValue: 0,
  });
  const [ordersByStatus, setOrdersByStatus] = useState<Record<string, number>>({});
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<any[]>([]);
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  const [audience, setAudience] = useState<{
    visitors_today: number;
    visitors_period: number;
    visitors_total: number;
    registered_users: number;
    active_users_24h: number;
    new_users_today: number;
    new_users_period: number;
    period_label: string;
  } | null>(null);
  const [audiencePeriod, setAudiencePeriod] = useState<'7d' | '30d' | 'month'>('month');

  useEffect(() => {
    loadDashboard();
    loadAudience(audiencePeriod);
    // Realtime subscription
    const channel = supabase
      .channel('erp-dashboard')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => loadDashboard())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activity_logs' }, () => loadLogs())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'site_visits' }, () => loadAudience(audiencePeriod))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audiencePeriod]);

  const loadLogs = async () => {
    const { data } = await sb.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(20);
    setActivityLogs(data || []);
  };

  const loadAudience = async (period: '7d' | '30d' | 'month' = 'month') => {
    const { data, error } = await sb.rpc('get_audience_stats', { p_period: period });
    if (!error && data) setAudience(data as any);
  };

  const loadDashboard = async () => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const yearStart = `${now.getFullYear()}-01-01`;

    // All delivered orders
    const { data: allOrders } = await supabase.from('orders').select('*, order_items(*)');
    const { data: products } = await supabase.from('products').select('*').eq('is_active', true);

    const orders = allOrders || [];
    const prods = products || [];

    // Orders by status
    const statusCounts: Record<string, number> = {};
    orders.forEach((o: any) => { statusCounts[o.status] = (statusCounts[o.status] || 0) + 1; });
    setOrdersByStatus(statusCounts);

    const delivered = orders.filter((o: any) => o.status === 'delivered');

    // CA calculations
    const caAllTime = delivered.reduce((s: number, o: any) => s + (o.subtotal || 0), 0);
    const caYear = delivered.filter((o: any) => o.created_at >= yearStart).reduce((s: number, o: any) => s + (o.subtotal || 0), 0);
    const caMonth = delivered.filter((o: any) => o.created_at >= monthStart).reduce((s: number, o: any) => s + (o.subtotal || 0), 0);
    const caToday = delivered.filter((o: any) => o.created_at.split('T')[0] === today).reduce((s: number, o: any) => s + (o.subtotal || 0), 0);

    const ordersToday = orders.filter((o: any) => o.created_at.split('T')[0] === today).length;
    const ordersMonth = orders.filter((o: any) => o.created_at >= monthStart).length;

    // Stock stats
    const low = prods.filter((p: any) => p.stock > 0 && p.stock <= (p.stock_alert_threshold || 5));
    const outOfStock = prods.filter((p: any) => p.stock === 0).length;
    const stockValue = prods.reduce((s: number, p: any) => s + (p.stock * p.price), 0);

    setKpis({
      caToday, caMonth, caYear, caAllTime,
      ordersTotal: orders.length, ordersToday, ordersMonth,
      lowStock: low.length, outOfStock, stockValue,
    });

    setRecentOrders(orders.sort((a: any, b: any) => b.created_at.localeCompare(a.created_at)).slice(0, 5));
    setLowStockProducts(low.slice(0, 5));
    loadLogs();
  };

  const statusLabels: Record<string, string> = {
    received: 'Reçues', confirmed: 'Confirmées', preparing: 'En prép.',
    delivering: 'Livraison', delivered: 'Effectuées', cancelled: 'Annulées',
    reserved_partial: 'Réservées', reserved_paid: 'Payées', postponed: 'Reportées',
  };

  return (
    <div className="space-y-4 mt-2">
      {/* Welcome */}
      <div className="bg-gradient-to-br from-[#2AABEE] to-[#1d8fcc] rounded-2xl p-4 text-white shadow-lg">
        <p className="text-sm opacity-80">Bienvenue 👋</p>
        <h2 className="text-lg font-bold mt-0.5">Tableau de bord ERP</h2>
        <p className="text-xs opacity-70 mt-1">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </div>

      {/* Audience Block */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
          <h3 className="font-semibold text-[14px] text-gray-800 flex items-center gap-2">
            <Users size={16} className="text-[#2AABEE]" /> Audience &amp; utilisateurs
          </h3>
          <div className="flex items-center gap-1 bg-gray-100 rounded-full p-0.5">
            {([
              { v: '7d', l: '7 jours' },
              { v: '30d', l: '30 jours' },
              { v: 'month', l: 'Ce mois' },
            ] as const).map((opt) => (
              <button
                key={opt.v}
                onClick={() => setAudiencePeriod(opt.v)}
                className={`text-[11px] px-2.5 py-1 rounded-full transition-colors ${
                  audiencePeriod === opt.v
                    ? 'bg-[#2AABEE] text-white font-semibold shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                {opt.l}
              </button>
            ))}
          </div>
        </div>
        {audience ? (
          <>
            <p className="text-[11px] text-gray-400 mb-1.5 flex items-center gap-1.5">
              <Eye size={12} /> Visiteurs uniques
            </p>
            <div className="grid grid-cols-3 gap-2 mb-3">
              <div className="bg-blue-50 rounded-xl p-2.5 text-center">
                <p className="text-[16px] font-bold text-[#2AABEE]">{audience.visitors_today}</p>
                <p className="text-[10px] text-gray-400">Aujourd'hui</p>
              </div>
              <div className="bg-blue-50 rounded-xl p-2.5 text-center">
                <p className="text-[16px] font-bold text-[#2AABEE]">{audience.visitors_period}</p>
                <p className="text-[10px] text-gray-400">{audience.period_label}</p>
              </div>
              <div className="bg-blue-50 rounded-xl p-2.5 text-center">
                <p className="text-[16px] font-bold text-[#2AABEE]">{audience.visitors_total}</p>
                <p className="text-[10px] text-gray-400">Total</p>
              </div>
            </div>

            <p className="text-[11px] text-gray-400 mb-1.5 flex items-center gap-1.5">
              <UserPlus size={12} /> Comptes utilisateurs
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-emerald-50 rounded-xl p-2.5 text-center">
                <p className="text-[16px] font-bold text-emerald-600">{audience.registered_users}</p>
                <p className="text-[10px] text-gray-400">Inscrits (total)</p>
              </div>
              <div className="bg-emerald-50 rounded-xl p-2.5 text-center flex flex-col items-center">
                <p className="text-[16px] font-bold text-emerald-600 flex items-center gap-1">
                  <UserCheck size={14} />{audience.active_users_24h}
                </p>
                <p className="text-[10px] text-gray-400">Connectés (24h)</p>
              </div>
              <div className="bg-emerald-50/60 rounded-xl p-2.5 text-center">
                <p className="text-[14px] font-bold text-emerald-600">{audience.new_users_today}</p>
                <p className="text-[10px] text-gray-400">Inscriptions aujourd'hui</p>
              </div>
              <div className="bg-emerald-50/60 rounded-xl p-2.5 text-center">
                <p className="text-[14px] font-bold text-emerald-600">{audience.new_users_period}</p>
                <p className="text-[10px] text-gray-400">Inscriptions • {audience.period_label.toLowerCase()}</p>
              </div>
            </div>
          </>
        ) : (
          <p className="text-[12px] text-gray-400 text-center py-4">Chargement des statistiques…</p>
        )}
      </div>

      {/* CA Block */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <h3 className="font-semibold text-[14px] text-gray-800 mb-3 flex items-center gap-2">
          <TrendingUp size={16} className="text-[#2AABEE]" /> Chiffre d'affaires
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {[
            { l: "Aujourd'hui", v: kpis.caToday },
            { l: "Ce mois", v: kpis.caMonth },
            { l: "Cette année", v: kpis.caYear },
            { l: "Total", v: kpis.caAllTime },
          ].map(item => (
            <div key={item.l} className="bg-[#2AABEE]/5 rounded-xl p-3">
              <p className="text-[10px] text-gray-400">{item.l}</p>
              <p className="text-[14px] font-bold text-[#2AABEE]">{formatFCFA(item.v)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Orders Block */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <h3 className="font-semibold text-[14px] text-gray-800 mb-3 flex items-center gap-2">
          <ShoppingCart size={16} className="text-[#2AABEE]" /> Commandes
        </h3>
        <div className="grid grid-cols-3 gap-2 mb-3">
          <div className="bg-blue-50 rounded-xl p-2.5 text-center">
            <p className="text-[16px] font-bold text-[#2AABEE]">{kpis.ordersToday}</p>
            <p className="text-[10px] text-gray-400">Aujourd'hui</p>
          </div>
          <div className="bg-blue-50 rounded-xl p-2.5 text-center">
            <p className="text-[16px] font-bold text-[#2AABEE]">{kpis.ordersMonth}</p>
            <p className="text-[10px] text-gray-400">Ce mois</p>
          </div>
          <div className="bg-blue-50 rounded-xl p-2.5 text-center">
            <p className="text-[16px] font-bold text-[#2AABEE]">{kpis.ordersTotal}</p>
            <p className="text-[10px] text-gray-400">Total</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(ordersByStatus).map(([status, count]) => (
            <span key={status} className={`text-[10px] px-2.5 py-1 rounded-full font-medium ${
              status === 'delivered' ? 'bg-emerald-50 text-emerald-600' :
              status === 'cancelled' ? 'bg-red-50 text-red-500' :
              'bg-gray-100 text-gray-600'
            }`}>
              {statusLabels[status] || status}: {count}
            </span>
          ))}
        </div>
      </div>

      {/* Stock Block */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <h3 className="font-semibold text-[14px] text-gray-800 mb-3 flex items-center gap-2">
          <Package size={16} className="text-orange-500" /> Stock
        </h3>
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-red-50 rounded-xl p-2.5 text-center">
            <p className="text-[16px] font-bold text-red-500">{kpis.outOfStock}</p>
            <p className="text-[10px] text-gray-400">Rupture</p>
          </div>
          <div className="bg-orange-50 rounded-xl p-2.5 text-center">
            <p className="text-[16px] font-bold text-orange-500">{kpis.lowStock}</p>
            <p className="text-[10px] text-gray-400">Alerte</p>
          </div>
          <div className="bg-blue-50 rounded-xl p-2.5 text-center">
            <p className="text-[11px] font-bold text-[#2AABEE]">{formatFCFA(kpis.stockValue)}</p>
            <p className="text-[10px] text-gray-400">Valeur</p>
          </div>
        </div>
      </div>

      {/* Low stock alerts */}
      {lowStockProducts.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-50">
            <h3 className="font-semibold text-[14px] text-gray-800 flex items-center gap-2">
              <AlertTriangle size={14} className="text-red-500" /> Alertes réassort
            </h3>
            <button onClick={() => navigate('/admin/erp/stock')} className="text-[12px] text-[#2AABEE] font-medium">Voir tout</button>
          </div>
          {lowStockProducts.map((p: any) => (
            <div key={p.id} className="flex items-center gap-3 px-4 py-3 border-b border-gray-50 last:border-0">
              <div className="w-10 h-10 rounded-full bg-gray-100 overflow-hidden flex-shrink-0">
                {p.images?.[0] && <img src={p.images[0]} className="w-full h-full object-cover" alt="" />}
              </div>
              <span className="text-[13px] text-gray-700 flex-1 truncate">{p.name}</span>
              <span className="text-[12px] font-bold text-red-500 bg-red-50 px-2.5 py-1 rounded-full">{p.stock}</span>
            </div>
          ))}
        </div>
      )}

      {/* Recent orders */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-50">
          <h3 className="font-semibold text-[14px] text-gray-800">Dernières commandes</h3>
        </div>
        {recentOrders.length === 0 ? (
          <p className="text-[13px] text-gray-400 text-center py-8">Aucune commande</p>
        ) : recentOrders.map((o: any) => (
          <div key={o.id} className="flex items-center gap-3 px-4 py-3 border-b border-gray-50 last:border-0">
            <div className="w-10 h-10 rounded-full bg-[#2AABEE]/10 flex items-center justify-center flex-shrink-0">
              <ShoppingCart size={16} className="text-[#2AABEE]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-gray-800">{o.order_number}</p>
              <p className="text-[11px] text-gray-400">{o.customer_name}</p>
            </div>
            <span className="text-[13px] font-bold text-[#2AABEE]">{formatFCFA(o.total)}</span>
            <ChevronRight size={14} className="text-gray-300" />
          </div>
        ))}
      </div>

      {/* Activity Log */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-50">
          <h3 className="font-semibold text-[14px] text-gray-800 flex items-center gap-2">
            <Activity size={14} className="text-[#2AABEE]" /> Journal d'activité
          </h3>
        </div>
        {activityLogs.length === 0 ? (
          <p className="text-[13px] text-gray-400 text-center py-8">Aucune activité récente</p>
        ) : activityLogs.map((log: any) => (
          <div key={log.id} className="flex items-start gap-3 px-4 py-3 border-b border-gray-50 last:border-0">
            <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0 text-[14px]">
              {ACTION_TYPE_LABELS[log.action_type]?.charAt(0) || '📋'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-medium text-gray-800">{log.description}</p>
              <p className="text-[10px] text-gray-400">{new Date(log.created_at).toLocaleString('fr-FR')}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ERPDashboard;
