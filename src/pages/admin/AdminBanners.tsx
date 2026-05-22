import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Edit, Trash2, Save, Loader2, Upload, GripVertical, Monitor, Smartphone, Tablet, X, Image as ImageIcon } from "lucide-react";
import AdminHeaderStrip from "@/components/admin/AdminHeaderStrip";
import PagePicker from "@/components/admin/PagePicker";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const ZONES = [
  { id: "header", label: "Bannière Header", description: "Carrousel principal sous le header" },
  { id: "body", label: "Bannière Corps", description: "Bannière(s) dans le corps de la page" },
] as const;

type Zone = typeof ZONES[number]["id"];

interface SlideImages {
  desktop: string[];
  tablet: string[];
  mobile: string[];
}

interface BannerForm {
  title: string;
  subtitle: string;
  badge: string;
  cta_text: string;
  cta_link: string;
  image_url: string;
  image_url_mobile: string;
  image_url_tablet: string;
  bg_color_from: string;
  bg_color_to: string;
  sort_order: number;
  is_active: boolean;
  zone: string;
  slide_images: SlideImages;
}

const emptySlideImages: SlideImages = { desktop: [], tablet: [], mobile: [] };

const emptyForm: BannerForm = {
  title: "", subtitle: "", badge: "", cta_text: "DÉCOUVRIR",
  cta_link: "/categories", image_url: "", image_url_mobile: "", image_url_tablet: "",
  bg_color_from: "#25D366", bg_color_to: "#075E54", sort_order: 0, is_active: true, zone: "header",
  slide_images: { ...emptySlideImages },
};

/* ── Multi-image uploader for a device ── */
const MultiImageUploader = ({
  label,
  icon: Icon,
  images,
  onChange,
}: {
  label: string;
  icon: React.ElementType;
  images: string[];
  onChange: (urls: string[]) => void;
}) => {
  const [uploading, setUploading] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  const upload = async (files: FileList) => {
    setUploading(true);
    const newUrls: string[] = [];
    for (const file of Array.from(files)) {
      const ext = file.name.split(".").pop();
      const path = `banners/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("product-images").upload(path, file);
      if (error) { toast.error(error.message); continue; }
      const { data } = supabase.storage.from("product-images").getPublicUrl(path);
      newUrls.push(data.publicUrl);
    }
    onChange([...images, ...newUrls]);
    setUploading(false);
    toast.success(`${newUrls.length} image(s) ajoutée(s)`);
  };

  const remove = (idx: number) => onChange(images.filter((_, i) => i !== idx));

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-1.5 text-xs">
        <Icon size={14} /> {label} ({images.length} image{images.length !== 1 ? "s" : ""})
      </Label>
      <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={e => { if (e.target.files?.length) upload(e.target.files); e.target.value = ""; }} />

      <div className="grid grid-cols-3 gap-1.5">
        {images.map((url, i) => (
          <div key={i} className="relative group aspect-[16/9] rounded-md overflow-hidden border border-border">
            <img src={url} alt="" className="w-full h-full object-cover" />
            <button
              onClick={() => remove(i)}
              className="absolute top-0.5 right-0.5 bg-destructive text-destructive-foreground rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X size={8} />
            </button>
            <span className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[8px] text-center">{i + 1}</span>
          </div>
        ))}
        <button
          onClick={() => ref.current?.click()}
          disabled={uploading}
          className="aspect-[16/9] rounded-md border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center text-muted-foreground gap-0.5 hover:border-primary/50 transition-colors"
        >
          {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          <span className="text-[9px]">{uploading ? "Upload..." : "Ajouter"}</span>
        </button>
      </div>
    </div>
  );
};

const AdminBanners = () => {
  const qc = useQueryClient();
  const [activeZone, setActiveZone] = useState<Zone>("header");
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<BannerForm>(emptyForm);
  const [pickerOpen, setPickerOpen] = useState(false);

  const { data: banners, isLoading } = useQuery({
    queryKey: ["admin-banners"],
    queryFn: async () => {
      const { data, error } = await supabase.from("banners").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const zoneBanners = (banners || []).filter(b => (b as any).zone === activeZone || (!((b as any).zone) && activeZone === "header"));

  const parseSlideImages = (raw: any): SlideImages => {
    if (!raw) return { ...emptySlideImages };
    if (typeof raw === "string") { try { return { ...emptySlideImages, ...JSON.parse(raw) }; } catch { return { ...emptySlideImages }; } }
    return { desktop: raw.desktop || [], tablet: raw.tablet || [], mobile: raw.mobile || [] };
  };

  const saveMut = useMutation({
    mutationFn: async () => {
      const payload: any = {
        title: form.title,
        subtitle: form.subtitle,
        badge: form.badge,
        cta_text: form.cta_text,
        cta_link: form.cta_link,
        image_url: form.image_url || null,
        bg_color_from: form.bg_color_from,
        bg_color_to: form.bg_color_to,
        sort_order: form.sort_order,
        is_active: form.is_active,
        zone: form.zone,
        image_url_mobile: form.image_url_mobile || null,
        image_url_tablet: form.image_url_tablet || null,
        slide_images: form.slide_images,
      };
      if (editing) {
        const { error } = await supabase.from("banners").update(payload).eq("id", editing);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("banners").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-banners"] }); qc.invalidateQueries({ queryKey: ["banners"] }); toast.success("Bannière enregistrée"); setOpen(false); },
    onError: (e) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("banners").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-banners"] }); qc.invalidateQueries({ queryKey: ["banners"] }); toast.success("Supprimée"); },
  });

  const openAdd = () => { setEditing(null); setForm({ ...emptyForm, zone: activeZone }); setOpen(true); };
  const openEdit = (b: any) => {
    setEditing(b.id);
    setForm({
      title: b.title, subtitle: b.subtitle, badge: b.badge,
      cta_text: b.cta_text, cta_link: b.cta_link,
      image_url: b.image_url || "", image_url_mobile: b.image_url_mobile || "", image_url_tablet: b.image_url_tablet || "",
      bg_color_from: b.bg_color_from, bg_color_to: b.bg_color_to,
      sort_order: b.sort_order, is_active: b.is_active, zone: b.zone || "header",
      slide_images: parseSlideImages(b.slide_images),
    });
    setOpen(true);
  };

  const updateSlideImages = (device: keyof SlideImages, urls: string[]) => {
    setForm(f => ({ ...f, slide_images: { ...f.slide_images, [device]: urls } }));
  };

  const totalSlides = (si: SlideImages) => Math.max(si.desktop.length, si.tablet.length, si.mobile.length);

  if (isLoading) return <p className="text-center py-8 text-muted-foreground">Chargement...</p>;

  const currentZoneInfo = ZONES.find(z => z.id === activeZone)!;

  return (
    <div className="space-y-6">
      <AdminHeaderStrip />

      {/* Zone tabs */}
      <div>
        <h2 className="font-bold text-foreground text-lg mb-3">Gestion des bannières</h2>
        <div className="flex gap-2 mb-4">
          {ZONES.map(z => (
            <button
              key={z.id}
              onClick={() => setActiveZone(z.id)}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all border ${
                activeZone === z.id
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card text-muted-foreground border-border hover:bg-muted/50"
              }`}
            >
              {z.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-muted-foreground mb-3">{currentZoneInfo.description}</p>

        <button onClick={openAdd} className="w-full flex items-center gap-4 py-4 border-b border-border mb-4">
          <div className="w-[120px] h-[90px] rounded-lg bg-muted/50 flex items-center justify-center shrink-0">
            <Plus size={28} className="text-muted-foreground" />
          </div>
          <span className="text-[16px] font-medium text-foreground">Ajouter une bannière</span>
        </button>

        <div className="space-y-2">
          {zoneBanners.length === 0 && (
            <p className="text-center text-muted-foreground text-sm py-6">Aucune bannière dans cette zone</p>
          )}
          {zoneBanners.map((b) => {
            const si = parseSlideImages((b as any).slide_images);
            const slideCount = totalSlides(si);
            return (
              <div key={b.id} className="bg-card rounded-xl p-3 shadow-card">
                <div className="flex gap-3 items-center">
                  <GripVertical size={16} className="text-muted-foreground shrink-0" />
                  {b.image_url && <img src={b.image_url} alt="" className="w-16 h-10 rounded-lg object-cover shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{b.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{b.subtitle}</p>
                    <div className="flex gap-1 mt-1 flex-wrap">
                      {slideCount > 0 && (
                        <span className="text-[9px] bg-primary/10 text-primary rounded px-1.5 py-0.5 font-medium">
                          {slideCount} slide{slideCount > 1 ? "s" : ""}
                        </span>
                      )}
                      {b.image_url && <span className="text-[9px] bg-muted rounded px-1.5 py-0.5 flex items-center gap-0.5"><Monitor size={8} /> Desktop</span>}
                      {(b as any).image_url_mobile && <span className="text-[9px] bg-muted rounded px-1.5 py-0.5 flex items-center gap-0.5"><Smartphone size={8} /> Mobile</span>}
                      {(b as any).image_url_tablet && <span className="text-[9px] bg-muted rounded px-1.5 py-0.5 flex items-center gap-0.5"><Tablet size={8} /> Tablette</span>}
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${b.is_active ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
                    {b.is_active ? "Actif" : "Inactif"}
                  </span>
                </div>
                <div className="flex gap-2 mt-2 justify-end">
                  <button onClick={() => openEdit(b)} className="text-xs text-muted-foreground flex items-center gap-1"><Edit size={12} /> Modifier</button>
                  <button onClick={() => confirm("Supprimer ?") && deleteMut.mutate(b.id)} className="text-xs text-destructive flex items-center gap-1"><Trash2 size={12} /> Supprimer</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Banner form dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Modifier" : "Ajouter"} une bannière — {currentZoneInfo.label}</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div><Label>Titre *</Label><Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
            <div><Label>Sous-titre</Label><Input value={form.subtitle} onChange={e => setForm(f => ({ ...f, subtitle: e.target.value }))} /></div>
            <div><Label>Badge</Label><Input value={form.badge} onChange={e => setForm(f => ({ ...f, badge: e.target.value }))} placeholder="NOUVEAU, PROMO..." /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Bouton texte</Label><Input value={form.cta_text} onChange={e => setForm(f => ({ ...f, cta_text: e.target.value }))} /></div>
              <div><Label>Bouton lien</Label><div className="flex gap-1"><Input value={form.cta_link} onChange={e => setForm(f => ({ ...f, cta_link: e.target.value }))} className="flex-1" /><Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(true)} className="shrink-0 text-xs">Parcourir</Button></div></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Couleur début</Label><div className="flex gap-2 items-center"><input type="color" value={form.bg_color_from} onChange={e => setForm(f => ({ ...f, bg_color_from: e.target.value }))} className="w-10 h-8 rounded border" /><span className="text-xs text-muted-foreground">{form.bg_color_from}</span></div></div>
              <div><Label>Couleur fin</Label><div className="flex gap-2 items-center"><input type="color" value={form.bg_color_to} onChange={e => setForm(f => ({ ...f, bg_color_to: e.target.value }))} className="w-10 h-8 rounded border" /><span className="text-xs text-muted-foreground">{form.bg_color_to}</span></div></div>
            </div>

            {/* Multi-image slides per device */}
            <div className="border border-border rounded-xl p-3 space-y-4">
              <div>
                <p className="text-sm font-semibold text-foreground flex items-center gap-1.5"><ImageIcon size={14} /> Images du carrousel (slides)</p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Ajoutez jusqu'à 10 images par appareil. Elles défileront automatiquement en boucle. Si aucune image tablette/mobile n'est définie, les images Desktop seront utilisées.
                </p>
              </div>

              <MultiImageUploader
                label="Desktop"
                icon={Monitor}
                images={form.slide_images.desktop}
                onChange={urls => updateSlideImages("desktop", urls)}
              />
              <MultiImageUploader
                label="Tablette"
                icon={Tablet}
                images={form.slide_images.tablet}
                onChange={urls => updateSlideImages("tablet", urls)}
              />
              <MultiImageUploader
                label="Mobile"
                icon={Smartphone}
                images={form.slide_images.mobile}
                onChange={urls => updateSlideImages("mobile", urls)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div><Label>Ordre</Label><Input type="number" value={form.sort_order} onChange={e => setForm(f => ({ ...f, sort_order: Number(e.target.value) }))} /></div>
              <div className="flex items-center gap-2 pt-5"><Switch checked={form.is_active} onCheckedChange={v => setForm(f => ({ ...f, is_active: v }))} /><Label>Active</Label></div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
              <Button onClick={() => saveMut.mutate()} disabled={saveMut.isPending || !form.title.trim()}>
                {saveMut.isPending ? <Loader2 size={14} className="animate-spin mr-1" /> : <Save size={14} className="mr-1" />}
                {editing ? "Enregistrer" : "Créer"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <PagePicker open={pickerOpen} onOpenChange={setPickerOpen} onSelect={(p) => setForm(f => ({ ...f, cta_link: p }))} />
    </div>
  );
};

export default AdminBanners;
