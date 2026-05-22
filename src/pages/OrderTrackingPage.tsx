import { useNavigate } from "react-router-dom";
import SEO from "@/components/SEO";
import { ArrowLeft, Search, Package, Truck, CheckCircle2, Clock, XCircle, ChefHat } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import BottomNav from "@/components/BottomNav";
import DesktopLayout from "@/components/DesktopLayout";
import { formatPrice } from "@/hooks/useProducts";
import { useGoBack } from "@/hooks/useGoBack";

type OrderWithItems = {
  id: string;
  order_number: string;
  status: string;
  customer_name: string;
  customer_phone: string;
  customer_city: string;
  customer_commune: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  created_at: string;
  delivery_date: string | null;
  notes: string | null;
  order_items: { product_name: string; quantity: number; unit_price: number; product_image: string | null }[];
};

const STATUS_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string; bgColor: string }> = {
  received: { label: "Reçue", icon: Clock, color: "text-blue-600", bgColor: "bg-blue-100" },
  confirmed: { label: "Confirmée", icon: CheckCircle2, color: "text-emerald-600", bgColor: "bg-emerald-100" },
  preparing: { label: "En préparation", icon: ChefHat, color: "text-orange-600", bgColor: "bg-orange-100" },
  reserved_partial: { label: "Réservée", icon: Clock, color: "text-orange-600", bgColor: "bg-orange-100" },
  reserved_paid: { label: "Payée", icon: CheckCircle2, color: "text-green-700", bgColor: "bg-green-100" },
  delivering: { label: "En livraison", icon: Truck, color: "text-purple-600", bgColor: "bg-purple-100" },
  delivered: { label: "Livrée", icon: CheckCircle2, color: "text-primary", bgColor: "bg-green-100" },
  postponed: { label: "Reportée", icon: Clock, color: "text-slate-600", bgColor: "bg-slate-100" },
  cancelled: { label: "Annulée", icon: XCircle, color: "text-destructive", bgColor: "bg-red-100" },
};

const STEPS = ["received", "preparing", "delivering", "delivered"];

const OrderTrackingPage = () => {
  const navigate = useNavigate();
  const goBack = useGoBack();
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<OrderWithItems | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    setOrder(null);

    const { data, error: err } = await supabase
      .from("orders")
      .select("*, order_items(product_name, quantity, unit_price, product_image)")
      .or(`order_number.eq.${query.trim()},customer_phone.eq.${query.trim()}`)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    setLoading(false);
    if (err || !data) {
      setError("Aucune commande trouvée. Vérifiez le numéro de commande ou le téléphone.");
      return;
    }
    setOrder(data as OrderWithItems);
  };

  const currentStepIndex = order ? STEPS.indexOf(order.status) : -1;
  const statusCfg = order ? STATUS_CONFIG[order.status] || STATUS_CONFIG.received : null;

  return (
    <DesktopLayout>
      <SEO title="Suivi de commande" description="Suivez l'état de votre commande Baby Booom Wholesaler en temps réel." path="/suivi-commande" />
    <div className="min-h-screen pb-20 lg:pb-0 bg-[#F5F0E8] lg:bg-background">
      <div className="fixed top-0 left-0 right-0 z-50 bg-primary-dark px-4 py-3 flex items-center gap-3 lg:hidden">
        <button onClick={() => goBack()} className="text-primary-foreground">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-primary-foreground font-bold text-lg">Suivi de commande</h1>
      </div>

      <main className="pt-[148px] md:pt-16 lg:pt-8 px-2 lg:px-4 space-y-2 lg:space-y-4 lg:max-w-[900px] lg:mx-auto">
        {/* Search */}
        <div className="bg-white rounded-xl p-5 space-y-3" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}>
          <div className="flex items-center gap-2">
            <Package size={20} className="text-primary" />
            <h2 className="font-bold text-foreground">Suivre ma commande</h2>
          </div>
          <p className="text-xs text-muted-foreground">Entrez votre numéro de commande (ex: BB-...) ou votre numéro de téléphone</p>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="N° commande ou téléphone"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="flex-1 px-4 py-3 bg-secondary rounded-xl border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              onClick={handleSearch}
              disabled={loading}
              className="px-4 py-3 bg-primary text-primary-foreground rounded-xl font-bold text-sm transition-all hover:bg-[#FFD700] hover:text-[#333]"
            >
              <Search size={18} />
            </button>
          </div>
          {error && <p className="text-xs text-destructive font-medium">{error}</p>}
        </div>

        {loading && (
          <div className="bg-card rounded-2xl p-6 animate-pulse h-40" />
        )}

        {order && statusCfg && (
          <>
            {/* Status */}
            <div className="bg-card rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Commande</p>
                  <p className="font-bold text-foreground">{order.order_number}</p>
                </div>
                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${statusCfg.color} ${statusCfg.bgColor}`}>
                  <statusCfg.icon size={14} />
                  {statusCfg.label}
                </div>
              </div>

              {/* Progress steps */}
              {order.status !== "cancelled" && (
                <div className="flex items-center gap-1">
                  {STEPS.map((step, i) => (
                    <div key={step} className="flex-1 flex items-center gap-1">
                      <div className={`h-2 flex-1 rounded-full ${i <= currentStepIndex ? "bg-primary" : "bg-border"}`} />
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <p className="text-muted-foreground">Client</p>
                  <p className="font-semibold text-foreground">{order.customer_name}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Téléphone</p>
                  <p className="font-semibold text-foreground">{order.customer_phone}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Ville</p>
                  <p className="font-semibold text-foreground">{order.customer_city}{order.customer_commune ? ` - ${order.customer_commune}` : ""}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Date</p>
                  <p className="font-semibold text-foreground">{new Date(order.created_at).toLocaleDateString("fr-FR")}</p>
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="bg-card rounded-2xl p-5 shadow-sm space-y-3">
              <h3 className="font-bold text-sm text-foreground">Articles commandés</h3>
              {order.order_items.map((item, i) => (
                <div key={i} className="flex items-center gap-3 py-2 border-b border-border last:border-0">
                  {item.product_image ? (
                    <img src={item.product_image} alt="" className="w-10 h-10 rounded-lg object-cover" />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                      <Package size={16} className="text-muted-foreground" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{item.product_name}</p>
                    <p className="text-xs text-muted-foreground">x{item.quantity}</p>
                  </div>
                  <p className="text-sm font-bold text-foreground">{formatPrice(item.unit_price * item.quantity)}</p>
                </div>
              ))}

              <div className="pt-2 space-y-1 text-xs">
                <div className="flex justify-between text-muted-foreground">
                  <span>Sous-total</span>
                  <span>{formatPrice(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Livraison</span>
                  <span>{formatPrice(order.delivery_fee)}</span>
                </div>
                <div className="flex justify-between font-bold text-foreground text-sm pt-1 border-t border-border">
                  <span>Total</span>
                  <span>{formatPrice(order.total)}</span>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      <BottomNav />
    </div>
    </DesktopLayout>
  );
};

export default OrderTrackingPage;
