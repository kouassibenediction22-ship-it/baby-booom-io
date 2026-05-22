import { useNavigate } from "react-router-dom";
import SEO from "@/components/SEO";
import { ArrowLeft, Truck, Coins, CheckCircle, MessageCircle, Star, MapPin, ShoppingCart } from "lucide-react";
import logo from "@/assets/logo-baby-booom.jpg";
import BottomNav from "@/components/BottomNav";
import DesktopLayout from "@/components/DesktopLayout";
import { useGoBack } from "@/hooks/useGoBack";

const AboutPage = () => {
  const navigate = useNavigate();
  const goBack = useGoBack();

  const features = [
    { icon: Truck, label: "Livraison rapide partout en Côte d'Ivoire" },
    { icon: Coins, label: "Prix grossiste accessibles à tous" },
    { icon: CheckCircle, label: "Produits vérifiés et de qualité" },
    { icon: MessageCircle, label: "Service client disponible 6j/7 sur WhatsApp" },
  ];

  return (
    <DesktopLayout>
      <SEO title="À propos" description="Baby Booom Wholesaler : votre boutique d'articles bébé à Abidjan, Côte d'Ivoire. Prix grossiste, livraison rapide, produits de qualité." path="/a-propos" />
      <div className="min-h-screen pb-20 lg:pb-0 bg-[#F5F0E8] lg:bg-background">
        <div className="fixed top-0 left-0 right-0 z-50 bg-primary-dark px-4 py-3 flex items-center gap-3 lg:hidden">
        <button onClick={() => goBack()} className="text-primary-foreground">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-primary-foreground font-bold text-lg">À propos</h1>
      </div>

      <main className="pt-[148px] md:pt-16 lg:pt-8 px-2 lg:px-4 space-y-2 lg:space-y-4 lg:max-w-[900px] lg:mx-auto">
        {/* Logo & Name */}
        <div className="bg-white rounded-xl p-6 text-center" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}>
          <img src={logo} alt="Baby Booom Wholesaler" className="w-24 h-24 rounded-full mx-auto object-cover mb-3" />
          <h2 className="text-xl font-bold text-foreground">Baby Booom Wholesaler</h2>
          <p className="text-sm text-muted-foreground mt-1">Tout pour un Baby BOOOM parfait !</p>
        </div>

        {/* Notre histoire */}
        <div className="bg-white rounded-xl p-5 space-y-2" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}>
          <h3 className="font-bold text-foreground flex items-center gap-2"><Star size={16} className="text-primary" /> Notre Histoire</h3>
          <p className="text-sm text-muted-foreground leading-relaxed text-pretty">
            Baby Booom Wholesaler, c'est avant tout une belle histoire de famille et de foi. Née d'une révélation divine, cette boutique a été créée par une mère et sa fille qui ont décidé de transformer leur précieuse expérience de la maternité en une mission d'accompagnement. Leur passion ? Guider les futurs et jeunes parents dans leurs choix et offrir des produits de qualité pour accueillir bébé.
          </p>
        </div>

        {/* Mission */}
        <div className="bg-white rounded-xl p-5 space-y-2" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}>
          <h3 className="font-bold text-foreground">Notre Mission</h3>
          <p className="text-sm text-muted-foreground leading-relaxed text-pretty">
            Offrir à chaque famille ivoirienne les meilleurs produits pour bébé et enfant, au meilleur prix, livrés directement chez vous.
          </p>
        </div>

        {/* Pourquoi nous choisir */}
        <div className="bg-white rounded-xl p-5 space-y-3" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}>
          <h3 className="font-bold text-foreground">Pourquoi nous choisir ?</h3>
          <div className="grid grid-cols-2 gap-3">
            {features.map(({ icon: Icon, label }, i) => (
              <div key={i} className="bg-secondary rounded-xl p-3 text-center space-y-2">
                <Icon size={24} className="mx-auto text-primary" />
                <p className="text-xs font-medium text-foreground leading-tight">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Nous trouver */}
        <div className="bg-card rounded-2xl p-5 shadow-card space-y-2">
          <h3 className="font-bold text-foreground">Nous Trouver</h3>
          <p className="text-sm text-muted-foreground">
            Koumassi, Carrefour Marie Dominique, Abidjan
          </p>
          <p className="text-sm text-muted-foreground">
            Lundi – Samedi : 8h – 17h
          </p>
          <a
            href="https://maps.google.com/?q=Koumassi+Carrefour+Marie+Dominique+Abidjan"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block bg-secondary text-foreground rounded-full px-4 py-2 text-xs font-semibold border border-border mt-1"
          >
            <MapPin size={14} className="inline mr-1" /> Voir sur la carte
          </a>
        </div>

        {/* CTA */}
        <button
          onClick={() => navigate("/")}
          className="w-full bg-primary text-primary-foreground rounded-full py-3 font-bold text-sm transition-all hover:bg-[#FFD700] hover:text-[#333]"
        >
          <ShoppingCart size={16} className="inline mr-1" /> Découvrir nos produits
        </button>
      </main>

      <BottomNav />
      </div>
    </DesktopLayout>
  );
};

export default AboutPage;
