import { useNavigate, useLocation } from "react-router-dom";
import { Home, ShoppingCart, Package, Star, HelpCircle, User, Grid3X3 } from "lucide-react";
import { WhatsAppIcon } from "@/lib/social-icons";
import { useCart } from "@/context/CartContext";
import logo from "@/assets/logo-baby-booom.jpg";

interface DesktopSidebarProps {
  onCartClick?: () => void;
}

const navItems = [
  { icon: Home, label: "Accueil", path: "/" },
  { icon: Grid3X3, label: "Catalogue", path: "/categories" },
  { icon: ShoppingCart, label: "Panier", path: "/panier", isCart: true },
  { icon: Package, label: "Mes commandes", path: "/mes-commandes" },
  { icon: Star, label: "Avis clients", path: "/service-client" },
  { icon: HelpCircle, label: "Aide / FAQ", path: "/aide" },
  { icon: User, label: "Mon compte", path: "/compte" },
];

const WHATSAPP_NUMBER = "2250777645389";

const DesktopSidebar = ({ onCartClick }: DesktopSidebarProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { totalItems } = useCart();

  return (
    <aside className="hidden lg:flex fixed top-0 left-0 bottom-0 w-[260px] bg-[#128C7E] flex-col z-header">
      <button
        onClick={() => navigate("/")}
        className="flex items-center gap-3 px-5 py-5 border-b border-white/10"
      >
        <img src={logo} alt="Baby Booom" className="w-10 h-10 rounded-full object-cover" />
        <span className="text-white font-bold text-sm uppercase tracking-tight leading-tight">
          BABY BOOOM<br />WHOLESALER
        </span>
      </button>

      <nav className="flex-1 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ icon: Icon, label, path, isCart }) => {
          const isActive = path === "/" ? location.pathname === "/" : location.pathname.startsWith(path);
          return (
            <button
              key={path}
              onClick={() => isCart && onCartClick ? onCartClick() : navigate(path)}
              className={`w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors relative ${
                isActive
                  ? "bg-white/15 text-white"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon size={20} />
              <span>{label}</span>
              {isCart && totalItems > 0 && (
                <span className="absolute right-4 bg-wa-green-main text-white text-[10px] font-bold min-w-[20px] h-5 rounded-full flex items-center justify-center px-1">
                  {totalItems}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10">
        <a
          href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Bonjour Baby Booom Wholesaler, j'ai besoin d'aide.")}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 px-4 py-3 bg-white/10 rounded-xl text-white text-sm font-medium hover:bg-white/20 transition-colors"
        >
          <WhatsAppIcon size={20} className="text-[#25D366]" />
          WhatsApp
        </a>
      </div>
    </aside>
  );
};

export default DesktopSidebar;
