import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { formatFCFA } from "@/lib/erp-utils";
import { ArrowLeft, Edit2, Save } from "lucide-react";
import { toast } from "sonner";
import { useGoBack } from "@/hooks/useGoBack";

const ERPStockDetail = () => {
  const { id } = useParams();
  const goBack = useGoBack();
  const [product, setProduct] = useState<any>(null);
  const [movements, setMovements] = useState<any[]>([]);
  const [editing, setEditing] = useState(false);
  const [editSale, setEditSale] = useState(0);

  useEffect(() => { if (id) loadData(); }, [id]);

  const loadData = async () => {
    const { data: p } = await supabase.from('products').select('*, categories(name)').eq('id', id!).single();
    if (p) { setProduct(p); setEditSale(p.price); }

    const { data: mv } = await supabase.from('stock_movements').select('*').eq('product_id', id!).order('created_at', { ascending: false }).limit(50);
    setMovements(mv || []);
  };

  const savePrices = async () => {
    await supabase.from('products').update({ price: editSale }).eq('id', id!);
    toast.success("Prix mis à jour");
    setEditing(false);
    loadData();
  };

  if (!product) return <div className="mt-4 text-center text-gray-400">Chargement...</div>;

  return (
    <div className="space-y-3 mt-2">
      <button onClick={() => goBack()} className="flex items-center gap-1 text-[#075E54] text-sm font-medium">
        <ArrowLeft size={16} /> Retour
      </button>

      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-16 h-16 rounded-xl bg-gray-100 overflow-hidden">
            {product.images?.[0] && <img src={product.images[0]} className="w-full h-full object-cover" />}
          </div>
          <div className="flex-1">
            <h2 className="font-bold text-base text-[#111B21]">{product.name}</h2>
            <p className="text-[11px] text-gray-500">{product.categories?.name} • {product.unit || 'pièce'}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <div className="bg-gray-50 rounded-lg p-2 text-center">
            <p className="text-[10px] text-gray-500">Stock</p>
            <p className={`font-bold text-sm ${product.stock <= (product.stock_alert_threshold || 5) ? 'text-red-500' : 'text-[#111B21]'}`}>{product.stock}</p>
          </div>
          <div className="bg-gray-50 rounded-lg p-2 text-center">
            <p className="text-[10px] text-gray-500">Seuil alerte</p>
            <p className="font-bold text-sm text-orange-500">{product.stock_alert_threshold || 5}</p>
          </div>
        </div>
      </div>

      {/* Prix de vente */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-sm text-[#111B21]">Prix de vente</h3>
          {!editing ? (
            <button onClick={() => setEditing(true)} className="text-[#075E54] flex items-center gap-1 text-xs"><Edit2 size={12} /> Modifier</button>
          ) : (
            <button onClick={savePrices} className="bg-[#25D366] text-white px-3 py-1 rounded-lg flex items-center gap-1 text-xs"><Save size={12} /> Enregistrer</button>
          )}
        </div>

        {editing ? (
          <div>
            <label className="text-[11px] text-gray-500">Prix de vente (FCFA)</label>
            <input type="number" value={editSale} onChange={e => setEditSale(Number(e.target.value))}
              className="w-full border rounded-lg px-3 py-2 text-sm mt-1" />
          </div>
        ) : (
          <div className="flex justify-between py-1.5">
            <span className="text-xs text-gray-500">Prix de vente</span>
            <span className="text-xs font-medium text-[#075E54]">{formatFCFA(product.price)}</span>
          </div>
        )}
      </div>

      {/* Mouvements de stock */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <h3 className="font-semibold text-sm text-[#111B21] mb-2">Mouvements de stock</h3>
        {movements.length === 0 ? (
          <p className="text-xs text-gray-400">Aucun mouvement</p>
        ) : movements.map((m: any) => (
          <div key={m.id} className="flex items-center justify-between py-1.5 border-t border-gray-100">
            <div className="flex-1">
              <p className="text-xs text-[#111B21]">{m.reason || 'Mouvement'}</p>
              <p className="text-[10px] text-gray-400">{new Date(m.created_at).toLocaleString('fr-FR')}</p>
            </div>
            <span className={`text-xs font-bold ${m.quantity_change > 0 ? 'text-[#25D366]' : 'text-red-500'}`}>
              {m.quantity_change > 0 ? '+' : ''}{m.quantity_change}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ERPStockDetail;
