import { useNavigate } from "react-router-dom";
import SEO from "@/components/SEO";
import { ArrowLeft, Search, ChevronDown, BookOpen, HelpCircle, MessageCircle, MoreVertical, Info, ChevronRight } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import BottomNav from "@/components/BottomNav";
import DesktopLayout from "@/components/DesktopLayout";
import BaboomSearchBar from "@/components/BaboomSearchBar";
import { useGoBack } from "@/hooks/useGoBack";

const WHATSAPP_NUMBER = "2250777645389";

const HelpCenterPage = () => {
  const navigate = useNavigate();
  const goBack = useGoBack();
  const [search, setSearch] = useState("");
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const { data: faqs, isLoading } = useQuery({
    queryKey: ["public-faq"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("faq")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const filtered = faqs?.filter(
    (f) =>
      f.question.toLowerCase().includes(search.toLowerCase()) ||
      f.answer.toLowerCase().includes(search.toLowerCase())
  ) || [];

  return (
    <DesktopLayout>
      <SEO title="Centre d'aide" description="FAQ et aide pour vos achats sur Baby Booom Wholesaler. Questions fréquentes sur la livraison, les paiements et les retours." path="/aide" />
      <div className="min-h-screen pb-20 lg:pb-0 bg-[#F5F0E8] lg:bg-background">
        <div className="fixed top-0 left-0 right-0 z-50 bg-[#4a7fa5] px-4 flex items-center gap-3 lg:hidden" style={{ minHeight: 56 }}>
          <button onClick={() => goBack()} className="text-white">
            <ArrowLeft size={22} strokeWidth={2} />
          </button>
          <h1 className="text-white font-bold text-lg flex-1">Centre d'aide</h1>
          <button onClick={() => navigate("/rechercher")} className="text-white"><Search size={22} strokeWidth={2} /></button>
          <button className="text-white"><MoreVertical size={22} strokeWidth={2} /></button>
        </div>

      <main className="pt-[148px] md:pt-16 lg:pt-8 px-2 lg:px-4 space-y-2 lg:space-y-4 lg:max-w-[900px] lg:mx-auto">
        {/* Hero */}
        <div className="bg-white rounded-xl p-6 text-center space-y-3" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}>
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
            <HelpCircle size={28} className="text-primary" />
          </div>
          <h2 className="text-lg font-bold text-foreground">Comment pouvons-nous vous aider ?</h2>
          <p className="text-sm text-muted-foreground">Trouvez rapidement des réponses à vos questions</p>
        </div>

        {/* À propos shortcut */}
        <button
          onClick={() => navigate("/a-propos")}
          className="w-full bg-card rounded-2xl p-4 shadow-sm flex items-center gap-3 text-left hover:bg-muted/40 transition-colors"
        >
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <Info size={20} className="text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-foreground">À propos de Baby Booom</p>
            <p className="text-xs text-muted-foreground">Notre histoire, mission et adresse</p>
          </div>
          <ChevronRight size={18} className="text-muted-foreground shrink-0" />
        </button>

        {/* Search */}
        <BaboomSearchBar
          value={search}
          onChange={setSearch}
          placeholder="Rechercher une question..."
        />

        {/* FAQ List */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <BookOpen size={18} className="text-primary" />
            <h3 className="text-base font-bold text-foreground">Questions fréquentes</h3>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-card rounded-2xl p-4 animate-pulse h-14" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="bg-card rounded-2xl p-6 text-center">
              <p className="text-sm text-muted-foreground">
                {search ? "Aucun résultat trouvé" : "Aucune question disponible"}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map((faq, i) => (
                <div key={faq.id} className="bg-card rounded-2xl shadow-sm overflow-hidden">
                  <button
                    onClick={() => setOpenIndex(openIndex === i ? null : i)}
                    className="w-full px-4 py-3 flex items-center justify-between text-sm font-semibold text-foreground text-left"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      size={16}
                      className={`shrink-0 text-muted-foreground transition-transform ${
                        openIndex === i ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openIndex === i && (
                    <div className="px-4 pb-3 text-sm text-muted-foreground leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Contact CTA */}
        <div className="bg-card rounded-2xl p-5 shadow-sm text-center space-y-3">
          <p className="text-sm font-semibold text-foreground">Vous ne trouvez pas de réponse ?</p>
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Bonjour, j'ai besoin d'aide.")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full bg-primary text-primary-foreground rounded-full py-3 font-bold text-sm transition-all hover:bg-[#FFD700] hover:text-[#333]"
          >
            <MessageCircle size={18} />
            Contacter le support
          </a>
        </div>
      </main>

      <BottomNav />
      </div>
    </DesktopLayout>
  );
};

export default HelpCenterPage;
