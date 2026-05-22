import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Save, Loader2, Store, Phone, Search, ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import PagePicker from "@/components/admin/PagePicker";

interface StripConfig {
  is_active: boolean;
  promo_messages: string[];
  link_url: string;
  phone_number: string;
  banner_images: string[];
}

const DEFAULTS: StripConfig = {
  is_active: true,
  promo_messages: ["Confort et protection pour bébé 👶", "Livraison rapide à Abidjan 🚀", "Vente Flash — Jusqu'à -40% ⚡"],
  link_url: "/categories",
  phone_number: "+225 07 00 00 00",
  banner_images: [],
};

const AdminHeaderStrip = () => {
  const qc = useQueryClient();
  const [config, setConfig] = useState<StripConfig>(DEFAULTS);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-header-strip"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "header_strip_config")
        .maybeSingle();
      if (error) throw error;
      if (!data) return DEFAULTS;
      try { return { ...DEFAULTS, ...JSON.parse(data.value) }; } catch { return DEFAULTS; }
    },
  });

  useEffect(() => { if (data) setConfig(data); }, [data]);

  const saveMut = useMutation({
    mutationFn: async () => {
      const value = JSON.stringify(config);
      const { data: existing } = await supabase
        .from("site_settings")
        .select("id")
        .eq("key", "header_strip_config")
        .maybeSingle();
      if (existing) {
        const { error } = await supabase.from("site_settings").update({ value }).eq("key", "header_strip_config");
        if (error) throw error;
      } else {
        const { error } = await supabase.from("site_settings").insert({ key: "header_strip_config", value });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-header-strip"] });
      qc.invalidateQueries({ queryKey: ["header-strip-config"] });
      toast.success("Bande promo enregistrée");
    },
    onError: (e) => toast.error(e.message),
  });

  const updateMessage = (index: number, value: string) => {
    setConfig((c) => {
      const msgs = [...c.promo_messages];
      msgs[index] = value;
      return { ...c, promo_messages: msgs };
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const newUrls: string[] = [];
      for (const file of Array.from(files)) {
        const ext = file.name.split(".").pop();
        const path = `banners/strip-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error } = await supabase.storage.from("product-images").upload(path, file, { upsert: true });
        if (error) throw error;
        const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(path);
        newUrls.push(urlData.publicUrl);
      }
      setConfig((c) => ({ ...c, banner_images: [...(c.banner_images || []), ...newUrls] }));
      toast.success(`${newUrls.length} image(s) ajoutée(s)`);
    } catch (err: any) {
      toast.error(err.message || "Erreur d'upload");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const removeImage = (index: number) => {
    setConfig((c) => ({
      ...c,
      banner_images: (c.banner_images || []).filter((_, i) => i !== index),
    }));
  };

  if (isLoading) return <p className="text-center py-4 text-muted-foreground text-sm">Chargement...</p>;

  const images = config.banner_images || [];

  return (
    <div className="bg-card rounded-xl p-4 border border-border shadow-sm space-y-4">
      <div className="flex items-center gap-2">
        <Store size={18} className="text-purple-600" />
        <h3 className="font-bold text-foreground text-sm">Bande Pop-up du Header</h3>
      </div>
      <p className="text-xs text-muted-foreground">Remplace la bande d'onglets sous la barre de recherche</p>

      {/* Preview */}
      <div className="rounded-lg overflow-hidden" style={{ height: 48 }}>
        <div className="flex items-center justify-between h-full w-full" style={{ backgroundColor: "#DC2626" }}>
          <div className="flex items-center gap-2 px-3 shrink-0">
            <span className="text-white text-[11px] font-bold whitespace-nowrap" style={{ fontFamily: "Georgia, serif" }}>Baby Booom</span>
          </div>
          <div className="flex-1 flex items-center justify-center">
            <span className="text-white font-bold text-[10px] text-center px-1">{config.promo_messages[0] || "..."}</span>
          </div>
          <div className="flex items-center gap-1 px-2 shrink-0">
            <Phone size={10} className="text-white" />
            <span className="text-white text-[8px]">✕</span>
          </div>
        </div>
      </div>

      {/* Banner Images */}
      <div className="space-y-2">
        <Label className="text-xs">Images de la bannière</Label>
        <div className="grid grid-cols-3 gap-2">
          {images.map((url, i) => (
            <div key={i} className="relative group rounded-lg overflow-hidden border border-border aspect-[16/5]">
              <img src={url} alt={`Bannière ${i + 1}`} className="w-full h-full object-cover" />
              <button
                onClick={() => removeImage(i)}
                className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 size={12} />
              </button>
              <span className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[9px] text-center py-0.5">
                Image {i + 1}
              </span>
            </div>
          ))}
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="rounded-lg border-2 border-dashed border-muted-foreground/30 aspect-[16/5] flex flex-col items-center justify-center gap-1 hover:border-primary/50 hover:bg-muted/50 transition-colors"
          >
            {uploading ? (
              <Loader2 size={18} className="animate-spin text-muted-foreground" />
            ) : (
              <>
                <ImagePlus size={18} className="text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground">Ajouter</span>
              </>
            )}
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleImageUpload}
        />
        <p className="text-[10px] text-muted-foreground">Formats : JPG, PNG, WEBP. Plusieurs images possibles.</p>
      </div>

      {/* Messages */}
      <div className="space-y-2">
        <Label className="text-xs">Messages rotatifs (3 max)</Label>
        {[0, 1, 2].map((i) => (
          <Input
            key={i}
            value={config.promo_messages[i] || ""}
            onChange={(e) => updateMessage(i, e.target.value)}
            placeholder={`Message ${i + 1}`}
            className="text-sm"
          />
        ))}
      </div>

      {/* Link */}
      <div>
        <Label className="text-xs">Lien de destination</Label>
        <div className="flex gap-2 mt-1">
          <Input
            value={config.link_url}
            onChange={(e) => setConfig((c) => ({ ...c, link_url: e.target.value }))}
            placeholder="/vente-flash"
            className="text-sm flex-1"
          />
          <Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
            <Search size={14} className="mr-1" /> Parcourir
          </Button>
        </div>
      </div>

      <PagePicker open={pickerOpen} onOpenChange={setPickerOpen} onSelect={(p) => setConfig((c) => ({ ...c, link_url: p }))} />

      {/* Phone */}
      <div>
        <Label className="text-xs">Numéro de téléphone (zone droite)</Label>
        <Input
          value={config.phone_number}
          onChange={(e) => setConfig((c) => ({ ...c, phone_number: e.target.value }))}
          placeholder="+225 07 00 00 00"
          className="text-sm mt-1"
        />
      </div>

      {/* Active toggle */}
      <div className="flex items-center gap-2">
        <Switch
          checked={config.is_active}
          onCheckedChange={(v) => setConfig((c) => ({ ...c, is_active: v }))}
        />
        <Label className="text-sm">{config.is_active ? "Bande active" : "Bande désactivée"}</Label>
      </div>

      {/* Save */}
      <Button onClick={() => saveMut.mutate()} disabled={saveMut.isPending} className="w-full">
        {saveMut.isPending ? <Loader2 size={14} className="animate-spin mr-1" /> : <Save size={14} className="mr-1" />}
        Enregistrer
      </Button>
    </div>
  );
};

export default AdminHeaderStrip;
