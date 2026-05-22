import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileText, ShoppingBag, Tag, ChevronRight } from "lucide-react";
import BaboomSearchBar from "@/components/BaboomSearchBar";

/** Static site pages */
const STATIC_PAGES = [
  { label: "Accueil", path: "/" },
  { label: "Catalogue / Catégories", path: "/categories" },
  { label: "Favoris", path: "/favoris" },
  { label: "Mes commandes", path: "/mes-commandes" },
  { label: "Suivi de commande", path: "/suivi-commande" },
  { label: "Trousseau", path: "/trousseau" },
  { label: "Liste de naissance", path: "/liste-naissance" },
  { label: "Marques", path: "/marques" },
  { label: "Aide & FAQ", path: "/aide" },
  { label: "À propos", path: "/a-propos" },
  { label: "Service client", path: "/service-client" },
  { label: "Profil", path: "/profil" },
];

interface PagePickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (path: string) => void;
}

const PagePicker = ({ open, onOpenChange, onSelect }: PagePickerProps) => {
  const [search, setSearch] = useState("");

  const { data: categories } = useQuery({
    queryKey: ["pagepicker-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("id, name, slug")
        .order("sort_order");
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  const { data: subcategories } = useQuery({
    queryKey: ["pagepicker-subcategories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("subcategories")
        .select("id, name, slug, category_id")
        .order("sort_order");
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  const { data: products } = useQuery({
    queryKey: ["pagepicker-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, images")
        .eq("is_active", true)
        .order("name")
        .limit(200);
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  const q = search.toLowerCase().trim();

  const filteredPages = STATIC_PAGES.filter((p) =>
    p.label.toLowerCase().includes(q) || p.path.toLowerCase().includes(q)
  );

  const filteredCategories = (categories || []).filter((c) =>
    c.name.toLowerCase().includes(q)
  );

  const filteredProducts = (products || []).filter((p) =>
    p.name.toLowerCase().includes(q)
  );

  const pick = (path: string) => {
    onSelect(path);
    onOpenChange(false);
    setSearch("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[80vh] flex flex-col p-0">
        <DialogHeader className="px-4 pt-4 pb-2">
          <DialogTitle className="text-sm">Parcourir les pages</DialogTitle>
        </DialogHeader>

        {/* Search */}
        <div className="px-4 pb-2">
          <BaboomSearchBar
            value={search}
            onChange={setSearch}
            placeholder="Rechercher une page, catégorie ou produit..."
            autoFocus
          />
        </div>

        {/* Scrollable list */}
        <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-3">
          {/* Static pages */}
          {filteredPages.length > 0 && (
            <Section icon={<FileText size={14} />} title="Pages principales">
              {filteredPages.map((p) => (
                <PickerItem key={p.path} label={p.label} sub={p.path} onClick={() => pick(p.path)} />
              ))}
            </Section>
          )}

          {/* Categories */}
          {filteredCategories.length > 0 && (
            <Section icon={<Tag size={14} />} title="Catégories">
              {filteredCategories.map((c) => {
                const path = `/categories?cat=${c.slug}`;
                const subs = (subcategories || []).filter(
                  (s) => s.category_id === c.id && (!q || s.name.toLowerCase().includes(q))
                );
                return (
                  <div key={c.id}>
                    <PickerItem label={c.name} sub={path} onClick={() => pick(path)} />
                    {subs.map((s) => {
                      const subPath = `/categories?cat=${c.slug}&sub=${s.slug}`;
                      return (
                        <PickerItem key={s.id} label={s.name} sub={subPath} onClick={() => pick(subPath)} indent />
                      );
                    })}
                  </div>
                );
              })}
            </Section>
          )}

          {/* Products */}
          {q && filteredProducts.length > 0 && (
            <Section icon={<ShoppingBag size={14} />} title={`Produits (${filteredProducts.length})`}>
              {filteredProducts.slice(0, 30).map((p) => {
                const path = `/produit/${p.id}`;
                return (
                  <PickerItem
                    key={p.id}
                    label={p.name}
                    sub={path}
                    image={p.images?.[0]}
                    onClick={() => pick(path)}
                  />
                );
              })}
              {filteredProducts.length > 30 && (
                <p className="text-xs text-muted-foreground px-3 py-1">
                  +{filteredProducts.length - 30} autres produits...
                </p>
              )}
            </Section>
          )}

          {filteredPages.length === 0 && filteredCategories.length === 0 && filteredProducts.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-8">Aucun résultat</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* ── Sub-components ── */

const Section = ({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) => (
  <div>
    <div className="flex items-center gap-1.5 px-3 py-1.5">
      <span className="text-muted-foreground">{icon}</span>
      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">{title}</span>
    </div>
    <div className="space-y-0.5">{children}</div>
  </div>
);

const PickerItem = ({
  label,
  sub,
  image,
  indent,
  onClick,
}: {
  label: string;
  sub: string;
  image?: string | null;
  indent?: boolean;
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left hover:bg-muted/60 transition-colors ${indent ? "pl-8" : ""}`}
  >
    {image && (
      <img src={image} alt="" className="w-8 h-8 rounded object-cover shrink-0 bg-muted" />
    )}
    <div className="flex-1 min-w-0">
      <p className="text-sm font-medium text-foreground truncate">{label}</p>
      <p className="text-[11px] text-muted-foreground truncate">{sub}</p>
    </div>
    <ChevronRight size={14} className="text-muted-foreground shrink-0" />
  </button>
);

export default PagePicker;
