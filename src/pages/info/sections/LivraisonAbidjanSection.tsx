import { useMemo, useState } from "react";
import { Clock, Package } from "lucide-react";
import { InfoSection } from "../InfoPageLayout";
import { deliveryFees } from "@/data/deliveryFees";
import BaboomSearchBar from "@/components/BaboomSearchBar";

const formatXof = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;

const LivraisonAbidjanSection = () => {
  const [query, setQuery] = useState("");

  const grouped = useMemo(() => {
    const map = new Map<string, typeof deliveryFees>();
    for (const row of deliveryFees) {
      const arr = map.get(row.commune) ?? [];
      arr.push(row);
      map.set(row.commune, arr);
    }
    return Array.from(map.entries());
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return grouped;
    return grouped
      .map(([commune, rows]) => {
        if (commune.toLowerCase().includes(q)) return [commune, rows] as const;
        const matched = rows.filter((r) => r.quartier.toLowerCase().includes(q));
        return matched.length ? ([commune, matched] as const) : null;
      })
      .filter(Boolean) as Array<readonly [string, typeof deliveryFees]>;
  }, [grouped, query]);

  return (
    <>
      <InfoSection title="Tarifs par commune et quartier">
        <p className="text-xs text-muted-foreground">
          Recherchez votre commune ou votre quartier pour connaître les frais de livraison
          pour un petit colis ou un gros colis.
        </p>
        <div className="mt-2">
          <BaboomSearchBar
            value={query}
            onChange={setQuery}
            placeholder="Rechercher une commune ou un quartier"
          />
        </div>

        <div className="mt-3 max-h-[420px] overflow-y-auto -mx-1 px-1">
          {filtered.length === 0 && (
            <p className="text-xs text-muted-foreground py-4 text-center">
              Aucune zone trouvée. Contactez-nous sur WhatsApp.
            </p>
          )}
          {filtered.map(([commune, rows]) => (
            <div key={commune} className="mb-3">
              <p className="text-xs font-bold text-[#4a7fa5] uppercase tracking-wider mb-1">{commune}</p>
              <div className="rounded-lg border border-border overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-[#FFD700]/30 text-foreground">
                    <tr>
                      <th className="text-left px-2 py-1.5 font-semibold">Quartier</th>
                      <th className="text-right px-2 py-1.5 font-semibold whitespace-nowrap">Petit colis</th>
                      <th className="text-right px-2 py-1.5 font-semibold whitespace-nowrap">Gros colis</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.quartier} className={i % 2 ? "bg-white" : "bg-[#F5F0E8]/40"}>
                        <td className="px-2 py-1.5">{r.quartier}</td>
                        <td className="px-2 py-1.5 text-right font-medium">{formatXof(r.petit)}</td>
                        <td className="px-2 py-1.5 text-right font-medium">{formatXof(r.gros)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </InfoSection>

      <InfoSection title="Délais & passage du livreur">
        <p className="flex items-start gap-2"><Clock size={16} className="text-[#B8860B] mt-0.5 shrink-0" /> Livraison sous <strong>24 heures</strong> à Abidjan après confirmation.</p>
        <p className="flex items-start gap-2"><Package size={16} className="text-[#B8860B] mt-0.5 shrink-0" /> Le livreur vous appelle avant son passage.</p>
      </InfoSection>
    </>
  );
};

export default LivraisonAbidjanSection;