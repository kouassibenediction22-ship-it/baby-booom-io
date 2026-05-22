import { useState, useRef, useEffect, lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useNavigate, useLocation, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import AuthCallback from "@/pages/auth/callback";

import GuestContentProtection from "@/components/GuestContentProtection";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/context/CartContext";
import { AuthProvider } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
const Index = lazy(() => import("./pages/Index"));
const CheckoutDrawer = lazy(() => import("@/components/CheckoutDrawer"));

// Lazy-loaded routes for code splitting
const CategoriesPage = lazy(() => import("./pages/CategoriesPage"));
const SearchPage = lazy(() => import("./pages/SearchPage"));
const ProductPage = lazy(() => import("./pages/ProductPage"));
const ServiceClientPage = lazy(() => import("./pages/ServiceClientPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const HelpCenterPage = lazy(() => import("./pages/HelpCenterPage"));
const OrderTrackingPage = lazy(() => import("./pages/OrderTrackingPage"));
const ReservationTrackingPage = lazy(() => import("./pages/ReservationTrackingPage"));
const MyOrdersPage = lazy(() => import("./pages/MyOrdersPage"));
const EditOrderPage = lazy(() => import("./pages/EditOrderPage"));
const FavoritesPage = lazy(() => import("./pages/FavoritesPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const TrousseauPage = lazy(() => import("./pages/TrousseauPage"));
const ListeNaissancePage = lazy(() => import("./pages/ListeNaissancePage"));
const MarquesPage = lazy(() => import("./pages/MarquesPage"));
const DeliveryOptionsPage = lazy(() => import("./pages/info/DeliveryOptionsPage"));
const RefundsReturnsPage = lazy(() => import("./pages/info/RefundsReturnsPage"));
const OrderConfirmationPage = lazy(() => import("./pages/OrderConfirmationPage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const DiagnosticPage = lazy(() => import("./pages/DiagnosticPage"));

const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminBanners = lazy(() => import("./pages/admin/AdminBanners"));
const AdminPopups = lazy(() => import("./pages/admin/AdminPopups"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const ERPLayout = lazy(() => import("./pages/admin/erp/ERPLayout"));
const ERPDashboard = lazy(() => import("./pages/admin/erp/ERPDashboard"));
const ERPStock = lazy(() => import("./pages/admin/erp/ERPStock"));
const ERPStockDetail = lazy(() => import("./pages/admin/erp/ERPStockDetail"));
const ERPReports = lazy(() => import("./pages/admin/erp/ERPReports"));
const AdminCategories = lazy(() => import("./pages/admin/AdminCategories"));
const AdminBundles = lazy(() => import("./pages/admin/AdminBundles"));
const AdminWhatsAppTest = lazy(() => import("./pages/admin/AdminWhatsAppTest"));
const AdminWhatsAppLogs = lazy(() => import("./pages/admin/AdminWhatsAppLogs"));
const AdminPaymentProofs = lazy(() => import("./pages/admin/AdminPaymentProofs"));
const AdminPaymentConfig = lazy(() => import("./pages/admin/AdminPaymentConfig"));
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminResetPassword = lazy(() => import("./pages/admin/AdminResetPassword"));
const AdminSetup = lazy(() => import("./pages/admin/AdminSetup"));
const AdminRecoveryLogs = lazy(() => import("./pages/admin/AdminRecoveryLogs"));
const AdminParcelCategories = lazy(() => import("./pages/admin/AdminParcelCategories"));
import type { AdminCategoriesHandle } from "./pages/admin/AdminCategories";


// Wrapper for admin sub-pages with back navigation and header
import { ArrowLeft, Search, MoreVertical, Plus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useGoBack } from "@/hooks/useGoBack";
import BaboomSearchBar from "@/components/BaboomSearchBar";
import { useVisitTracker } from "@/hooks/useVisitTracker";
import { useQueryClient } from "@tanstack/react-query";
import NavigationProgress from "@/components/NavigationProgress";

type AdminRpcClient = typeof supabase & {
  rpc(fn: "claim_admin_access"): Promise<{ data: boolean | null; error: Error | null }>;
};

const adminRpc = supabase as unknown as AdminRpcClient;

// Shared admin guard — blocks children from mounting until auth resolves
const AdminGuard = ({ children }: { children: React.ReactNode }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAdmin, loading } = useAuth();
  const [checkingAccess, setCheckingAccess] = useState(false);
  const claimAttemptedRef = useRef(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate("/admin/login", { replace: true, state: { from: location.pathname } });
      return;
    }
    if (isAdmin) return;
    if (claimAttemptedRef.current) {
      navigate("/admin/login", { replace: true, state: { from: location.pathname } });
      return;
    }
    claimAttemptedRef.current = true;
    setCheckingAccess(true);
    adminRpc.rpc("claim_admin_access").then(({ data, error }) => {
      if (!error && data === true) {
        window.location.replace(`${location.pathname}${location.search}`);
        return;
      }
      navigate("/admin/login", { replace: true, state: { from: location.pathname } });
    }).finally(() => setCheckingAccess(false));
  }, [loading, user, isAdmin, navigate, location.pathname, location.search]);

  if (loading || checkingAccess) return <div className="min-h-screen flex items-center justify-center text-foreground">Vérification admin...</div>;
  if (!user || !isAdmin) return <div className="min-h-screen flex items-center justify-center text-foreground">Ouverture de la connexion...</div>;

  return <>{children}</>;
};

const AdminPageWrapper = ({ title, children, onAdd }: { title: string; children: React.ReactNode; onAdd?: () => void }) => {
  const navigate = useNavigate();
  const goBack = useGoBack();
  const [showSearch, setShowSearch] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    if (menuOpen) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  return (
    <div className="min-h-screen bg-white">
      {/* Telegram-style header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#3a6a8f] flex items-center h-[56px] px-4 gap-3 shadow-md">
        <button onClick={goBack} className="text-white">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-white font-bold text-lg flex-1">{title}</h1>
        {onAdd && (
          <button onClick={onAdd} className="text-white p-1 bg-white/20 rounded-full" title="Ajouter">
            <Plus size={20} />
          </button>
        )}
        <button onClick={() => setShowSearch(!showSearch)} className="text-white p-1">
          <Search size={22} />
        </button>
        <div className="relative" ref={menuRef}>
          <button onClick={() => setMenuOpen(!menuOpen)} className="text-white p-1">
            <MoreVertical size={22} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full mt-1 bg-white rounded-lg shadow-xl min-w-[200px] py-1 z-50">
              <button onClick={() => { setMenuOpen(false); navigate("/admin"); }} className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-gray-50">Retour aux outils</button>
            </div>
          )}
        </div>
      </header>

      {showSearch && (
        <div className="fixed top-[56px] left-0 right-0 z-40 bg-white px-4 py-2 shadow-sm lg:left-[260px]">
          <BaboomSearchBar
            value=""
            onChange={() => {}}
            placeholder="Rechercher..."
            autoFocus
          />
        </div>
      )}

      <main className="pt-[60px] px-4 pb-8 lg:max-w-[1200px] lg:mx-auto">
        {children}
      </main>
    </div>
  );
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 8000),
      // 5 min freshness — product/category lists shouldn't refetch on every nav.
      staleTime: 5 * 60_000,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
});

const AdminCategoriesPage = () => {
  const catRef = useRef<AdminCategoriesHandle>(null);
  return (
    <AdminPageWrapper title="Catégories" onAdd={() => catRef.current?.openCreate()}>
      <AdminCategories ref={catRef} />
    </AdminPageWrapper>
  );
};

const AppRoutes = () => {
  const location = useLocation();
  useVisitTracker();
  const qc = useQueryClient();

  // Auto-invalidate critical product/category queries when navigating to a new
  // product or category page. Prevents the UI from being stuck on stale data
  // (e.g. after admin edits or stock changes) without refetching everything.
  useEffect(() => {
    const path = location.pathname;
    if (path.startsWith("/produit/")) {
      qc.invalidateQueries({ queryKey: ["product"] });
    }
    if (path === "/" || path.startsWith("/categories") || path.startsWith("/rechercher")) {
      qc.invalidateQueries({ queryKey: ["products"] });
    }
  }, [location.pathname, qc]);

  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Chargement...</div>}>
      <div key={location.pathname} className="animate-fade-in">
        <Routes location={location}>
          <Route path="/" element={<Index />} />
          <Route path="/confirmation" element={<OrderConfirmationPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/rechercher" element={<SearchPage />} />
          <Route path="/produit/:id" element={<ProductPage />} />
          <Route path="/service-client" element={<ServiceClientPage />} />
          <Route path="/a-propos" element={<AboutPage />} />
          
          <Route path="/aide" element={<HelpCenterPage />} />
          <Route path="/suivi-commande" element={<OrderTrackingPage />} />
          <Route path="/suivi-reservation" element={<ReservationTrackingPage />} />
          <Route path="/mes-commandes" element={<MyOrdersPage />} />
          <Route path="/mes-commandes/:id/modifier" element={<EditOrderPage />} />
          <Route path="/favoris" element={<FavoritesPage />} />
          <Route path="/profil" element={<ProfilePage />} />
          <Route path="/trousseau" element={<TrousseauPage />} />
          <Route path="/liste-naissance" element={<ListeNaissancePage />} />
          <Route path="/marques" element={<MarquesPage />} />
          <Route path="/livraison" element={<DeliveryOptionsPage />} />
          {/* Legacy delivery URLs — auto-redirect to /livraison to avoid 404 */}
          <Route path="/gps-livraison" element={<Navigate to="/livraison" replace />} />
          <Route path="/politique-livraison" element={<Navigate to="/livraison" replace />} />
          <Route path="/livraisons" element={<Navigate to="/livraison" replace />} />
          <Route path="/livraison-gratuite" element={<Navigate to="/livraison" replace />} />
          <Route path="/options-livraison" element={<Navigate to="/livraison" replace />} />
          <Route path="/options-de-livraison" element={<Navigate to="/livraison" replace />} />
          <Route path="/infos" element={<Navigate to="/livraison" replace />} />
          <Route path="/infos/livraison" element={<Navigate to="/livraison" replace />} />
          <Route path="/infos/livraison-gratuite" element={<Navigate to="/livraison" replace />} />
          <Route path="/infos/livraison-abidjan" element={<Navigate to="/livraison" replace />} />
          <Route path="/infos/expedition-interieur" element={<Navigate to="/livraison" replace />} />
          <Route path="/infos/options-livraison" element={<Navigate to="/livraison" replace />} />
          <Route path="/infos/politique-livraison" element={<Navigate to="/livraison" replace />} />
          <Route path="/infos/gps-livraison" element={<Navigate to="/livraison" replace />} />
          <Route path="/retours" element={<RefundsReturnsPage />} />
          <Route path="/retours-remboursements" element={<Navigate to="/retours" replace />} />
          <Route path="/diagnostic" element={<DiagnosticPage />} />
          <Route path="/diagnostic/:id" element={<DiagnosticPage />} />
          <Route path="/admin" element={<AdminGuard><AdminDashboard /></AdminGuard>} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/reset-password" element={<AdminResetPassword />} />
          <Route path="/admin/setup" element={<AdminSetup />} />
          <Route path="/admin/banners" element={<AdminGuard><AdminPageWrapper title="Bannières"><AdminBanners /></AdminPageWrapper></AdminGuard>} />
          <Route path="/admin/popups" element={<AdminGuard><AdminPageWrapper title="Pop-ups"><AdminPopups /></AdminPageWrapper></AdminGuard>} />
          <Route path="/admin/settings" element={<AdminGuard><AdminPageWrapper title="Paramètres"><AdminSettings /></AdminPageWrapper></AdminGuard>} />
          <Route path="/admin/categories" element={<AdminGuard><AdminCategoriesPage /></AdminGuard>} />
          <Route path="/admin/trousseaux" element={<AdminGuard><AdminPageWrapper title="Trousseaux"><AdminBundles /></AdminPageWrapper></AdminGuard>} />
          <Route path="/admin/colis" element={<AdminGuard><AdminPageWrapper title="Taille des colis"><AdminParcelCategories /></AdminPageWrapper></AdminGuard>} />
          <Route path="/admin/whatsapp-test" element={<AdminGuard><AdminPageWrapper title="Test WhatsApp"><AdminWhatsAppTest /></AdminPageWrapper></AdminGuard>} />
          <Route path="/admin/whatsapp-logs" element={<AdminGuard><AdminPageWrapper title="Conversations WhatsApp"><AdminWhatsAppLogs /></AdminPageWrapper></AdminGuard>} />
          <Route path="/admin/payment-proofs" element={<AdminGuard><AdminPageWrapper title="Preuves de paiement"><AdminPaymentProofs /></AdminPageWrapper></AdminGuard>} />
          <Route path="/admin/payment-config" element={<AdminGuard><AdminPageWrapper title="Configuration paiement"><AdminPaymentConfig /></AdminPageWrapper></AdminGuard>} />
          <Route path="/admin/recovery-logs" element={<AdminGuard><AdminPageWrapper title="Journal récupération admin"><AdminRecoveryLogs /></AdminPageWrapper></AdminGuard>} />
          <Route path="/admin/erp" element={<AdminGuard><ERPLayout /></AdminGuard>}>
            <Route index element={<ERPDashboard />} />
            <Route path="stock" element={<ERPStock />} />
            <Route path="stock/:id" element={<ERPStockDetail />} />
            <Route path="rapports" element={<ERPReports />} />
          </Route>
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
    </Suspense>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <CartProvider>
          <Sonner />
          <GuestContentProtection />
          <BrowserRouter>
            <NavigationProgress />
            <AppRoutes />
            <Suspense fallback={null}>
              <CheckoutDrawer />
            </Suspense>
          </BrowserRouter>
        </CartProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
