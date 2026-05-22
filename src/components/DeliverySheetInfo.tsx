import { useEffect, useMemo, useState } from "react";
import {
  Bus,
  CreditCard,
  Clock,
  Gift,
  ListChecks,
  Loader2,
  MapPin,
  Package,
  Phone,
  ChevronDown,
  Store,
} from "lucide-react";
import { deliveryFees } from "@/data/deliveryFees";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

/**
 * Bloc d'informations affiché dans chaque onglet de la bande
 * « Options de livraison ». Reprend le contenu des sections
 * de la page /livraison (Livraison Abidjan, Expédition intérieur,
 * Livraison gratuite) afin que les clients aient toutes les
 * informations nécessaires sans quitter la bande.
 */

type Kind = "recuperation" | "livraison" | "expedition" | "reservation";

const formatXof = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;

const SectionCard = ({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-left"
        aria-expanded={open}
      >
        <span className="text-[14px] font-semibold text-foreground">{title}</span>
        <ChevronDown
          size={18}
          className={cn("text-gray-500 transition-transform", open && "rotate-180")}
        />
      </button>
      {open && (
        <div className="px-4 pb-4 pt-0 text-[13px] text-foreground/80 leading-relaxed space-y-2">
          {children}
        </div>
      )}
    </div>
  );
};

const TarifsAbidjanBlock = () => {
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
      <p className="text-[12px] text-muted-foreground">
        Recherchez votre commune ou votre quartier pour connaître les frais.
      </p>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Rechercher une commune ou un quartier"
        className="w-full h-9 px-3 rounded-lg border border-gray-200 text-[13px] focus:outline-none focus:border-black"
      />
      <div className="max-h-[260px] overflow-y-auto -mx-1 px-1">
        {filtered.length === 0 && (
          <p className="text-xs text-muted-foreground py-4 text-center">
            Aucune zone trouvée. Contactez-nous sur WhatsApp.
          </p>
        )}
        {filtered.map(([commune, rows]) => (
          <div key={commune} className="mb-3">
            <p className="text-[11px] font-bold text-[#4a7fa5] uppercase tracking-wider mb-1">
              {commune}
            </p>
            <div className="rounded-lg border border-border overflow-hidden">
              <table className="w-full text-[11.5px]">
                <thead className="bg-[#FFD700]/30 text-foreground">
                  <tr>
                    <th className="text-left px-2 py-1 font-semibold">Quartier</th>
                    <th className="text-right px-2 py-1 font-semibold whitespace-nowrap">
                      Petit
                    </th>
                    <th className="text-right px-2 py-1 font-semibold whitespace-nowrap">
                      Gros
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.quartier} className={i % 2 ? "bg-white" : "bg-[#F5F0E8]/40"}>
                      <td className="px-2 py-1">{r.quartier}</td>
                      <td className="px-2 py-1 text-right font-medium">{formatXof(r.petit)}</td>
                      <td className="px-2 py-1 text-right font-medium">{formatXof(r.gros)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

const garePrices = [
  { gare: "Gare UTB / Adjamé", petit: 1500, gros: 2000 },
  { gare: "Gare de Yopougon", petit: 1500, gros: 2000 },
  { gare: "Gare de Treichville", petit: 1500, gros: 2000 },
  { gare: "Gare STC / Plateau", petit: 1500, gros: 2000 },
];

const expeditionSteps = [
  {
    icon: <ListChecks size={16} className="text-[#B8860B]" />,
    title: "1. Validation de la commande",
    desc: "Confirmez votre commande, indiquez la ville de destination et la gare choisie.",
  },
  {
    icon: <CreditCard size={16} className="text-[#B8860B]" />,
    title: "2. Paiement avant expédition",
    desc: "Règlement intégral (produits + frais de dépôt à la gare) par Mobile Money avant l'envoi.",
  },
  {
    icon: <Package size={16} className="text-[#B8860B]" />,
    title: "3. Acheminement à la gare",
    desc: "Notre équipe transporte votre colis vers la gare choisie à Abidjan.",
  },
  {
    icon: <Bus size={16} className="text-[#B8860B]" />,
    title: "4. Expédition par la compagnie",
    desc: "Frais d'expédition vers votre ville réglés directement à la gare de réception.",
  },
  {
    icon: <Phone size={16} className="text-[#B8860B]" />,
    title: "5. Réception",
    desc: "Présentez le bordereau et une pièce d'identité à la gare d'arrivée.",
  },
];

type FreeProduct = {
  id: string;
  name: string;
  price: number;
  sale_price: number | null;
  images: string[] | null;
};

const FreeDeliveryBlock = () => {
  const [products, setProducts] = useState<FreeProduct[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("products")
        .select("id,name,price,sale_price,images")
        .contains("tags", ["livraison-gratuite"])
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .limit(20);
      if (cancelled) return;
      setProducts((data as FreeProduct[]) ?? []);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return (
    <>
      <p className="flex items-start gap-2 text-[12.5px]">
        <Gift size={14} className="text-[#B8860B] mt-0.5 shrink-0" />
        Certains produits sont éligibles à la <strong>livraison gratuite</strong> sur Abidjan.
        La remise s'applique automatiquement au panier.
      </p>
      {loading && (
        <div className="flex items-center justify-center py-4 text-muted-foreground">
          <Loader2 size={16} className="animate-spin" />
        </div>
      )}
      {!loading && products.length === 0 && (
        <p className="text-xs text-muted-foreground py-2 text-center">
          Aucun produit en livraison gratuite pour le moment.
        </p>
      )}
      {!loading && products.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {products.slice(0, 6).map((p) => {
            const img = p.images?.[0];
            const finalPrice = p.sale_price ?? p.price;
            return (
              <a
                key={p.id}
                href={`/produit/${p.id}`}
                className="bg-white rounded-lg overflow-hidden text-left border border-gray-100"
              >
                <div className="aspect-square bg-[#F5F0E8] relative">
                  {img ? (
                    <img
                      src={img}
                      alt={p.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : null}
                  <span className="absolute top-1 left-1 bg-[#FFD700] text-[9px] font-bold px-1 py-0.5 rounded">
                    Offerte
                  </span>
                </div>
                <div className="p-1.5">
                  <p className="text-[10.5px] text-foreground line-clamp-2 leading-tight min-h-[26px]">
                    {p.name}
                  </p>
                  <p className="text-[12px] font-bold text-destructive mt-0.5">
                    {formatXof(finalPrice)}
                  </p>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </>
  );
};

const DeliverySheetInfo = ({ kind }: { kind: Kind }) => {
  if (kind === "recuperation") {
    return (
      <div className="space-y-2">
        <SectionCard title="Récupération en magasin">
          <p className="flex items-start gap-2">
            <Store size={14} className="text-[#B8860B] mt-0.5 shrink-0" />
            Passez en magasin aux heures d'ouverture, présentez votre numéro de commande,
            vérifiez votre colis sur place puis repartez avec.
          </p>
          <p className="flex items-start gap-2">
            <Clock size={14} className="text-[#B8860B] mt-0.5 shrink-0" />
            Aucun frais de livraison.
          </p>
        </SectionCard>
      </div>
    );
  }

  if (kind === "livraison") {
    return (
      <div className="space-y-2">
        <SectionCard title="Tarifs par commune et quartier" defaultOpen>
          <TarifsAbidjanBlock />
        </SectionCard>
        <SectionCard title="Délais & passage du livreur">
          <p className="flex items-start gap-2">
            <Clock size={14} className="text-[#B8860B] mt-0.5 shrink-0" />
            Livraison sous <strong>24 heures</strong> à Abidjan après confirmation.
          </p>
          <p className="flex items-start gap-2">
            <Package size={14} className="text-[#B8860B] mt-0.5 shrink-0" />
            Le livreur vous appelle avant son passage.
          </p>
        </SectionCard>
        <SectionCard title="Produits en livraison gratuite">
          <FreeDeliveryBlock />
        </SectionCard>
      </div>
    );
  }

  if (kind === "expedition") {
    return (
      <div className="space-y-2">
        <SectionCard title="Frais de dépôt à la gare (Abidjan)" defaultOpen>
          <p className="text-[12px] text-muted-foreground">
            Tarifs pour acheminer votre colis depuis notre dépôt jusqu'à la gare choisie.
            Les frais d'expédition vers votre ville se règlent ensuite à la gare.
          </p>
          <div className="rounded-lg border border-border overflow-hidden mt-1">
            <table className="w-full text-[11.5px]">
              <thead className="bg-[#FFD700]/30 text-foreground">
                <tr>
                  <th className="text-left px-2 py-1 font-semibold">Gare</th>
                  <th className="text-right px-2 py-1 font-semibold whitespace-nowrap">
                    Petit
                  </th>
                  <th className="text-right px-2 py-1 font-semibold whitespace-nowrap">Gros</th>
                </tr>
              </thead>
              <tbody>
                {garePrices.map((r, i) => (
                  <tr key={r.gare} className={i % 2 ? "bg-white" : "bg-[#F5F0E8]/40"}>
                    <td className="px-2 py-1 flex items-center gap-1.5">
                      <MapPin size={11} className="text-[#B8860B]" /> {r.gare}
                    </td>
                    <td className="px-2 py-1 text-right font-medium">{formatXof(r.petit)}</td>
                    <td className="px-2 py-1 text-right font-medium">{formatXof(r.gros)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
        <SectionCard title="Étapes pour une expédition">
          <ol className="space-y-2.5">
            {expeditionSteps.map((s) => (
              <li key={s.title} className="flex gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[#FFD700]/20 flex items-center justify-center shrink-0">
                  {s.icon}
                </div>
                <div className="flex-1">
                  <p className="text-[12.5px] font-semibold text-foreground">{s.title}</p>
                  <p className="text-[11.5px] text-muted-foreground mt-0.5 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </SectionCard>
        <SectionCard title="Bon à savoir">
          <ul className="list-disc list-inside space-y-1 text-[12px]">
            <li>Délais selon la compagnie (généralement 24 à 48 h).</li>
            <li>Vérifiez les heures de départ de la gare avant validation.</li>
            <li>Pour une ville non listée, contactez-nous sur WhatsApp.</li>
          </ul>
        </SectionCard>
      </div>
    );
  }

  // reservation
  return (
    <div className="space-y-2">
      <SectionCard title="Comment fonctionne la réservation ?">
        <p>
          Versez un acompte pour bloquer le produit. Vous le récupérez en magasin
          ou vous vous faites livrer le jour choisi en réglant le solde.
        </p>
        <p className="text-[12px] text-muted-foreground">
          L'acompte suggéré est de 30 % du total. Toute réservation est conservée
          jusqu'à la date choisie.
        </p>
      </SectionCard>
      <SectionCard title="Tarifs de livraison (si livraison choisie)">
        <TarifsAbidjanBlock />
      </SectionCard>
    </div>
  );
};

export default DeliverySheetInfo;