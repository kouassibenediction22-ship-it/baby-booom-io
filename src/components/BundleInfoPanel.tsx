import { useState } from "react";
import {
  X,
  RotateCcw,
  Star,
  Send,
  CreditCard,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import BottomInfoPanel from "@/components/BottomInfoPanel";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import logoOrangeMoney from "@/assets/logo-orange-money.png";
import logoMtnMomo from "@/assets/logo-mtn-momo.png";
import logoMoovMoney from "@/assets/logo-moov-money.png";
import logoWave from "@/assets/logo-wave.png";
import {
  useBundleReviews,
  useSubmitBundleReview,
} from "@/hooks/useBundleReviews";

export type BundlePanelKey =
  | "description"
  | "retours"
  | "commentaires"
  | "securite";

const TITLES: Record<BundlePanelKey, string> = {
  description: "Description du trousseau",
  retours: "Politique de retour et de remboursement",
  commentaires: "Avis et commentaires",
  securite: "Mode de paiement",
};

interface Props {
  openPanel: BundlePanelKey | null;
  onClose: () => void;
  bundleId: string;
  bundleName: string;
  bundleDescription?: string | null;
}

const BundleInfoPanel = ({
  openPanel,
  onClose,
  bundleId,
  bundleName,
  bundleDescription,
}: Props) => {
  const { data: bundleReviews } = useBundleReviews(bundleId);
  const submitReview = useSubmitBundleReview(bundleId);
  const [reviewName, setReviewName] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");

  if (!openPanel) return null;

  return (
    <BottomInfoPanel openPanel={openPanel} onClose={onClose}>
      <div className="px-4 pt-2 pb-3 border-b border-border bg-[#E6F2FB] rounded-t-2xl select-none">
        <div className="flex justify-center pb-2 cursor-grab active:cursor-grabbing">
          <div className="w-10 h-1.5 rounded-full bg-gray-300" aria-hidden="true" />
        </div>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-foreground text-[17px] font-bold text-left">
            {TITLES[openPanel]}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="shrink-0 flex items-center justify-center rounded-full w-8 h-8 hover:bg-gray-100 active:scale-95 transition-all"
          >
            <X size={20} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-4" data-scrollable="true">
        {openPanel === "description" && (
          <div className="px-4 space-y-3">
            <h2 className="text-[16px] font-bold text-foreground">{bundleName}</h2>
            {bundleDescription && bundleDescription.trim().length > 0 ? (
              <p className="text-[15px] leading-relaxed text-foreground whitespace-pre-wrap break-words">
                {bundleDescription}
              </p>
            ) : (
              <p className="text-[14px] text-muted-foreground italic">
                Aucune description disponible pour ce trousseau.
              </p>
            )}
          </div>
        )}

        {openPanel === "retours" && (
          <div className="px-4 space-y-4">
            <div className="flex items-start gap-3">
              <RotateCcw size={26} className="text-[#16a34a] flex-shrink-0 mt-0.5" strokeWidth={2} />
              <div>
                <p className="text-[16px] font-bold text-foreground">Politique de retour et de remboursement</p>
                <p className="text-[14px] text-muted-foreground mt-1">
                  Éligible aux retours et remboursements dans le délai de protection de commande spécifié.
                </p>
              </div>
            </div>
            <div className="space-y-2 text-[14px] text-foreground/80 leading-relaxed">
              <p>• Vous disposez de 7 jours après réception pour signaler un problème.</p>
              <p>• Les articles doivent être retournés neufs, non utilisés et dans leur emballage d'origine.</p>
              <p>• Remboursement intégral en cas d'erreur, défaut ou produit non conforme.</p>
              <p>• Échange gratuit pour les articles défectueux à la livraison.</p>
              <p>• Pour toute demande, contactez-nous via WhatsApp ou la page Aide.</p>
            </div>
          </div>
        )}

        {openPanel === "commentaires" && (
          <div className="px-4 space-y-4">
            {(bundleReviews ?? []).length === 0 ? (
              <p className="text-[14px] text-muted-foreground">
                Aucun avis pour le moment. Soyez le premier à donner votre avis sur ce trousseau.
              </p>
            ) : (
              <ul className="space-y-2">
                {(bundleReviews ?? []).map((r) => (
                  <li
                    key={r.id}
                    className="rounded-xl bg-[#f9fafb] border border-[#eef0f2] p-3"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[14px] text-[#0F1111]">
                        {r.reviewer_name}
                      </span>
                      <span className="flex items-center text-[#FFD700]">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            size={13}
                            fill={i < r.rating ? "#FFD700" : "transparent"}
                            strokeWidth={2}
                            className={i < r.rating ? "" : "text-[#d1d5db]"}
                          />
                        ))}
                      </span>
                      <span className="text-[11.5px] text-[#9ca3af] ml-auto">
                        {new Date(r.created_at).toLocaleDateString("fr-FR")}
                      </span>
                    </div>
                    {r.comment && (
                      <p className="text-[13.5px] text-[#374151] mt-1 leading-snug whitespace-pre-line">
                        {r.comment}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (submitReview.isPending) return;
                submitReview.mutate(
                  {
                    reviewer_name: reviewName || "Client",
                    rating: reviewRating,
                    comment: reviewComment,
                  },
                  {
                    onSuccess: () => {
                      toast.success("Merci ! Votre avis sera publié après validation.");
                      setReviewName("");
                      setReviewRating(5);
                      setReviewComment("");
                    },
                    onError: (err: any) => {
                      toast.error(err?.message || "Échec de l'envoi de l'avis");
                    },
                  },
                );
              }}
              className="rounded-xl border border-[#e5e7eb] p-3 space-y-2 bg-white"
            >
              <p className="text-[14px] font-bold text-[#0F1111]">Donnez votre avis</p>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setReviewRating(n)}
                    aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
                    className="p-0.5"
                  >
                    <Star
                      size={24}
                      fill={n <= reviewRating ? "#FFD700" : "transparent"}
                      className={n <= reviewRating ? "text-[#FFD700]" : "text-[#d1d5db]"}
                      strokeWidth={2}
                    />
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                placeholder="Votre prénom"
                maxLength={40}
                className="w-full text-[14px] rounded-lg border border-[#e5e7eb] px-3 py-2 focus:outline-none focus:border-[#4a7fa5]"
              />
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Votre commentaire (optionnel)"
                maxLength={500}
                rows={3}
                className="w-full text-[14px] rounded-lg border border-[#e5e7eb] px-3 py-2 focus:outline-none focus:border-[#4a7fa5] resize-none"
              />
              <button
                type="submit"
                disabled={submitReview.isPending}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#4a7fa5] text-white text-[14px] font-bold py-2 disabled:opacity-60"
              >
                <Send size={14} strokeWidth={2.5} />
                {submitReview.isPending ? "Envoi…" : "Envoyer mon avis"}
              </button>
            </form>
          </div>
        )}

        {openPanel === "securite" && (
          <section className="bg-white pt-1 pb-5">
            <section aria-label="Conditions et sécurité">
              <header className="px-4 pt-1 pb-2 flex items-center gap-2">
                <span aria-hidden="true" className="w-1 h-4 rounded-full bg-[#2C5470]" />
                <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#574330]">
                  Conditions & sécurité
                </h3>
              </header>
              <ul role="list" className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 px-2 divide-y divide-[#E4DAC4] sm:divide-y-0">
                {[
                  { title: "Paiement à la livraison", color: "#1F7A3A", icon: "card", text: "Vous payez uniquement lorsque vous recevez votre colis par mobile money. Disponible à Abidjan, Bingerville, Bassam, Songon." },
                  { title: "Preuve de paiement", color: "#A0794D", icon: "shield", text: "Envoie la capture d'écran sur WhatsApp. Sans preuve, la commande n'est pas traitée." },
                  { title: "Réserver votre commande", color: "#2F7A55", icon: "card", text: "Pour réserver un trousseau, un acompte de 25 % de la facture totale est requis pour garder la commande en magasin jusqu'à ce que vous soyez prêt(e) à la récupérer." },
                  { title: "Expédition à l'intérieur du pays", color: "#7E3F94", icon: "card", text: "Paiement obligatoire avant toute expédition à l'intérieur du pays (articles + frais de livraison jusqu'à la gare sur Abidjan). Les frais de la compagnie de transport se règlent au livreur sur place." },
                  { title: "Sécurité & vie privée", color: "#2C5470", icon: "shield", text: "Aucune donnée bancaire stockée. Données chiffrées, jamais revendues. Suppression possible à tout moment." },
                ].map((it) => (
                  <li
                    key={it.title}
                    className="px-2 py-3 sm:py-4 flex items-start gap-3 sm:border-b sm:border-[#E4DAC4]"
                  >
                    <div
                      aria-hidden="true"
                      className="w-12 h-12 rounded-full flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: it.color }}
                    >
                      {it.icon === "shield" ? (
                        <ShieldCheck size={22} strokeWidth={2.2} />
                      ) : (
                        <CreditCard size={22} strokeWidth={2.2} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[15px] font-semibold text-[#1F1810] leading-snug">{it.title}</p>
                      <p className="text-[13.5px] text-[#2D2419] leading-snug break-words mt-0.5">{it.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <div aria-hidden="true" className="mt-4 sm:mt-6 h-2 bg-[#F5EFE3] sm:h-px sm:bg-transparent sm:mx-4 sm:border-t sm:border-[#E4DAC4]" />

            <section aria-label="Moyens de paiement acceptés" className="mt-3">
              <header className="px-4 pt-1 pb-2 flex items-center gap-2">
                <span aria-hidden="true" className="w-1 h-4 rounded-full bg-[#2F7A55]" />
                <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#574330]">
                  Moyens de paiement
                </h3>
              </header>
              <ul role="list" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 px-2 divide-y divide-[#E4DAC4] sm:divide-y-0">
                {[
                  { name: "Orange Money", logo: logoOrangeMoney, preview: "Compose #144*82*N°*Montant#", number: "+225 07 87 49 68 28", ussd: "#144*82*N°*Montant#", tip: "Tape le code USSD, saisis ton code secret puis valide. Envoie la capture sur WhatsApp." },
                  { name: "MTN MoMo", logo: logoMtnMomo, preview: "Compose *133# pour valider", number: "+225 05 86 12 16 82", ussd: "*133#", tip: "Menu MoMo → Transfert d'argent → saisis le numéro et le montant, puis valide." },
                  { name: "Moov Money", logo: logoMoovMoney, preview: "Compose *155# pour payer", number: "+225 01 02 62 74 07", ussd: "*155#", tip: "Menu Moov Money → Paiement marchand → numéro et montant, puis valide." },
                  { name: "Wave", logo: logoWave, preview: "Lien Wave envoyé après commande", number: "+225 01 52 08 08 87", ussd: null as string | null, tip: "Clique sur le lien Wave reçu, valide le montant dans l'app Wave. 0 % de frais." },
                ].map((op) => (
                  <li
                    key={op.name}
                    className="px-2 py-3 sm:py-4 flex items-center gap-3 rounded-lg sm:border-b sm:border-[#E4DAC4]"
                  >
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          aria-label={`Détails ${op.name}`}
                          className="shrink-0 rounded-full focus:outline-none focus-visible:ring-2"
                        >
                          <div className="w-12 h-12 rounded-full bg-white flex items-center justify-center overflow-hidden border border-[#C9BBA3]">
                            <img src={op.logo} alt="" loading="lazy" width={48} height={48} className="w-10 h-10 object-contain" />
                          </div>
                        </button>
                      </PopoverTrigger>
                      <PopoverContent side="right" align="start" collisionPadding={12} className="w-64 max-w-[calc(100vw-2rem)] p-3 rounded-xl border-[#C9BBA3] bg-white shadow-lg">
                        <p className="text-[14px] font-bold text-[#1F1810]">{op.name}</p>
                        <p className="text-[12.5px] font-semibold text-[#574330] mt-0.5 break-all">{op.number}</p>
                        {op.ussd && (
                          <p className="text-[12.5px] font-mono text-[#2C5470] mt-1 break-all">{op.ussd}</p>
                        )}
                        <p className="text-[12.5px] text-[#2D2419] mt-2 leading-snug">{op.tip}</p>
                      </PopoverContent>
                    </Popover>
                    <div className="flex-1 min-w-0">
                      <p className="text-[15px] font-semibold text-[#1F1810] truncate">{op.name}</p>
                      <p className="text-[13.5px] text-[#2D2419] leading-snug truncate">{op.preview}</p>
                      <p className="text-[13px] font-semibold text-[#574330] mt-0.5 truncate">{op.number}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </section>
        )}
      </div>
    </BottomInfoPanel>
  );
};

export default BundleInfoPanel;