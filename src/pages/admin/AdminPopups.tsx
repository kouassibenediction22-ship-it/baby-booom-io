import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Edit, Trash2, Save, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import PagePicker from "@/components/admin/PagePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

interface PopupForm {
  title: string;
  subtitle: string;
  description: string;
  image_url: string;
  cta_text: string;
  cta_link: string;
  auto_dismiss_seconds: number;
  is_active: boolean;
  sort_order: number;
}

const emptyForm: PopupForm = {
  title: "", subtitle: "", description: "", image_url: "",
  cta_text: "Découvrir", cta_link: "/", auto_dismiss_seconds: 6,
  is_active: true, sort_order: 0,
};

const AdminPopups = () => {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<PopupForm>(emptyForm);
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: popups, isLoading } = useQuery({
    queryKey: ["admin-popups"],
    queryFn: async () => {
      const { data, error } = await supabase.from("popups").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const saveMut = useMutation({
    mutationFn: async () => {
      if (editing) {
        const { error } = await supabase.from("popups").update(form).eq("id", editing);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("popups").insert(form);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-popups"] }); qc.invalidateQueries({ queryKey: ["popups"] }); toast.success("Pop-up enregistré"); setOpen(false); },
    onError: (e) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("popups").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-popups"] }); toast.success("Supprimé"); },
  });

  const openAdd = () => { setEditing(null); setForm(emptyForm); setOpen(true); };
  const openEdit = (p: any) => {
    setEditing(p.id);
    setForm({ title: p.title, subtitle: p.subtitle, description: p.description, image_url: p.image_url || "", cta_text: p.cta_text, cta_link: p.cta_link, auto_dismiss_seconds: p.auto_dismiss_seconds, is_active: p.is_active, sort_order: p.sort_order });
    setOpen(true);
  };

  const uploadImage = async (file: File) => {
    setUploading(true);
    const ext = file.name.split(".").pop();
    const path = `popups/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from("product-images").upload(path, file);
    if (error) { toast.error(error.message); setUploading(false); return; }
    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    setForm(f => ({ ...f, image_url: data.publicUrl }));
    setUploading(false);
  };

  if (isLoading) return <p className="text-center py-8 text-muted-foreground">Chargement...</p>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="font-bold text-foreground">Pop-ups ({popups?.length || 0})</h2>
        <button onClick={openAdd} className="bg-primary text-primary-foreground rounded-full px-4 py-2 text-xs font-bold flex items-center gap-1">
          <Plus size={14} /> Ajouter
        </button>
      </div>

      <div className="space-y-2">
        {popups?.map((p) => (
          <div key={p.id} className="bg-card rounded-xl p-3 shadow-card">
            <div className="flex gap-3 items-center">
              {p.image_url && <img src={p.image_url} alt="" className="w-14 h-14 rounded-lg object-cover shrink-0" />}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{p.title}</p>
                <p className="text-xs text-muted-foreground truncate">{p.subtitle}</p>
                <p className="text-[11px] text-muted-foreground">Auto-ferme: {p.auto_dismiss_seconds}s</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${p.is_active ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"}`}>
                {p.is_active ? "Actif" : "Inactif"}
              </span>
            </div>
            <div className="flex gap-2 mt-2 justify-end">
              <button onClick={() => openEdit(p)} className="text-xs text-muted-foreground flex items-center gap-1"><Edit size={12} /> Modifier</button>
              <button onClick={() => confirm("Supprimer ?") && deleteMut.mutate(p.id)} className="text-xs text-destructive flex items-center gap-1"><Trash2 size={12} /> Supprimer</button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Modifier" : "Ajouter"} un pop-up</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            <div><Label>Titre *</Label><Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
            <div><Label>Sous-titre</Label><Input value={form.subtitle} onChange={e => setForm(f => ({ ...f, subtitle: e.target.value }))} /></div>
            <div><Label>Description</Label><Textarea rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Bouton texte</Label><Input value={form.cta_text} onChange={e => setForm(f => ({ ...f, cta_text: e.target.value }))} /></div>
              <div><Label>Bouton lien</Label><div className="flex gap-1"><Input value={form.cta_link} onChange={e => setForm(f => ({ ...f, cta_link: e.target.value }))} className="flex-1" /><Button type="button" variant="outline" size="sm" onClick={() => setPickerOpen(true)} className="shrink-0 text-xs">Parcourir</Button></div></div>
            </div>
            <div>
              <Label>Image</Label>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={e => e.target.files?.[0] && uploadImage(e.target.files[0])} />
              <Button type="button" variant="outline" className="w-full mt-1" onClick={() => fileRef.current?.click()} disabled={uploading}>
                {uploading ? <><Loader2 size={14} className="animate-spin mr-2" />Upload...</> : <><Upload size={14} className="mr-2" />Choisir une image</>}
              </Button>
              <Input className="mt-1" placeholder="Ou coller une URL" value={form.image_url} onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))} />
              {form.image_url && <img src={form.image_url} alt="" className="mt-2 w-full h-32 rounded-lg object-cover" />}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Auto-fermeture (sec)</Label><Input type="number" value={form.auto_dismiss_seconds} onChange={e => setForm(f => ({ ...f, auto_dismiss_seconds: Number(e.target.value) }))} /></div>
              <div><Label>Ordre</Label><Input type="number" value={form.sort_order} onChange={e => setForm(f => ({ ...f, sort_order: Number(e.target.value) }))} /></div>
            </div>
            <div className="flex items-center gap-2"><Switch checked={form.is_active} onCheckedChange={v => setForm(f => ({ ...f, is_active: v }))} /><Label>Actif</Label></div>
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

export default AdminPopups;
