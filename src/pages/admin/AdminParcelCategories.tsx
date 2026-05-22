import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Package, Truck, Save, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  useLargeParcelCategoryIds,
  saveLargeParcelCategoryIds,
} from "@/hooks/useLargeParcelCategories";
import { Switch } from "@/components/ui/switch";

type Category = { id: string; name: string; icon?: string | null };

const AdminParcelCategories = () => {
  const { data: categories, isLoading: catLoading } = useQuery({
    queryKey: ["admin-categories-light"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("id, name, icon")
        .order("sort_order", { ascending: true })
        .order("name", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Category[];
    },
  });
  const { data: savedIds, isLoading: savedLoading, refetch } =
    useLargeParcelCategoryIds();

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSelected(new Set(savedIds ?? []));
  }, [savedIds]);

  const dirty = useMemo(() => {
    const a = new Set(savedIds ?? []);
    if (a.size !== selected.size) return true;
    for (const id of selected) if (!a.has(id)) return true;
    return false;
  }, [savedIds, selected]);

  const toggle = (id: string) => {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveLargeParcelCategoryIds(Array.from(selected));
      toast.success("Catégories enregistrées");
      refetch();
    } catch (e: any) {
      toast.error(e?.message || "Erreur lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  const loading = catLoading || savedLoading;

  return (
    <div className="max-w-[820px] mx-auto px-4 py-4 pb-24">
      <div className="rounded-2xl bg-white border border-[#e5e7eb] p-4 mb-4">
        <h2 className="text-[17px] font-bold text-[#0F1111] mb-1">
          Catégories considérées comme « Gros colis »
        </h2>
        <p className="text-[13.5px] text-[#6b7280] leading-snug">
          Un trousseau affiche le badge{" "}
          <span className="inline-flex items-center gap-1 bg-[#4a7fa5] text-white text-[11px] font-extrabold rounded-md px-1.5 py-0.5">
            <Package size={10} /> Gros colis
          </span>{" "}
          dès qu'il contient au moins un produit dont la catégorie est cochée
          ci-dessous, ou dont le champ <em>parcel_size</em> du produit vaut{" "}
          <strong>large</strong>. Sinon, c'est un{" "}
          <span className="inline-flex items-center gap-1 bg-[#1a8917] text-white text-[11px] font-extrabold rounded-md px-1.5 py-0.5">
            <Package size={10} /> Petit colis
          </span>
          .
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10 text-[#6b7280]">
          <Loader2 className="animate-spin mr-2" size={18} /> Chargement…
        </div>
      ) : (
        <ul className="rounded-2xl bg-white border border-[#e5e7eb] divide-y divide-[#eef0f2] overflow-hidden">
          {(categories ?? []).map((cat) => {
            const on = selected.has(cat.id);
            return (
              <li
                key={cat.id}
                className="flex items-center gap-3 px-4 py-3"
              >
                <span className="text-[20px] w-7 text-center">
                  {cat.icon || "📦"}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-semibold text-[#0F1111] truncate">
                    {cat.name}
                  </p>
                  <p className="text-[12px] text-[#6b7280]">
                    {on ? "Gros colis" : "Petit colis"}
                  </p>
                </div>
                <Switch checked={on} onCheckedChange={() => toggle(cat.id)} />
              </li>
            );
          })}
          {(categories ?? []).length === 0 && (
            <li className="px-4 py-6 text-center text-[#6b7280] text-sm">
              Aucune catégorie.
            </li>
          )}
        </ul>
      )}

      <div className="fixed left-0 right-0 bottom-0 bg-white border-t border-[#e5e7eb] px-4 py-3 z-40">
        <div className="max-w-[820px] mx-auto flex items-center justify-between gap-3">
          <p className="text-[12.5px] text-[#6b7280]">
            {selected.size} catégorie{selected.size > 1 ? "s" : ""} marquée
            {selected.size > 1 ? "s" : ""} Gros colis
          </p>
          <button
            type="button"
            onClick={handleSave}
            disabled={!dirty || saving}
            className="inline-flex items-center gap-2 rounded-full bg-[#4a7fa5] text-white text-[14px] font-bold px-5 py-2.5 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="animate-spin" size={16} />
            ) : (
              <Save size={16} />
            )}
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminParcelCategories;