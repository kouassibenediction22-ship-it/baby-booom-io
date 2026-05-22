import { useState, useEffect } from "react";
import { ArrowLeft, Save } from "lucide-react";
import { toast } from "sonner";
import BottomNav from "@/components/BottomNav";
import DesktopLayout from "@/components/DesktopLayout";
import { useGoBack } from "@/hooks/useGoBack";

const STORAGE_KEY = "guest_profile_v1";

const ProfilePage = () => {
  const goBack = useGoBack();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    default_city: "",
    default_commune: "",
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setForm((f) => ({ ...f, ...parsed }));
      } else {
        // Fallback: pre-fill from checkout draft if available
        const checkout = localStorage.getItem("checkout_guest_v1");
        if (checkout) {
          const c = JSON.parse(checkout);
          setForm((f) => ({
            ...f,
            full_name: c.customer_name || "",
            phone: c.customer_phone || "",
          }));
        }
      }
    } catch { /* ignore */ }
  }, []);

  const handleSave = () => {
    setSaving(true);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
      // Sync with checkout draft so the next order pre-fills automatically
      localStorage.setItem(
        "checkout_guest_v1",
        JSON.stringify({
          customer_name: form.full_name,
          customer_phone: form.phone,
        })
      );
      toast.success("Mes infos enregistrées !");
    } catch {
      toast.error("Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  };

  const inputClass = "w-full border border-border rounded-xl px-4 py-4 text-[17px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors bg-white";

  return (
    <DesktopLayout>
    <div className="min-h-screen pb-20 lg:pb-0 bg-[#F5F0E8] lg:bg-background">
      <div className="bg-[#4a7fa5] px-4 py-3.5 flex items-center gap-3 lg:hidden" style={{ minHeight: 56 }}>
        <button onClick={() => goBack()} className="text-white">
          <ArrowLeft size={22} strokeWidth={2} />
        </button>
        <h1 className="text-white font-bold text-lg flex-1">Mes infos</h1>
      </div>

      <main className="px-2 mt-4 space-y-3 lg:px-4 lg:max-w-[700px] lg:mx-auto">
        <p className="px-3 text-[14px] text-muted-foreground">
          Vos coordonnées sont enregistrées sur cet appareil pour pré-remplir vos commandes.
        </p>
            <div className="bg-white rounded-2xl overflow-hidden p-5 space-y-4" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.07)" }}>
              <input
                type="text"
                placeholder="Nom complet"
                value={form.full_name}
                onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                className={inputClass}
              />
              <input
                type="tel"
                placeholder="Téléphone"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className={inputClass}
              />
              <input
                type="text"
                placeholder="Ville"
                value={form.default_city}
                onChange={(e) => setForm((f) => ({ ...f, default_city: e.target.value }))}
                className={inputClass}
              />
              <input
                type="text"
                placeholder="Commune"
                value={form.default_commune}
                onChange={(e) => setForm((f) => ({ ...f, default_commune: e.target.value }))}
                className={inputClass}
              />
            </div>

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full rounded-xl py-4 font-bold text-[18px] flex items-center justify-center gap-2"
              style={{ backgroundColor: "#FFD700", color: "#333" }}
            >
              <Save size={20} />
              {saving ? "Sauvegarde..." : "Enregistrer"}
            </button>
      </main>

      <BottomNav />
    </div>
    </DesktopLayout>
  );
};

export default ProfilePage;
