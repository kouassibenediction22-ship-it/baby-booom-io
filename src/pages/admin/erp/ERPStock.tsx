import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatFCFA } from "@/lib/erp-utils";
import { AlertTriangle, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import BaboomSearchBar from "@/components/BaboomSearchBar";

const ERPStock = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"name" | "stock">("name");

  useEffect(() => {
    supabase.from('products').select('*, categories(name)').eq('is_active', true)
      .then(({ data }) => setProducts(data || []));
    supabase.from('categories').select('*').order('sort_order')
      .then(({ data }) => setCategories(data || []));
  }, []);

  const filtered = products
    .filter(p => p.name.toLowerCase().includes(search.toLowerCase()))
    .filter(p => catFilter === "all" || p.category_id === catFilter)
    .filter(p => {
      if (stockFilter === "low") return p.stock <= (p.stock_alert_threshold || 5);
      if (stockFilter === "normal") return p.stock > (p.stock_alert_threshold || 5) && p.stock <= 50;
      if (stockFilter === "excess") return p.stock > 50;
      return true;
    })
    .sort((a, b) => sortBy === "name" ? a.name.localeCompare(b.name) : a.stock - b.stock);

  return (
    <div className="space-y-3 mt-2">
      {/* Search */}
      <BaboomSearchBar
        value={search}
        onChange={setSearch}
        placeholder="Rechercher un produit..."
      />

      {/* Stock filter chips */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
        {[{ v: "all", l: "Tous" }, { v: "low", l: "Faible" }, { v: "normal", l: "Normal" }, { v: "excess", l: "Excédent" }].map(f => (
          <button key={f.v} onClick={() => setStockFilter(f.v)}
            className={`text-[12px] px-3.5 py-1.5 rounded-full whitespace-nowrap font-medium transition-colors ${stockFilter === f.v ? 'bg-[#2AABEE] text-white shadow-sm' : 'bg-white text-gray-500 border border-gray-200'}`}>
            {f.l}
          </button>
        ))}
      </div>

      {/* Category filter */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
        <button onClick={() => setCatFilter("all")}
          className={`text-[12px] px-3.5 py-1.5 rounded-full whitespace-nowrap font-medium ${catFilter === "all" ? 'bg-[#2AABEE] text-white' : 'bg-white text-gray-500 border border-gray-200'}`}>
          Toutes
        </button>
        {categories.map(c => (
          <button key={c.id} onClick={() => setCatFilter(c.id)}
            className={`text-[12px] px-3.5 py-1.5 rounded-full whitespace-nowrap font-medium ${catFilter === c.id ? 'bg-[#2AABEE] text-white' : 'bg-white text-gray-500 border border-gray-200'}`}>
            {c.name}
          </button>
        ))}
      </div>

      {/* Sort + count */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button onClick={() => setSortBy("name")} className={`text-[11px] px-2.5 py-1 rounded-lg font-medium ${sortBy === "name" ? 'bg-[#2AABEE] text-white' : 'bg-white text-gray-500 border'}`}>A-Z</button>
          <button onClick={() => setSortBy("stock")} className={`text-[11px] px-2.5 py-1 rounded-lg font-medium ${sortBy === "stock" ? 'bg-[#2AABEE] text-white' : 'bg-white text-gray-500 border'}`}>Quantité</button>
        </div>
        <p className="text-[12px] text-gray-400">{filtered.length} produit(s)</p>
      </div>

      {/* Product list - Telegram chat style */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {filtered.map((p, idx) => {
          const isLow = p.stock <= (p.stock_alert_threshold || 5);
          return (
            <button key={p.id} onClick={() => navigate(`/admin/erp/stock/${p.id}`)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-gray-50 ${idx < filtered.length - 1 ? 'border-b border-gray-50' : ''} ${isLow ? 'bg-red-50/30' : ''}`}>
              <div className="w-12 h-12 rounded-full bg-gray-100 overflow-hidden flex-shrink-0 ring-2 ring-gray-100">
                {p.images?.[0] && <img src={p.images[0]} className="w-full h-full object-cover" alt="" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-semibold text-gray-800 truncate">{p.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] text-[#2AABEE]">Vente: {formatFCFA(p.price)}</span>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className={`text-[14px] font-bold ${isLow ? 'text-red-500' : 'text-gray-800'}`}>
                  {isLow && <AlertTriangle size={12} className="inline mr-0.5" />}
                  {p.stock}
                </div>
                <span className="text-[10px] text-gray-400">{p.unit || 'pièce'}</span>
              </div>
              <ChevronRight size={14} className="text-gray-300" />
            </button>
          );
        })}
        {filtered.length === 0 && <p className="text-[13px] text-gray-400 text-center py-8">Aucun produit trouvé</p>}
      </div>
    </div>
  );
};

export default ERPStock;
