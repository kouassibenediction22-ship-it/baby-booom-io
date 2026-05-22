import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/hooks/useProducts";
import { Package } from "lucide-react";

interface TopProduct {
  product_id: string;
  product_name: string;
  product_image: string | null;
  qty: number;
  revenue: number;
}

const TopSellingProducts = () => {
  const [products, setProducts] = useState<TopProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    const { data, error } = await supabase
      .from("order_items")
      .select("product_id, product_name, product_image, quantity, unit_price, orders!inner(status)")
      .eq("orders.status", "delivered");
    if (error) return;

    const map: Record<string, TopProduct> = {};
    for (const item of data || []) {
      const id = item.product_id || item.product_name;
      if (!map[id]) map[id] = { product_id: id, product_name: item.product_name, product_image: item.product_image, qty: 0, revenue: 0 };
      map[id].qty += item.quantity;
      map[id].revenue += item.quantity * item.unit_price;
    }

    setProducts(Object.values(map).sort((a, b) => b.qty - a.qty).slice(0, 10));
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    const channel = supabase
      .channel("top-selling")
      .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, () => fetchData())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return (
    <div className="space-y-3">
      <h2 className="text-[#111B21] font-bold text-base px-1">🏆 Top 10 produits vendus</h2>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-4">Aucune vente enregistrée</p>
      ) : (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-gray-100">
          {products.map((p, i) => (
            <div key={p.product_id} className="flex items-center gap-3 px-3 py-2.5 border-b border-gray-50 last:border-0">
              <span className="text-xs font-bold text-muted-foreground w-5 text-center tabular-nums">{i + 1}</span>
              <div className="w-9 h-9 rounded-lg bg-muted overflow-hidden flex-shrink-0">
                {p.product_image ? (
                  <img src={p.product_image} alt={p.product_name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs"><Package size={14} /></div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-[#111B21] truncate">{p.product_name}</p>
                <p className="text-[10px] text-muted-foreground">{p.qty} vendus</p>
              </div>
              <span className="text-xs font-bold text-[#075E54] tabular-nums">{formatPrice(p.revenue)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TopSellingProducts;
