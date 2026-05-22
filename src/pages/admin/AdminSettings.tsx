import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Volume2, VolumeX, Upload, Trash2, Loader2 } from "lucide-react";

const settingKeys = [
  { key: "whatsapp_number", label: "Numéro WhatsApp", placeholder: "+225..." },
  { key: "shop_address", label: "Adresse boutique", placeholder: "Koumassi..." },
  { key: "shop_name", label: "Nom du site", placeholder: "Baby Booom..." },
  { key: "shop_slogan", label: "Slogan", placeholder: "Tout pour un Baby..." },
  { key: "orange_money_number", label: "Orange Money", placeholder: "+225..." },
  { key: "wave_number", label: "Wave / Moov Money", placeholder: "+225..." },
  { key: "mtn_number", label: "MTN Money", placeholder: "+225..." },
  { key: "shop_hours", label: "Horaires", placeholder: "Lundi – Samedi..." },
  { key: "facebook_url", label: "Facebook URL", placeholder: "https://..." },
  { key: "instagram_url", label: "Instagram URL", placeholder: "https://..." },
];

const AdminSettings = () => {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>({});
  const [soundEnabled, setSoundEnabled] = useState(() => {
    return localStorage.getItem("admin_notification_sound") !== "off";
  });

  const [stripMessages, setStripMessages] = useState<string[]>([]);
  const [stripActive, setStripActive] = useState(true);
  const [stripLink, setStripLink] = useState("/categories");
  const [stripImageUrl, setStripImageUrl] = useState("");
  const [stripUploading, setStripUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const toggleSound = () => {
    const newValue = !soundEnabled;
    setSoundEnabled(newValue);
    localStorage.setItem("admin_notification_sound", newValue ? "on" : "off");
    toast.success(newValue ? "Son de notification activé" : "Son de notification désactivé");
  };

  const { data: settings } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("*");
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (settings) {
      const map: Record<string, string> = {};
      settings.forEach((s) => { map[s.key] = s.value; });
      setValues(map);
      const stripConfig = map["header_strip_config"];
      if (stripConfig) {
        try {
          const cfg = JSON.parse(stripConfig);
          setStripMessages(cfg.promo_messages || []);
          setStripActive(cfg.is_active !== false);
          setStripLink(cfg.link_url || "/categories");
          setStripImageUrl(cfg.image_url || "");
        } catch { /* ignore */ }
      }
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      for (const [key, value] of Object.entries(values)) {
        const { error } = await supabase.from("site_settings").update({ value }).eq("key", key);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      toast.success("Paramètres enregistrés");
    },
  });

  const saveStripMutation = useMutation({
    mutationFn: async () => {
      const config = JSON.stringify({
        is_active: stripActive,
        promo_messages: stripMessages,
        link_url: stripLink,
        image_url: stripImageUrl || undefined,
      });
      const { data: existing } = await supabase.from("site_settings").select("id").eq("key", "header_strip_config").maybeSingle();
      if (existing) {
        const { error } = await supabase.from("site_settings").update({ value: config }).eq("key", "header_strip_config");
        if (error) throw error;
      } else {
        const { error } = await supabase.from("site_settings").insert({ key: "header_strip_config", value: config });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      queryClient.invalidateQueries({ queryKey: ["header-strip-config"] });
      toast.success("Bande promo mise à jour");
    },
  });

  const deleteStrip = () => {
    setStripMessages([]);
    setStripActive(false);
    setStripImageUrl("");
    toast.info("Bande promo désactivée — Enregistrez pour confirmer");
  };

  const addMessage = () => setStripMessages([...stripMessages, ""]);
  const removeMessage = (index: number) => setStripMessages(stripMessages.filter((_, i) => i !== index));

  const handleStripImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStripUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `strip-banners/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("banners").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from("banners").getPublicUrl(path);
      setStripImageUrl(urlData.publicUrl);
      toast.success("Image téléchargée — Enregistrez pour appliquer");
    } catch (err: any) {
      toast.error("Erreur upload: " + err.message);
    } finally {
      setStripUploading(false);
    }
  };

  return (
    <div className="space-y-5 py-2">
      <h2 className="font-bold text-foreground text-[20px]">Paramètres</h2>

      {/* Notification sound toggle */}
      <div className="bg-white rounded-2xl p-5 border border-border shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          {soundEnabled ? <Volume2 size={22} className="text-primary" /> : <VolumeX size={22} className="text-muted-foreground" />}
          <div>
            <p className="text-[16px] font-medium text-foreground">Son de notification</p>
            <p className="text-[14px] text-muted-foreground">Jouer un son quand une nouvelle commande arrive</p>
          </div>
        </div>
        <button
          onClick={toggleSound}
          className={`relative w-12 h-7 rounded-full transition-colors ${soundEnabled ? "bg-primary" : "bg-[#ccc]"}`}
        >
          <span className={`absolute top-0.5 left-0.5 w-6 h-6 bg-white rounded-full shadow transition-transform ${soundEnabled ? "translate-x-5" : "translate-x-0"}`} />
        </button>
      </div>

      {/* Promo Strip Management */}
      <div className="bg-white rounded-2xl p-5 border border-border shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[16px] font-bold text-foreground">Bande promo (en-tête)</h3>
          <div className="flex items-center gap-3">
            <button onClick={deleteStrip} className="text-[14px] text-red-500 font-medium flex items-center gap-1 hover:underline">
              <Trash2 size={14} /> Supprimer
            </button>
            <button
              onClick={() => setStripActive(!stripActive)}
              className={`relative w-11 h-6 rounded-full transition-colors ${stripActive ? "bg-primary" : "bg-[#ccc]"}`}
            >
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${stripActive ? "translate-x-5" : "translate-x-0"}`} />
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[14px] font-medium text-muted-foreground block">Messages promotionnels</label>
          {stripMessages.map((msg, i) => (
            <div key={i} className="flex gap-2">
              <input
                type="text"
                value={msg}
                onChange={(e) => { const m = [...stripMessages]; m[i] = e.target.value; setStripMessages(m); }}
                placeholder={`Message ${i + 1}`}
                className="flex-1 bg-white border border-border rounded-xl px-4 py-3 text-[15px] text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <button onClick={() => removeMessage(i)} className="text-red-400 hover:text-red-600 px-2"><Trash2 size={16} /></button>
            </div>
          ))}
          <button onClick={addMessage} className="text-[14px] text-primary font-medium hover:underline">+ Ajouter un message</button>
        </div>

        <div>
          <label className="text-[14px] font-medium text-muted-foreground block mb-1.5">Lien de destination</label>
          <input
            type="text"
            value={stripLink}
            onChange={(e) => setStripLink(e.target.value)}
            placeholder="/categories"
            className="w-full bg-white border border-border rounded-xl px-4 py-3 text-[15px] text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        {/* Banner Image Upload */}
        <div>
          <label className="text-[14px] font-medium text-muted-foreground block mb-1.5">Image bannière (remplace le texte)</label>
          {stripImageUrl ? (
            <div className="relative rounded-xl overflow-hidden border border-border mb-2">
              <img src={stripImageUrl} alt="Strip banner" className="w-full h-[48px] object-cover" />
              <button onClick={() => setStripImageUrl("")} className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center">
                <Trash2 size={13} />
              </button>
            </div>
          ) : (
            <p className="text-[14px] text-muted-foreground/60 mb-1">Aucune image — le mode texte sera utilisé</p>
          )}
          <input ref={fileRef} type="file" accept="image/*" onChange={handleStripImageUpload} className="hidden" />
          <button onClick={() => fileRef.current?.click()} disabled={stripUploading} className="text-[14px] text-primary font-medium flex items-center gap-1 hover:underline disabled:opacity-50">
            {stripUploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {stripUploading ? "Téléchargement..." : "Télécharger une image"}
          </button>
        </div>

        <button
          onClick={() => saveStripMutation.mutate()}
          disabled={saveStripMutation.isPending}
          className="w-full bg-primary text-white rounded-xl py-3 font-semibold text-[16px] disabled:opacity-50"
        >
          {saveStripMutation.isPending ? "Enregistrement..." : "Enregistrer la bande promo"}
        </button>
      </div>

      {/* Settings fields */}
      <div className="bg-white rounded-2xl border border-border shadow-sm p-5 space-y-4">
        <h3 className="text-[16px] font-bold text-foreground">Informations du site</h3>
        {settingKeys.map(({ key, label, placeholder }) => (
          <div key={key}>
            <label className="text-[14px] font-medium text-muted-foreground block mb-1.5">{label}</label>
            <input
              type="text"
              value={values[key] || ""}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
              placeholder={placeholder}
              className="w-full bg-white border border-border rounded-xl px-4 py-3.5 text-[15px] text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        ))}
      </div>

      <button
        onClick={() => saveMutation.mutate()}
        disabled={saveMutation.isPending}
        className="w-full bg-[#4a7fa5] text-white rounded-xl py-4 font-bold text-[16px] disabled:opacity-50 active:scale-[0.97] transition-transform"
      >
        {saveMutation.isPending ? "Enregistrement..." : "Enregistrer"}
      </button>
    </div>
  );
};

export default AdminSettings;
