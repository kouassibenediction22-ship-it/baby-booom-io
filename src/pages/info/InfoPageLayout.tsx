import { ReactNode } from "react";
import SEO from "@/components/SEO";
import { ArrowLeft, MessageCircle } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import DesktopLayout from "@/components/DesktopLayout";
import { useGoBack } from "@/hooks/useGoBack";

const WHATSAPP_NUMBER = "2250777645389";

interface InfoPageLayoutProps {
  title: string;
  seoDescription: string;
  path: string;
  icon: ReactNode;
  intro: string;
  children: ReactNode;
  whatsappPrompt?: string;
}

const InfoPageLayout = ({ title, seoDescription, path, icon, intro, children, whatsappPrompt }: InfoPageLayoutProps) => {
  const goBack = useGoBack();

  return (
    <DesktopLayout>
      <SEO title={title} description={seoDescription} path={path} />
      <div className="min-h-screen pb-20 lg:pb-0 bg-[#F5F0E8] lg:bg-background">
        <div className="fixed top-0 left-0 right-0 z-50 bg-[#4a7fa5] px-4 flex items-center gap-3 lg:hidden" style={{ minHeight: 56 }}>
          <button onClick={() => goBack()} className="text-white" aria-label="Retour">
            <ArrowLeft size={22} strokeWidth={2} />
          </button>
          <h1 className="text-white font-bold text-lg flex-1">{title}</h1>
        </div>

        <main className="pt-[68px] lg:pt-8 px-2 lg:px-4 space-y-3 lg:space-y-5 lg:max-w-[900px] lg:mx-auto">
          {/* Hero */}
          <div className="bg-white rounded-xl p-6 text-center space-y-3" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}>
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
              {icon}
            </div>
            <h2 className="text-lg font-bold text-foreground">{title}</h2>
            <p className="text-sm text-muted-foreground">{intro}</p>
          </div>

          {/* Content sections */}
          <div className="space-y-3">{children}</div>

          {/* Contact */}
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Bonjour, j'ai une question concernant : ${title}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full bg-[#25D366] text-white font-semibold py-3 rounded-xl text-sm transition-opacity hover:opacity-90"
          >
            <MessageCircle size={18} />
            {whatsappPrompt || "Une question ? Contactez-nous sur WhatsApp"}
          </a>
        </main>

        <BottomNav />
      </div>
    </DesktopLayout>
  );
};

export const InfoSection = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="bg-white rounded-xl p-5" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}>
    <h3 className="text-base font-bold text-foreground mb-2">{title}</h3>
    <div className="text-sm text-foreground/80 leading-relaxed space-y-2">{children}</div>
  </section>
);

export default InfoPageLayout;