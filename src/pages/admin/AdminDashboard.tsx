import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardList,
  Grid3X3,
  Headphones,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  MoreVertical,
  Package,
  Settings,
  ShieldAlert,
  Star,
  Tag,
  Layers,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import AdminOrdersByStatus from "@/pages/admin/AdminOrdersByStatus";
import AdminDeliveryFees from "@/pages/admin/AdminDeliveryFees";
import AdminProducts from "@/pages/admin/AdminProducts";
import AdminFAQ from "@/pages/admin/AdminFAQ";
import AdminProductTags from "@/pages/admin/AdminProductTags";
import AdminReviews from "@/pages/admin/AdminReviews";
import AdminSettings from "@/pages/admin/AdminSettings";

const tabs = [
  { id: "outils", label: "Outils" },
  { id: "commandes", label: "Commandes" },
  { id: "produits", label: "Produits" },
  { id: "livraison", label: "Livraison" },
  { id: "avis", label: "Avis" },
];

type ToolItem = {
  label: string;
  description: string;
  icon: LucideIcon;
  path?: string;
  tab?: string;
  badge?: boolean;
};

const toolSections: { title: string | null; items: ToolItem[] }[] = [
  {
    title: null,
    items: [
      { label: "Catalogue", description: "Présentez vos produits et services", icon: Grid3X3, tab: "produits" },
      { label: "Trousseaux", description: "Catégories et offres groupées de la page Trousseaux", icon: Layers, path: "/admin/trousseaux" },
      { label: "Promouvoir", description: "Gérez les bannières et les pop-ups", icon: Megaphone, path: "/admin/banners" },
      { label: "Commandes", description: "Gérez les commandes et les paiements", icon: ClipboardList, tab: "commandes", badge: true },
    ],
  },
  {
    title: "Organisez vos opérations",
    items: [
      { label: "Livraison", description: "Configurez les frais et les zones", icon: Package, tab: "livraison" },
      { label: "Taille des colis", description: "Catégories considérées Gros colis", icon: Package, path: "/admin/colis" },
      { label: "Étiquetage", description: "Planifiez les tags et ventes flash", icon: Tag, tab: "etiquetage" },
      { label: "Avis clients", description: "Modérez les évaluations de la boutique", icon: Star, tab: "avis" },
      { label: "Support", description: "Mettez à jour l'aide et la FAQ", icon: Headphones, tab: "support" },
    ],
  },
  {
    title: "Suivi et sécurité",
    items: [
      { label: "Tableau de bord ERP", description: "Stock, finances et rapports", icon: LayoutDashboard, path: "/admin/erp" },
      { label: "Journal admin", description: "Historique des récupérations administrateur", icon: ShieldAlert, path: "/admin/recovery-logs" },
      { label: "Test WhatsApp", description: "Vérifiez les messages et notifications", icon: MessageCircle, path: "/admin/whatsapp-test" },
      { label: "Conversations WhatsApp", description: "Voir les messages reçus et les réponses IA", icon: MessageCircle, path: "/admin/whatsapp-logs" },
      { label: "Paramètres", description: "Réglages principaux du site", icon: Settings, tab: "parametres" },
    ],
  },
];

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "outils");
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const [newOrdersCount, setNewOrdersCount] = useState(0);
  const prevCountRef = useRef<number | null>(null);

  const playNotificationSound = useCallback(() => {
    if (localStorage.getItem("admin_notification_sound") === "off") return;
    try {
      const ctx = new AudioContext();
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = freq;
        osc.type = "sine";
        gain.gain.setValueAtTime(0.3, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + start + duration);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + duration);
      };
      playTone(880, 0, 0.15);
      playTone(1174, 0.15, 0.2);
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    const fetchCount = async () => {
      const { count } = await supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("status", "received");
      const newCount = count ?? 0;
      if (prevCountRef.current !== null && newCount > prevCountRef.current) playNotificationSound();
      prevCountRef.current = newCount;
      setNewOrdersCount(newCount);
    };
    fetchCount();
    const channel = supabase
      .channel("admin-orders-badge")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, () => fetchCount())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders" }, () => fetchCount())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [playNotificationSound]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    if (menuOpen) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId);
    setSearchParams(tabId === "outils" ? {} : { tab: tabId });
  };

  const openTool = (item: Pick<ToolItem, "path" | "tab">) => {
    if (item.path) navigate(item.path);
    if (item.tab) handleTabChange(item.tab);
  };

  const visibleTitle = tabs.find((tab) => tab.id === activeTab)?.label || "Outils";

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="bg-[#4a7fa5] text-white px-5 pt-7 pb-4 sticky top-0 z-header">
        <div className="flex items-center gap-3">
          {activeTab === "outils" ? (
            <>
              <button
                onClick={() => {
                  navigate("/");
                  setTimeout(() => {
                    window.dispatchEvent(new CustomEvent("open-account-sheet"));
                  }, 50);
                }}
                className="p-1 text-white"
                aria-label="Retour à mon compte"
              >
                <ArrowLeft size={26} />
              </button>
              <h1 className="text-[24px] leading-tight font-semibold flex-1 text-white">Outils</h1>
            </>
          ) : (
            <>
              <button onClick={() => handleTabChange("outils")} className="p-1 text-white" aria-label="Retour aux outils">
                <ArrowLeft size={26} />
              </button>
              <h1 className="text-[20px] leading-tight font-semibold flex-1 text-white">{visibleTitle}</h1>
            </>
          )}
          <div className="relative" ref={menuRef}>
            <button onClick={() => setMenuOpen((current) => !current)} className="p-2 text-white" aria-label="Menu">
              <MoreVertical size={24} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-full mt-1 bg-popover text-popover-foreground rounded-lg shadow-elevated min-w-[230px] py-1 z-popover border border-border">
                <button onClick={() => { setMenuOpen(false); handleTabChange("outils"); }} className="w-full flex items-center gap-3 px-4 py-3.5 text-[15px] hover:bg-muted transition-colors">
                  <Grid3X3 size={19} className="text-muted-foreground" />
                  Outils admin
                </button>
                <button onClick={() => { setMenuOpen(false); navigate("/admin/recovery-logs"); }} className="w-full flex items-center gap-3 px-4 py-3.5 text-[15px] hover:bg-muted transition-colors">
                  <ShieldAlert size={19} className="text-muted-foreground" />
                  Journal admin
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 pb-6 max-w-[980px] mx-auto w-full">
        {activeTab === "outils" && (
          <div className="px-5 py-4 space-y-5">
            {toolSections.map((section, sectionIndex) => (
              <section key={section.title || sectionIndex} className="space-y-3">
                {section.title && <h2 className="text-[15px] font-semibold leading-tight">{section.title}</h2>}
                <div className="space-y-1">
                  {section.items.map(({ label, description, icon: Icon, badge = false, ...item }) => (
                    <button
                      key={label}
                      onClick={() => openTool(item)}
                      className="w-full min-h-[64px] flex items-center gap-4 py-2 text-left rounded-md hover:bg-muted/70 active:bg-muted transition-colors"
                    >
                      <span className="w-[48px] flex justify-center text-muted-foreground shrink-0">
                        <Icon size={22} strokeWidth={2} />
                      </span>
                      <span className="flex-1 min-w-0 pr-2">
                        <span className="flex items-center gap-2 text-[15px] leading-tight font-medium text-foreground">
                          {label}
                          {badge && newOrdersCount > 0 && (
                            <span className="inline-flex items-center justify-center min-w-6 h-6 rounded-full bg-wa-green-main text-primary-foreground text-[12px] font-bold px-1.5">
                              {newOrdersCount > 99 ? "99+" : newOrdersCount}
                            </span>
                          )}
                        </span>
                        <span className="block mt-0.5 text-[12px] leading-snug text-muted-foreground">{description}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
        {activeTab !== "outils" && (
          <div className="px-3 py-4">
            {activeTab === "commandes" && <AdminOrdersByStatus />}
            {activeTab === "livraison" && <AdminDeliveryFees />}
            {activeTab === "produits" && <AdminProducts />}
            {activeTab === "etiquetage" && <AdminProductTags />}
            {activeTab === "support" && <AdminFAQ />}
            {activeTab === "avis" && <AdminReviews />}
            {activeTab === "parametres" && <AdminSettings />}
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
