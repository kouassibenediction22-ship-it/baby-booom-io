import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { LayoutDashboard, Package, BarChart3, Search, MoreVertical } from "lucide-react";
import { useGoBack } from "@/hooks/useGoBack";

const navItems = [
  { path: "/admin/erp", icon: LayoutDashboard, label: "Accueil", exact: true },
  { path: "/admin/erp/stock", icon: Package, label: "Stock" },
  { path: "/admin/erp/rapports", icon: BarChart3, label: "Rapports" },
];

const ERPLayout = () => {
  const navigate = useNavigate();
  const goBack = useGoBack();
  const location = useLocation();

  const isActive = (path: string, exact?: boolean) =>
    exact ? location.pathname === path : location.pathname.startsWith(path);

  return (
    <div className="min-h-screen bg-[#edf2f7] pb-16 lg:pb-0">
      {/* Telegram-style header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#4a7fa5] px-4 py-3 flex items-center gap-3 shadow-md lg:left-[260px]">
        <button onClick={goBack} className="text-white text-lg font-light">←</button>
        <h1 className="text-white font-semibold text-[17px] flex-1 tracking-tight">ERP Baby Booom</h1>
        <button className="text-white"><Search size={20} /></button>
        <button className="text-white"><MoreVertical size={20} /></button>
      </header>

      {/* Telegram-style tab bar under header */}
      <div className="fixed top-[48px] left-0 right-0 z-40 bg-[#4a7fa5] shadow-sm lg:left-[260px]">
        <div className="flex">
          {navItems.map(({ path, label, exact }) => {
            const active = isActive(path, exact);
            return (
              <button key={path} onClick={() => navigate(path)}
                className={`flex-1 py-2.5 text-[12px] font-medium transition-all relative ${active ? 'text-white' : 'text-white/60'}`}>
                {label}
                {active && <span className="absolute bottom-0 left-1/4 right-1/4 h-[3px] bg-white rounded-t-full" />}
              </button>
            );
          })}
        </div>
      </div>

      <main className="pt-[92px] px-3 pb-4 lg:max-w-[1200px] lg:mx-auto lg:px-6">
        <Outlet />
      </main>
    </div>
  );
};

export default ERPLayout;
