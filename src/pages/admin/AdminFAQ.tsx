import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, X, Check, PauseCircle, PlayCircle, HelpCircle } from "lucide-react";

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  sort_order: number | null;
  is_active: boolean | null;
  created_at: string;
}

const AdminFAQ = () => {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ question: "", answer: "", sort_order: 0, is_active: true });

  const { data: faqs = [], isLoading } = useQuery({
    queryKey: ["admin-faq"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("faq")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as FAQItem[];
    },
  });

  const upsertMutation = useMutation({
    mutationFn: async (item: Partial<FAQItem> & { question: string; answer: string }) => {
      if (editingId) {
        const { error } = await supabase.from("faq").update(item).eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("faq").insert(item);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-faq"] });
      toast.success(editingId ? "Article modifié" : "Article ajouté");
      resetForm();
    },
    onError: () => toast.error("Erreur lors de l'enregistrement"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("faq").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-faq"] });
      toast.success("Article supprimé");
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase.from("faq").update({ is_active }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-faq"] }),
  });

  const resetForm = () => {
    setForm({ question: "", answer: "", sort_order: 0, is_active: true });
    setEditingId(null);
    setShowForm(false);
  };

  const startEdit = (item: FAQItem) => {
    setForm({
      question: item.question,
      answer: item.answer,
      sort_order: item.sort_order ?? 0,
      is_active: item.is_active ?? true,
    });
    setEditingId(item.id);
    setShowForm(true);
  };

  const handleSubmit = () => {
    if (!form.question.trim() || !form.answer.trim()) {
      toast.error("Question et réponse requises");
      return;
    }
    upsertMutation.mutate(form);
  };

  return (
    <div className="mt-4">
      <div className="py-4 px-4">
        <h2 className="text-[22px] font-bold text-foreground leading-tight">Articles FAQ ({faqs.length})</h2>
      </div>

      {/* Add button — same design as "Ajouter un nouvel article" */}
      <button
        onClick={() => { resetForm(); setShowForm(true); }}
        className="w-full flex items-center gap-4 py-4 px-4 border-b border-border mb-4"
      >
        <div className="w-[120px] h-[90px] rounded-lg bg-muted/50 flex items-center justify-center shrink-0">
          <Plus size={28} className="text-muted-foreground" />
        </div>
        <span className="text-[16px] font-medium text-foreground">Ajouter un article FAQ</span>
      </button>

      {showForm && (
        <div className="bg-white mx-4 rounded-xl p-4 border border-[#e8e8e8] space-y-3 mb-4">
          <h3 className="font-bold text-sm text-foreground">
            {editingId ? "Modifier l'article" : "Nouvel article FAQ"}
          </h3>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Question</label>
            <input
              value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })}
              placeholder="Ex: Comment suivre ma commande ?"
              className="w-full bg-white border-b border-border px-1 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-[#4a7fa5]"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground block mb-1">Réponse</label>
            <textarea
              value={form.answer}
              onChange={(e) => setForm({ ...form, answer: e.target.value })}
              placeholder="Rédigez la réponse ici..."
              rows={4}
              className="w-full bg-white border border-border rounded-md px-2 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-[#4a7fa5] resize-none"
            />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs text-muted-foreground block mb-1">Ordre</label>
              <input
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: parseInt(e.target.value) || 0 })}
                className="w-full bg-white border-b border-border px-1 py-2 text-sm text-foreground focus:outline-none focus:border-[#4a7fa5]"
              />
            </div>
            <div className="flex-1 flex items-end">
              <label className="flex items-center gap-2 cursor-pointer pb-2">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  className="w-4 h-4 rounded accent-[#4a7fa5]"
                />
                <span className="text-sm text-foreground">Actif</span>
              </label>
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button
              onClick={handleSubmit}
              disabled={upsertMutation.isPending}
              className="flex-1 bg-[#4a7fa5] text-white rounded-full py-2.5 text-sm font-bold disabled:opacity-50 flex items-center justify-center gap-1.5 active:scale-[0.97] transition-transform"
            >
              <Check size={16} />
              {upsertMutation.isPending ? "..." : editingId ? "Modifier" : "Ajouter"}
            </button>
            <button
              onClick={resetForm}
              className="px-4 text-muted-foreground rounded-full py-2.5 text-sm font-semibold flex items-center gap-1.5 active:scale-[0.97] transition-transform"
            >
              <X size={16} /> Annuler
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="text-center py-8 text-muted-foreground text-sm">Chargement...</div>
      ) : faqs.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <HelpCircle size={32} className="mx-auto mb-2 text-muted-foreground/50" />
          <p className="text-sm">Aucun article FAQ</p>
          <p className="text-xs mt-1">Cliquez sur "Ajouter" pour créer le premier</p>
        </div>
      ) : (
        <div className="bg-white">
          {faqs.map((item, idx) => (
            <div key={item.id}>
              <div className={`flex items-start gap-3 px-4 py-3.5 ${!item.is_active ? "opacity-50" : ""}`}>
                {/* Icon */}
                 <div className="w-[42px] h-[42px] rounded-full bg-[#4a7fa5]/10 flex items-center justify-center shrink-0 mt-0.5">
                  <HelpCircle size={20} className="text-[#4a7fa5]" />
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[15px] text-foreground leading-snug">{item.question}</p>
                  <p className="text-[13px] text-muted-foreground mt-0.5 line-clamp-1">{item.answer}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium text-white ${
                      item.is_active ? "bg-[#FFD700] text-[#333]" : "bg-destructive"
                    }`}>
                      {item.is_active ? "Actif" : "Inactif"}
                    </span>
                    <span className="text-[11px] text-muted-foreground">Ordre: {item.sort_order ?? 0}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    onClick={() => toggleMutation.mutate({ id: item.id, is_active: !item.is_active })}
                    className="w-8 h-8 flex items-center justify-center"
                  >
                    {item.is_active
                      ? <PauseCircle size={18} className="text-muted-foreground" />
                      : <PlayCircle size={18} className="text-muted-foreground" />
                    }
                  </button>
                  <button
                    onClick={() => startEdit(item)}
                    className="w-8 h-8 flex items-center justify-center"
                  >
                    <Pencil size={18} className="text-muted-foreground" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm("Supprimer cet article ?")) deleteMutation.mutate(item.id);
                    }}
                    className="w-8 h-8 flex items-center justify-center"
                  >
                    <Trash2 size={18} className="text-destructive/70" />
                  </button>
                </div>
              </div>
              {/* Separator */}
              {idx < faqs.length - 1 && (
                <div className="h-px bg-[#eee] ml-[70px]" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminFAQ;
