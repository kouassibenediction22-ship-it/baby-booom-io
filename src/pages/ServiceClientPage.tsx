import { useNavigate } from "react-router-dom";
import SEO from "@/components/SEO";
import { ArrowLeft, ChevronDown, Heart } from "lucide-react";
import { useState } from "react";
import BottomNav from "@/components/BottomNav";
import DesktopLayout from "@/components/DesktopLayout";
import { useGoBack } from "@/hooks/useGoBack";

const WHATSAPP_NUMBER = "2250777645389";
const PHONE_NUMBER = "+2250777645389";

const faqs = [
  { q: "Comment passer une commande ?", a: "Choisissez vos articles, ajoutez-les au panier, puis validez votre commande. Celle-ci sera envoyée directement via WhatsApp pour confirmation." },
  { q: "Quels sont les frais de livraison ?", a: "Les frais varient selon votre commune (à partir de 1 000 F CFA à Koumassi). Le montant exact est calculé automatiquement lors de la commande." },
  { q: "Quels modes de paiement acceptez-vous ?", a: "Nous acceptons Orange Money, Wave, MTN Money et le paiement en espèces à la livraison (Abidjan uniquement)." },
  { q: "Comment suivre ma commande ?", a: "Vous recevrez des notifications WhatsApp à chaque étape : confirmation, préparation, expédition et livraison." },
  { q: "Puis-je modifier ou annuler ma commande ?", a: "Oui, contactez-nous sur WhatsApp avant l'expédition. Une fois expédiée, la commande ne peut plus être modifiée." },
  { q: "Livrez-vous en dehors d'Abidjan ?", a: "Oui ! Nous livrons dans toute la Côte d'Ivoire via les compagnies de transport. Les frais sont calculés selon la destination." },
  { q: "Comment bénéficier de la réduction de 5% ?", a: "Créez un compte client et connectez-vous. La réduction de 5% est appliquée automatiquement sur tous vos achats." },
  { q: "Comment retourner un article ?", a: "Contactez-nous dans les 24h suivant la réception. L'article doit être intact et dans son emballage d'origine." },
];

const ServiceClientPage = () => {
  const navigate = useNavigate();
  const goBack = useGoBack();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  return (
    <DesktopLayout>
      <SEO title="Service Client" description="Contactez le service client Baby Booom Wholesaler." path="/service-client" />
      <div className="min-h-screen pb-20 lg:pb-0 bg-[#F5F0E8] lg:bg-background">
        <div className="fixed top-0 left-0 right-0 z-50 bg-primary-dark px-4 py-3 flex items-center gap-3 lg:hidden">
          <button onClick={() => goBack()} className="text-primary-foreground">
            <ArrowLeft size={22} />
          </button>
          <h1 className="text-primary-foreground font-bold text-[18px]">Service Client</h1>
        </div>

        <main className="pt-[148px] md:pt-16 lg:pt-8 px-2 lg:px-4 space-y-3 lg:space-y-4 lg:max-w-[900px] lg:mx-auto">
          {/* Contact card */}
          <div className="bg-white rounded-2xl p-6 text-center space-y-4 border border-border shadow-sm">
            <Heart size={32} className="mx-auto text-[#4a7fa5]" />
            <h2 className="text-[18px] font-bold text-foreground">Notre service client est à votre écoute</h2>
            <p className="text-[15px] text-muted-foreground">Lundi – Samedi : 8h00 – 17h00</p>

            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Bonjour Baby Booom Wholesaler, j'ai besoin d'aide.")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full bg-primary text-primary-foreground rounded-xl py-3.5 font-bold text-[16px] text-center transition-all hover:bg-[#FFD700] hover:text-[#333]"
            >
              Nous contacter sur WhatsApp
            </a>
            <a
              href={`tel:${PHONE_NUMBER}`}
              className="block w-full bg-secondary text-foreground rounded-xl py-3.5 font-semibold text-[16px] text-center border border-border"
            >
              Appeler maintenant
            </a>
          </div>

          {/* FAQ */}
          <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-border">
              <h3 className="text-[17px] font-bold text-foreground">Questions fréquentes</h3>
            </div>
            <div className="divide-y divide-border">
              {faqs.map((faq, i) => (
                <div key={i}>
                  <button
                    onClick={() => setOpenIndex(openIndex === i ? null : i)}
                    className="w-full px-5 py-4 flex items-center justify-between text-[15px] font-medium text-foreground text-left"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      size={18}
                      className={`shrink-0 text-muted-foreground transition-transform ${
                        openIndex === i ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openIndex === i && (
                    <div className="px-5 pb-4 text-[15px] text-muted-foreground leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </main>

        <BottomNav />
      </div>
    </DesktopLayout>
  );
};

export default ServiceClientPage;
