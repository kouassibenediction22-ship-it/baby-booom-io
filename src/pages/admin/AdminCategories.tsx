import { useState, useRef, useImperativeHandle, forwardRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Edit, Trash2, Save, Loader2, ChevronDown, ChevronRight, Upload, X, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/* ── Category form ── */
interface CatForm { name: string; slug: string; icon: string; sort_order: number; image_url: string; }
const emptyCatForm: CatForm = { name: "", slug: "", icon: "📦", sort_order: 0, image_url: "" };

/* ── Subcategory form ── */
interface SubForm { name: string; slug: string; sort_order: number; category_id: string; image_url: string; }
const emptySubForm: SubForm = { name: "", slug: "", sort_order: 0, category_id: "", image_url: "" };

export interface AdminCategoriesHandle { openCreate: () => void; }

const AdminCategories = forwardRef<AdminCategoriesHandle>((_, ref) => {
  const qc = useQueryClient();
  const [editCatId, setEditCatId] = useState<string | null>(null);
  const [catOpen, setCatOpen] = useState(false);
  const [catForm, setCatForm] = useState<CatForm>(emptyCatForm);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const subFileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingSub, setUploadingSub] = useState(false);

  const [editSubId, setEditSubId] = useState<string | null>(null);
  const [subOpen, setSubOpen] = useState(false);
  const [subForm, setSubForm] = useState<SubForm>(emptySubForm);

  useImperativeHandle(ref, () => ({
    openCreate: () => { setEditCatId(null); setCatForm(emptyCatForm); setCatOpen(true); }
  }));

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const { data: categories, isLoading } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const { data: subcategories } = useQuery({
    queryKey: ["admin-subcategories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("subcategories").select("*").order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-categories"] });
    qc.invalidateQueries({ queryKey: ["admin-subcategories"] });
    qc.invalidateQueries({ queryKey: ["categories"] });
  };

  /* ── Image upload ── */
  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const fileName = `cat-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(fileName, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(fileName);
      setCatForm(f => ({ ...f, image_url: urlData.publicUrl }));
      toast.success("Image téléchargée");
    } catch (err: any) {
      toast.error("Erreur upload: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubImageUpload = async (file: File) => {
    setUploadingSub(true);
    try {
      const ext = file.name.split(".").pop();
      const fileName = `subcat-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(fileName, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from("product-images").getPublicUrl(fileName);
      setSubForm(f => ({ ...f, image_url: urlData.publicUrl }));
      toast.success("Image téléchargée");
    } catch (err: any) {
      toast.error("Erreur upload: " + err.message);
    } finally {
      setUploadingSub(false);
    }
  };

  /* ── Category mutations ── */
  const saveCat = useMutation({
    mutationFn: async () => {
      const payload = {
        name: catForm.name,
        slug: catForm.slug,
        icon: catForm.icon,
        sort_order: catForm.sort_order,
        image_url: catForm.image_url || null,
      };
      if (editCatId) {
        const { error } = await supabase.from("categories").update(payload).eq("id", editCatId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("categories").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { invalidate(); toast.success("Catégorie enregistrée"); setCatOpen(false); },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteCat = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { invalidate(); toast.success("Catégorie supprimée"); },
    onError: (e: any) => toast.error(e.message),
  });

  /* ── Subcategory mutations ── */
  const saveSub = useMutation({
    mutationFn: async () => {
      const payload = {
        name: subForm.name,
        slug: subForm.slug,
        sort_order: subForm.sort_order,
        category_id: subForm.category_id,
        image_url: subForm.image_url || null,
      };
      if (editSubId) {
        const { error } = await supabase.from("subcategories").update(payload).eq("id", editSubId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("subcategories").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { invalidate(); toast.success("Sous-catégorie enregistrée"); setSubOpen(false); },
    onError: (e: any) => toast.error(e.message),
  });

  const deleteSub = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("subcategories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { invalidate(); toast.success("Sous-catégorie supprimée"); },
    onError: (e: any) => toast.error(e.message),
  });

  const openAddCat = () => { setEditCatId(null); setCatForm(emptyCatForm); setCatOpen(true); };
  const openEditCat = (c: any) => {
    setEditCatId(c.id);
    setCatForm({ name: c.name, slug: c.slug, icon: c.icon || "📦", sort_order: c.sort_order || 0, image_url: c.image_url || "" });
    setCatOpen(true);
  };
  const openAddSub = (catId: string) => { setEditSubId(null); setSubForm({ ...emptySubForm, category_id: catId }); setSubOpen(true); };
  const openEditSub = (s: any) => { setEditSubId(s.id); setSubForm({ name: s.name, slug: s.slug, sort_order: s.sort_order || 0, category_id: s.category_id, image_url: s.image_url || "" }); setSubOpen(true); };

  const autoSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  if (isLoading) return <p className="text-center py-8 text-muted-foreground">Chargement...</p>;

  return (
    <div className="space-y-4">
      <div className="py-4">
        <h2 className="text-[22px] font-bold text-foreground leading-tight">Catégories ({categories?.length || 0})</h2>
      </div>

      {/* Add button — same design as "Ajouter un nouvel article" */}
      <button
        onClick={openAddCat}
        className="w-full flex items-center gap-4 py-4 border-b border-border mb-4"
      >
        <div className="w-[120px] h-[90px] rounded-lg bg-muted/50 flex items-center justify-center shrink-0">
          <Plus size={28} className="text-muted-foreground" />
        </div>
        <span className="text-[16px] font-medium text-foreground">Ajouter une catégorie</span>
      </button>

      <div className="space-y-2">
        {categories?.map((cat) => {
          const subs = subcategories?.filter(s => s.category_id === cat.id) || [];
          const isExpanded = expanded[cat.id];
          return (
            <div key={cat.id} className="bg-card rounded-xl shadow-card overflow-hidden">
              <div className="p-3 flex items-center gap-2">
                <button onClick={() => setExpanded(e => ({ ...e, [cat.id]: !e[cat.id] }))} className="text-muted-foreground">
                  {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </button>
                {(cat as any).image_url ? (
                  <img src={(cat as any).image_url} alt={cat.name} className="w-10 h-10 rounded-lg object-cover" />
                ) : (
                  <span className="text-lg">{cat.icon}</span>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">{cat.name}</p>
                  <p className="text-[11px] text-muted-foreground">{subs.length} sous-catégorie(s) · Ordre: {cat.sort_order}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEditCat(cat)} className="text-xs text-muted-foreground"><Edit size={14} /></button>
                  <button onClick={() => confirm("Supprimer cette catégorie ?") && deleteCat.mutate(cat.id)} className="text-xs text-destructive"><Trash2 size={14} /></button>
                </div>
              </div>
              {isExpanded && (
                <div className="border-t border-border px-3 pb-3 pt-2 space-y-1">
                  {subs.map(s => (
                    <div key={s.id} className="flex items-center gap-2 bg-secondary rounded-lg px-3 py-1.5">
                      <span className="text-xs flex-1">{s.name}</span>
                      <button onClick={() => openEditSub(s)} className="text-muted-foreground"><Edit size={12} /></button>
                      <button onClick={() => confirm("Supprimer ?") && deleteSub.mutate(s.id)} className="text-destructive"><Trash2 size={12} /></button>
                    </div>
                  ))}
                  <button onClick={() => openAddSub(cat.id)} className="text-xs text-primary font-medium flex items-center gap-1 mt-1">
                    <Plus size={12} /> Ajouter une sous-catégorie
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleImageUpload(file);
          e.target.value = "";
        }}
      />

      {/* Category Dialog */}
      <Dialog open={catOpen} onOpenChange={setCatOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editCatId ? "Modifier" : "Ajouter"} une catégorie</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            {/* Image upload for category strip */}
            <div>
              <Label className="flex items-center gap-1 mb-1.5"><ImageIcon size={14} /> Image catégorie (bande accueil)</Label>
              {catForm.image_url ? (
                <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-border">
                  <img src={catForm.image_url} alt="" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setCatForm(f => ({ ...f, image_url: "" }))}
                    className="absolute top-1 right-1 bg-foreground/60 text-background rounded-full w-5 h-5 flex items-center justify-center"
                  >
                    <X size={10} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="w-24 h-24 rounded-lg border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center text-muted-foreground gap-1 hover:border-primary/50 transition-colors"
                >
                  {uploading ? <Loader2 size={20} className="animate-spin" /> : <Upload size={20} />}
                  <span className="text-[10px]">{uploading ? "..." : "Télécharger"}</span>
                </button>
              )}
              <p className="text-[10px] text-muted-foreground mt-1">Cette image apparaîtra sur la bande catégorie de la page d'accueil</p>
            </div>

            <div><Label>Nom *</Label><Input value={catForm.name} onChange={e => { setCatForm(f => ({ ...f, name: e.target.value, slug: editCatId ? f.slug : autoSlug(e.target.value) })); }} /></div>
            <div><Label>Slug</Label><Input value={catForm.slug} onChange={e => setCatForm(f => ({ ...f, slug: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Icône (emoji)</Label><Input value={catForm.icon} onChange={e => setCatForm(f => ({ ...f, icon: e.target.value }))} /></div>
              <div><Label>Ordre</Label><Input type="number" value={catForm.sort_order} onChange={e => setCatForm(f => ({ ...f, sort_order: Number(e.target.value) }))} /></div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setCatOpen(false)}>Annuler</Button>
              <Button onClick={() => saveCat.mutate()} disabled={saveCat.isPending || !catForm.name.trim()}>
                {saveCat.isPending ? <Loader2 size={14} className="animate-spin mr-1" /> : <Save size={14} className="mr-1" />}
                {editCatId ? "Enregistrer" : "Créer"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Subcategory Dialog */}
      <Dialog open={subOpen} onOpenChange={setSubOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editSubId ? "Modifier" : "Ajouter"} une sous-catégorie</DialogTitle></DialogHeader>
          <div className="space-y-3 mt-2">
            {/* Sub-category image */}
            <div>
              <Label className="flex items-center gap-1 mb-1.5"><ImageIcon size={14} /> Image sous-catégorie</Label>
              {subForm.image_url ? (
                <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-border">
                  <img src={subForm.image_url} alt="" className="w-full h-full object-cover" />
                  <button
                    onClick={() => setSubForm(f => ({ ...f, image_url: "" }))}
                    className="absolute top-1 right-1 bg-foreground/60 text-background rounded-full w-5 h-5 flex items-center justify-center"
                  >
                    <X size={10} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => subFileInputRef.current?.click()}
                  disabled={uploadingSub}
                  className="w-24 h-24 rounded-lg border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center text-muted-foreground gap-1 hover:border-primary/50 transition-colors"
                >
                  {uploadingSub ? <Loader2 size={20} className="animate-spin" /> : <Upload size={20} />}
                  <span className="text-[10px]">{uploadingSub ? "..." : "Télécharger"}</span>
                </button>
              )}
              <input
                ref={subFileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleSubImageUpload(file);
                  e.target.value = "";
                }}
              />
              <p className="text-[10px] text-muted-foreground mt-1">Cette image apparaîtra dans la colonne gauche et la bande catégorie du desktop</p>
            </div>

            <div><Label>Nom *</Label><Input value={subForm.name} onChange={e => setSubForm(f => ({ ...f, name: e.target.value, slug: editSubId ? f.slug : autoSlug(e.target.value) }))} /></div>
            <div><Label>Slug</Label><Input value={subForm.slug} onChange={e => setSubForm(f => ({ ...f, slug: e.target.value }))} /></div>
            <div><Label>Ordre</Label><Input type="number" value={subForm.sort_order} onChange={e => setSubForm(f => ({ ...f, sort_order: Number(e.target.value) }))} /></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setSubOpen(false)}>Annuler</Button>
              <Button onClick={() => saveSub.mutate()} disabled={saveSub.isPending || !subForm.name.trim()}>
                {saveSub.isPending ? <Loader2 size={14} className="animate-spin mr-1" /> : <Save size={14} className="mr-1" />}
                {editSubId ? "Enregistrer" : "Créer"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
});

AdminCategories.displayName = "AdminCategories";

export default AdminCategories;
