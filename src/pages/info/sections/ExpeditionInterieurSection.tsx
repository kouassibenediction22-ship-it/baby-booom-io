import { Bus, MapPin, Phone, Package, CreditCard, ListChecks } from "lucide-react";
import { InfoSection } from "../InfoPageLayout";

const garePrices: Array<{ gare: string; petit: number; gros: number }> = [
  { gare: "Gare UTB / Adjamé", petit: 1500, gros: 2000 },
  { gare: "Gare de Yopougon", petit: 1500, gros: 2000 },
  { gare: "Gare de Treichville", petit: 1500, gros: 2000 },
  { gare: "Gare STC / Plateau", petit: 1500, gros: 2000 },
];

const formatXof = (n: number) => `${n.toLocaleString("fr-FR")} FCFA`;

const steps = [
  {
    icon: <ListChecks size={18} className="text-[#B8860B]" />,
    title: "1. Validation de votre commande",
    desc: "Confirmez votre commande sur le site et indiquez la ville de destination ainsi que la gare de votre choix.",
  },
  {
    icon: <CreditCard size={18} className="text-[#B8860B]" />,
    title: "2. Paiement avant expédition",
    desc: "Le règlement intégral (produits + frais d'acheminement à la gare) doit être effectué avant l'envoi par Mobile Money (Orange Money, Wave, MTN).",
  },
  {
    icon: <Package size={18} className="text-[#B8860B]" />,
    title: "3. Acheminement à la gare",
    desc: "Notre équipe transporte votre colis vers la gare choisie à Abidjan. Les frais ci-dessous correspondent à cette livraison.",
  },
  {
    icon: <Bus size={18} className="text-[#B8860B]" />,
    title: "4. Expédition par la compagnie",
    desc: "Le colis est remis à la compagnie de transport (UTB, STC, etc.). Les frais d'expédition vers votre ville sont payés directement à la gare de réception.",
  },
  {
    icon: <Phone size={18} className="text-[#B8860B]" />,
    title: "5. Réception",
    desc: "Nous vous communiquons le numéro du bordereau d'expédition. Présentez-vous à la gare d'arrivée avec une pièce d'identité pour récupérer votre colis.",
  },
];

const ExpeditionInterieurSection = () => (
  <>
    <InfoSection title="Frais de dépôt à la gare (Abidjan)">
      <p className="text-xs text-muted-foreground">
        Tarifs pour acheminer votre colis depuis notre dépôt jusqu'à la gare choisie.
        Les frais d'expédition vers votre ville se règlent ensuite directement à la gare.
      </p>
      <div className="rounded-lg border border-border overflow-hidden mt-2">
        <table className="w-full text-xs">
          <thead className="bg-[#FFD700]/30 text-foreground">
            <tr>
              <th className="text-left px-2 py-1.5 font-semibold">Gare</th>
              <th className="text-right px-2 py-1.5 font-semibold whitespace-nowrap">Petit colis</th>
              <th className="text-right px-2 py-1.5 font-semibold whitespace-nowrap">Gros colis</th>
            </tr>
          </thead>
          <tbody>
            {garePrices.map((r, i) => (
              <tr key={r.gare} className={i % 2 ? "bg-white" : "bg-[#F5F0E8]/40"}>
                <td className="px-2 py-1.5 flex items-center gap-1.5"><MapPin size={12} className="text-[#B8860B]" /> {r.gare}</td>
                <td className="px-2 py-1.5 text-right font-medium">{formatXof(r.petit)}</td>
                <td className="px-2 py-1.5 text-right font-medium">{formatXof(r.gros)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </InfoSection>

    <InfoSection title="Étapes pour une expédition">
      <ol className="space-y-3">
        {steps.map((s) => (
          <li key={s.title} className="flex gap-3">
            <div className="w-9 h-9 rounded-full bg-[#FFD700]/20 flex items-center justify-center shrink-0">
              {s.icon}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">{s.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{s.desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </InfoSection>

    <InfoSection title="Bon à savoir">
      <ul className="list-disc list-inside space-y-1 text-xs">
        <li>Les délais varient selon la compagnie de transport (généralement 24 à 48 h).</li>
        <li>Vérifiez les heures de départ de la gare choisie avant validation.</li>
        <li>Pour toute ville non listée, contactez-nous sur WhatsApp pour un devis.</li>
      </ul>
    </InfoSection>
  </>
);

export default ExpeditionInterieurSection;