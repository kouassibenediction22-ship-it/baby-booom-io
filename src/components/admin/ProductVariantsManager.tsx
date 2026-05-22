import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { Upload, X, ChevronDown, Plus, Minus, Check, Image as ImageIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const SIZE_OPTIONS = ["XS", "S", "M", "L", "XL", "XXL"];
const AGE_OPTIONS = [
  "Nouveau-né", "0-3 mois", "3-6 mois", "6-12 mois",
  "1 an", "2 ans", "3 ans", "4 ans", "5 ans", "6 ans",
  "7 ans", "8 ans", "9 ans", "10 ans", "11 ans", "12 ans",
];
const GENDER_OPTIONS = ["Fille", "Garçon", "Mixte"];
const COLOR_OPTIONS: { name: string; hex: string }[] = [
  { name: "Blanc", hex: "#FFFFFF" },
  { name: "Noir", hex: "#000000" },
  { name: "Rouge", hex: "#E53935" },
  { name: "Rose", hex: "#F48FB1" },
  { name: "Bleu", hex: "#1E88E5" },
  { name: "Bleu ciel", hex: "#81D4FA" },
  { name: "Vert", hex: "#43A047" },
  { name: "Jaune", hex: "#FDD835" },
  { name: "Orange", hex: "#FB8C00" },
  { name: "Violet", hex: "#8E24AA" },
  { name: "Marron", hex: "#6D4C41" },
  { name: "Gris", hex: "#9E9E9E" },
  { name: "Beige", hex: "#D7CCC8" },
  { name: "Multicolore", hex: "#cccccc" },
];

const NO_IMAGE_KEY = "__no_image__";

/* ── Quantity stepper (− n +) ── */
const StockStepper = ({
  value,
  onChange,
  ariaLabel,
}: {
  value: number;
  onChange: (next: number) => void;
  ariaLabel?: string;
}) => {
  const dec = () => onChange(Math.max(0, value - 1));
  const inc = () => onChange(value + 1);
  return (
    <div
      className="flex items-center gap-2 select-none"
      role="group"
      aria-label={ariaLabel || "Stepper de stock"}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={dec}
        aria-label="Diminuer le stock"
        tabIndex={0}
        className="w-10 h-10 rounded-lg bg-muted text-foreground flex items-center justify-center active:scale-95 transition-transform hover:bg-muted/80 focus:outline-none focus:ring-2 focus:ring-primary/40"
      >
        <Minus size={16} strokeWidth={2.5} />
      </button>
      <span
        className="min-w-[32px] text-center text-[15px] font-semibold text-foreground tabular-nums"
        aria-live="polite"
        aria-atomic="true"
      >
        {value}
      </span>
      <button
        type="button"
        onClick={inc}
        aria-label="Augmenter le stock"
        tabIndex={0}
        className="w-10 h-10 rounded-lg bg-muted text-foreground flex items-center justify-center active:scale-95 transition-transform hover:bg-muted/80 focus:outline-none focus:ring-2 focus:ring-primary/40"
      >
        <Plus size={16} strokeWidth={2.5} />
      </button>
    </div>
  );
};

export interface VariantRow {
  id?: string;
  size?: string | null;
  age?: string | null;
  color?: string | null;
  color_hex?: string | null;
  gender?: string | null;
  stock_quantity: number;
  price_override: number | null;
  sale_price_override: number | null;
  sku?: string | null;
  is_available: boolean;
  image_url?: string | null;
}

interface Props {
  variants: VariantRow[];
  onChange: (variants: VariantRow[]) => void;
  productId?: string;
}

/* ── Reusable multi-select dropdown with per-option stepper ── */
const MultiSelect = ({
  label,
  placeholder,
  options,
  selected,
  onToggle,
  stockByValue,
  onStockChange,
}: {
  label: string;
  placeholder: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  stockByValue?: Record<string, number>;
  onStockChange?: (value: string, next: number) => void;
}) => {
  const [open, setOpen] = useState(false);
  const inputClass = "w-full border border-border rounded-xl px-4 text-[15px] text-foreground bg-white focus:outline-none focus:border-primary transition-colors min-h-[56px] h-[56px] flex items-center";

  return (
    <div className="relative w-full min-w-0 h-[56px]">
      <div
        onClick={() => setOpen(!open)}
        className={inputClass + " justify-between gap-2 cursor-pointer overflow-hidden"}
      >
        <span className={`truncate whitespace-nowrap min-w-0 flex-1 ${selected.length > 0 ? "text-foreground" : "text-muted-foreground"}`}>
          {selected.length > 0 ? `${label} : ${selected.join(", ")}` : placeholder}
        </span>
        <ChevronDown size={20} className={`flex-shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </div>
      {open && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1 w-full max-w-full box-border bg-white border border-border rounded-xl shadow-lg overflow-hidden max-h-[320px] overflow-y-auto animate-in fade-in duration-150">
          {options.map((opt) => {
            const isSel = selected.includes(opt);
            return (
              <div
                key={opt}
                className={`w-full px-4 py-2.5 text-[15px] grid grid-cols-[20px_1fr_auto] items-center gap-3 transition-colors border-b border-border/40 last:border-0 ${
                  isSel ? "bg-primary/10 text-primary font-semibold" : "text-foreground hover:bg-muted/50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggle(opt)}
                  className={`w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-colors ${
                    isSel ? "bg-primary border-primary text-primary-foreground" : "border-border bg-white"
                  }`}
                  aria-label={isSel ? `Désélectionner ${opt}` : `Sélectionner ${opt}`}
                >
                  {isSel && <Check size={14} strokeWidth={3} />}
                </button>
                <button type="button" onClick={() => onToggle(opt)} className="text-left truncate">
                  {opt}
                </button>
                {onStockChange && (
                  <div onClick={(e) => e.stopPropagation()} className="justify-self-end pl-2">
                    <StockStepper
                      ariaLabel={`Stock pour ${opt}`}
                      value={stockByValue?.[opt] ?? 0}
                      onChange={(n) => {
                        if (!isSel && n > 0) onToggle(opt);
                        onStockChange(opt, n);
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ── Color multi-select with swatches + per-option stepper ── */
const ColorMultiSelect = ({
  selected,
  onToggle,
  stockByValue,
  onStockChange,
}: {
  selected: string[];
  onToggle: (color: { name: string; hex: string }) => void;
  stockByValue?: Record<string, number>;
  onStockChange?: (value: string, next: number) => void;
}) => {
  const [open, setOpen] = useState(false);
  const inputClass = "w-full border border-border rounded-xl px-4 text-[15px] text-foreground bg-white focus:outline-none focus:border-primary transition-colors min-h-[56px] h-[56px] flex items-center";

  return (
    <div className="relative w-full min-w-0 h-[56px]">
      <div
        onClick={() => setOpen(!open)}
        className={inputClass + " justify-between gap-2 cursor-pointer overflow-hidden"}
      >
        <span className={`truncate whitespace-nowrap min-w-0 flex-1 ${selected.length > 0 ? "text-foreground" : "text-muted-foreground"}`}>
          {selected.length > 0 ? `Couleurs : ${selected.join(", ")}` : "Variante Couleur"}
        </span>
        <ChevronDown size={20} className={`flex-shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </div>
      {open && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1 w-full max-w-full box-border bg-white border border-border rounded-xl shadow-lg overflow-hidden max-h-[320px] overflow-y-auto animate-in fade-in duration-150">
          {COLOR_OPTIONS.map((c) => {
            const isSel = selected.includes(c.name);
            return (
              <div
                key={c.name}
                className={`w-full px-4 py-2.5 text-[15px] grid grid-cols-[20px_24px_1fr_auto] items-center gap-3 transition-colors border-b border-border/40 last:border-0 ${
                  isSel ? "bg-primary/10 text-primary font-semibold" : "text-foreground hover:bg-muted/50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggle(c)}
                  className={`w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-colors ${
                    isSel ? "bg-primary border-primary text-primary-foreground" : "border-border bg-white"
                  }`}
                  aria-label={isSel ? `Désélectionner ${c.name}` : `Sélectionner ${c.name}`}
                >
                  {isSel && <Check size={14} strokeWidth={3} />}
                </button>
                <span className="w-6 h-6 rounded-full border border-border flex-shrink-0" style={{ backgroundColor: c.hex }} />
                <button type="button" onClick={() => onToggle(c)} className="text-left truncate">
                  {c.name}
                </button>
                {onStockChange && (
                  <div onClick={(e) => e.stopPropagation()} className="justify-self-end pl-2">
                    <StockStepper
                      ariaLabel={`Stock pour ${c.name}`}
                      value={stockByValue?.[c.name] ?? 0}
                      onChange={(n) => {
                        if (!isSel && n > 0) onToggle(c);
                        onStockChange(c.name, n);
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ── Per-image configuration type ── */
type PerImageConfig = {
  sizes: string[];
  ages: string[];
  genders: string[];
  colors: { name: string; hex: string }[];
  stockBySize: Record<string, number>;
  stockByAge: Record<string, number>;
  stockByGender: Record<string, number>;
  stockByColor: Record<string, number>;
};

const emptyConfig = (): PerImageConfig => ({
  sizes: [],
  ages: [],
  genders: [],
  colors: [],
  stockBySize: {},
  stockByAge: {},
  stockByGender: {},
  stockByColor: {},
});

/* ── Per-image variant editor card ── */
const ImageVariantEditor = ({
  imageUrl,
  config,
  onConfigChange,
  onRemoveImage,
  index,
}: {
  imageUrl: string | null;
  config: PerImageConfig;
  onConfigChange: (next: PerImageConfig) => void;
  onRemoveImage?: () => void;
  index: number;
}) => {
  const update = (patch: Partial<PerImageConfig>) => onConfigChange({ ...config, ...patch });

  const toggleSize = (s: string) =>
    update({ sizes: config.sizes.includes(s) ? config.sizes.filter((x) => x !== s) : [...config.sizes, s] });
  const toggleAge = (a: string) =>
    update({ ages: config.ages.includes(a) ? config.ages.filter((x) => x !== a) : [...config.ages, a] });
  const toggleGender = (g: string) =>
    update({ genders: config.genders.includes(g) ? config.genders.filter((x) => x !== g) : [...config.genders, g] });
  const toggleColor = (c: { name: string; hex: string }) =>
    update({
      colors: config.colors.find((x) => x.name === c.name)
        ? config.colors.filter((x) => x.name !== c.name)
        : [...config.colors, c],
    });

  return (
    <div className="border-0 rounded-none bg-transparent p-0 space-y-4 shadow-none w-full">
      {/* Header label only — selected photo is shown in the thumbnail strip above */}
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-foreground truncate">
            {imageUrl ? `Options de la Photo ${index + 1}` : "Options (sans photo)"}
          </p>
          <p className="text-[12px] text-muted-foreground">
            Configurez tailles, âges, sexes et couleurs propres à cette photo.
          </p>
        </div>
      </div>

      {/* Selectors specific to this image — uniform responsive grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full">
        <MultiSelect
          label="Tailles"
          placeholder="Tailles"
          options={SIZE_OPTIONS}
          selected={config.sizes}
          onToggle={toggleSize}
          stockByValue={config.stockBySize}
          onStockChange={(v, n) => update({ stockBySize: { ...config.stockBySize, [v]: n } })}
        />
        <MultiSelect
          label="Âges"
          placeholder="Âges"
          options={AGE_OPTIONS}
          selected={config.ages}
          onToggle={toggleAge}
          stockByValue={config.stockByAge}
          onStockChange={(v, n) => update({ stockByAge: { ...config.stockByAge, [v]: n } })}
        />
        <MultiSelect
          label="Sexes"
          placeholder="Sexe"
          options={GENDER_OPTIONS}
          selected={config.genders}
          onToggle={toggleGender}
          stockByValue={config.stockByGender}
          onStockChange={(v, n) => update({ stockByGender: { ...config.stockByGender, [v]: n } })}
        />
        <ColorMultiSelect
          selected={config.colors.map((c) => c.name)}
          onToggle={toggleColor}
          stockByValue={config.stockByColor}
          onStockChange={(v, n) => update({ stockByColor: { ...config.stockByColor, [v]: n } })}
        />
      </div>
    </div>
  );
};

const ProductVariantsManager = ({ variants, onChange, productId }: Props) => {
  const [showOptions, setShowOptions] = useState(false);
  const [variantImages, setVariantImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [savingStock, setSavingStock] = useState(false);
  const [dirtyStock, setDirtyStock] = useState(false);
  const [configByImage, setConfigByImage] = useState<Record<string, PerImageConfig>>({});
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const imageKey = (url: string | null) => url ?? NO_IMAGE_KEY;

  const comboKey = (img: string | null, sz: string | null, age: string | null, gender: string | null, col: string | null) =>
    `${img ?? ""}|${sz ?? ""}|${age ?? ""}|${gender ?? ""}|${col ?? ""}`;

  /* Hydrate from existing variants — group by image */
  useEffect(() => {
    if (variants.length > 0 && !hydrated) {
      const images = Array.from(new Set(variants.map((v) => v.image_url).filter(Boolean) as string[]));
      const cfg: Record<string, PerImageConfig> = {};

      // Bucket variants by image (or NO_IMAGE_KEY if none)
      const buckets = new Map<string, VariantRow[]>();
      variants.forEach((v) => {
        const k = imageKey(v.image_url || null);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k)!.push(v);
      });

      buckets.forEach((rows, key) => {
        const c = emptyConfig();
        rows.forEach((v) => {
          if (v.size && !c.sizes.includes(v.size)) c.sizes.push(v.size);
          const ageValue = v.age || (v.gender && !GENDER_OPTIONS.includes(v.gender) ? v.gender : null);
          const genderValue = v.gender && GENDER_OPTIONS.includes(v.gender) ? v.gender : null;
          if (ageValue && !c.ages.includes(ageValue)) c.ages.push(ageValue);
          if (genderValue && !c.genders.includes(genderValue)) c.genders.push(genderValue);
          const q = v.stock_quantity ?? 0;
          if (v.size) c.stockBySize[v.size] = Math.max(c.stockBySize[v.size] ?? 0, q);
          if (ageValue) c.stockByAge[ageValue] = Math.max(c.stockByAge[ageValue] ?? 0, q);
          if (genderValue) c.stockByGender[genderValue] = Math.max(c.stockByGender[genderValue] ?? 0, q);
          if (v.color) {
            c.stockByColor[v.color] = Math.max(c.stockByColor[v.color] ?? 0, q);
          }
          if (v.color && !c.colors.find((x) => x.name === v.color)) {
            c.colors.push({ name: v.color, hex: v.color_hex || "#cccccc" });
          }
        });
        cfg[key] = c;
      });

      setVariantImages(images);
      setConfigByImage(cfg);
      if (images.length > 0 || buckets.size > 0) setShowOptions(true);
      if (images.length > 0) setSelectedImage(images[0]);
      setHydrated(true);
    } else if (variants.length === 0 && !hydrated) {
      setHydrated(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variants]);

  /* Build variant rows : per-image cartesian product */
  const generated = useMemo<VariantRow[]>(() => {
    const keys = variantImages.length > 0 ? variantImages.map((u) => u) : [];
    if (keys.length === 0) {
      // Fallback : if config exists under NO_IMAGE_KEY, build with image_url=null
      const c = configByImage[NO_IMAGE_KEY];
      if (!c) return [];
      return buildRowsForImage(null, c, variants);
    }
    const out: VariantRow[] = [];
    keys.forEach((url) => {
      const c = configByImage[imageKey(url)];
      if (!c) return;
      out.push(...buildRowsForImage(url, c, variants));
    });
    return out;
  }, [variantImages, configByImage, variants]);

  /* Sync to parent */
  useEffect(() => {
    if (!hydrated) return;
    if (!showOptions && generated.length === 0) return;
    onChange(generated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generated, hydrated, showOptions]);

  /* Persist to DB (delta diff) */
  const lastSavedRef = useRef<Map<string, string>>(new Map());
  const lastSavedTotalRef = useRef<number | null>(null);
  const lastSavedHasVariantsRef = useRef<boolean | null>(null);

  const persistStock = useCallback(async () => {
    if (!productId) return;
    setSavingStock(true);
    try {
      const seen = new Set<string>();
      const rows = generated
        .filter((r) => {
          const k = comboKey(r.image_url || null, r.size || null, r.age || null, r.gender || null, r.color || null);
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        })
        .map((v) => ({
          id: v.id,
          product_id: productId,
          size: v.size || null,
          age: v.age || null,
          color: v.color || null,
          color_hex: v.color_hex || null,
          gender: v.gender || null,
          stock_quantity: v.stock_quantity,
          price_override: v.price_override,
          sale_price_override: v.sale_price_override,
          sku: v.sku || null,
          is_available: v.is_available,
          image_url: v.image_url || null,
        }));

      const fingerprint = (r: typeof rows[number]) =>
        JSON.stringify({
          s: r.size, ag: r.age, c: r.color, ch: r.color_hex, g: r.gender, q: r.stock_quantity,
          po: r.price_override, spo: r.sale_price_override, sk: r.sku, a: r.is_available, i: r.image_url,
        });

      const currentByKey = new Map<string, string>();
      const rowByKey = new Map<string, typeof rows[number]>();
      rows.forEach((r) => {
        const k = comboKey(r.image_url, r.size, r.age, r.gender, r.color);
        currentByKey.set(k, fingerprint(r));
        rowByKey.set(k, r);
      });

      const lastSaved = lastSavedRef.current;
      const isFirstSave = lastSaved.size === 0;

      const changedKeys: string[] = [];
      const newKeysList: string[] = [];
      currentByKey.forEach((fp, k) => {
        const prev = lastSaved.get(k);
        if (prev === undefined) newKeysList.push(k);
        else if (prev !== fp) changedKeys.push(k);
      });
      const removedKeys: string[] = [];
      lastSaved.forEach((_fp, k) => {
        if (!currentByKey.has(k)) removedKeys.push(k);
      });

      const totalStock = rows.reduce((s, r) => s + (r.stock_quantity || 0), 0);
      const hasVariantsNow = rows.length > 0;
      const productChanged =
        lastSavedTotalRef.current !== totalStock ||
        lastSavedHasVariantsRef.current !== hasVariantsNow;

      if (
        !isFirstSave &&
        changedKeys.length === 0 &&
        newKeysList.length === 0 &&
        removedKeys.length === 0 &&
        !productChanged
      ) {
        setDirtyStock(false);
        return;
      }

      let existingByKey = new Map<string, string>();
      if (isFirstSave || newKeysList.length > 0 || removedKeys.length > 0) {
        const { data: existing, error: fetchErr } = await supabase
          .from("product_variants")
          .select("id, size, age, color, gender, image_url")
          .eq("product_id", productId);
        if (fetchErr) throw fetchErr;
        (existing || []).forEach((e: any) => {
          existingByKey.set(comboKey(e.image_url, e.size, e.age, e.gender, e.color), e.id);
        });
      }

      if (removedKeys.length > 0) {
        const idsToDelete = removedKeys
          .map((k) => existingByKey.get(k))
          .filter((id): id is string => !!id);
        if (idsToDelete.length > 0) {
          const { error: delErr } = await supabase.from("product_variants").delete().in("id", idsToDelete);
          if (delErr) throw delErr;
        }
      }

      const keysToUpdate = isFirstSave
        ? Array.from(currentByKey.keys()).filter((k) => existingByKey.has(k))
        : changedKeys;
      const toUpdate = keysToUpdate
        .map((k) => {
          const r = rowByKey.get(k)!;
          const id = existingByKey.get(k) ?? r.id;
          return id ? { ...r, id } : null;
        })
        .filter((x): x is NonNullable<typeof x> => !!x);

      const insertKeys = isFirstSave
        ? Array.from(currentByKey.keys()).filter((k) => !existingByKey.has(k))
        : newKeysList.filter((k) => !existingByKey.has(k));
      const toInsert = insertKeys.map((k) => {
        const { id: _omit, ...rest } = rowByKey.get(k)!;
        return rest;
      });
      const reuseAsUpdate = isFirstSave
        ? []
        : newKeysList
            .filter((k) => existingByKey.has(k))
            .map((k) => ({ ...rowByKey.get(k)!, id: existingByKey.get(k)! }));

      const allUpdates = [...toUpdate, ...reuseAsUpdate];
      if (allUpdates.length > 0) {
        const { error: upErr } = await supabase
          .from("product_variants")
          .upsert(allUpdates, { onConflict: "id" });
        if (upErr) throw upErr;
      }
      if (toInsert.length > 0) {
        const { error: insErr } = await supabase.from("product_variants").insert(toInsert);
        if (insErr) throw insErr;
      }

      if (productChanged) {
        await supabase
          .from("products")
          .update({ stock: totalStock, has_variants: hasVariantsNow })
          .eq("id", productId);
        lastSavedTotalRef.current = totalStock;
        lastSavedHasVariantsRef.current = hasVariantsNow;
      }

      lastSavedRef.current = currentByKey;
      setDirtyStock(false);
    } catch (e: any) {
      toast.error(e?.message || "Erreur lors de l'enregistrement");
    } finally {
      setSavingStock(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, generated]);

  /* Auto-save (600ms debounced) */
  useEffect(() => {
    if (!hydrated || !productId || !dirtyStock) return;
    const t = setTimeout(() => persistStock(), 600);
    return () => clearTimeout(t);
  }, [dirtyStock, configByImage, hydrated, productId, persistStock]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);

    const newImages: string[] = [];
    for (const file of Array.from(files)) {
      const ext = file.name.split(".").pop();
      const path = `variants/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from("product-images").upload(path, file);
      if (error) {
        toast.error(`Erreur upload: ${file.name}`);
        continue;
      }
      const { data } = supabase.storage.from("product-images").getPublicUrl(path);
      newImages.push(data.publicUrl);
    }

    setVariantImages((prev) => [...prev, ...newImages]);
    // Initialize empty config for each new image
    setConfigByImage((prev) => {
      const next = { ...prev };
      newImages.forEach((url) => {
        if (!next[url]) next[url] = emptyConfig();
      });
      return next;
    });
    // Select the first newly uploaded photo if nothing selected yet
    setSelectedImage((cur) => cur ?? newImages[0] ?? null);
    setUploading(false);
    e.target.value = "";
  };

  const removeImage = (index: number) => {
    const url = variantImages[index];
    setVariantImages((prev) => prev.filter((_, i) => i !== index));
    setConfigByImage((prev) => {
      const next = { ...prev };
      delete next[url];
      return next;
    });
    setSelectedImage((cur) => {
      if (cur !== url) return cur;
      const remaining = variantImages.filter((_, i) => i !== index);
      return remaining[0] ?? null;
    });
    setDirtyStock(true);
  };

  const updateImageConfig = (url: string | null, next: PerImageConfig) => {
    setConfigByImage((prev) => ({ ...prev, [imageKey(url)]: next }));
    setDirtyStock(true);
  };

  const inputClass = "w-full border border-border rounded-xl px-4 text-[15px] text-foreground bg-white focus:outline-none focus:border-primary transition-colors min-h-[56px] h-[56px] flex items-center";

  const totalCombinations = generated.length;

  return (
    <div className="space-y-4">
      {/* Main Variante toggle */}
      <div
        className={inputClass + " flex items-center justify-between cursor-pointer"}
        onClick={() => setShowOptions(!showOptions)}
      >
        <span className={`truncate whitespace-nowrap min-w-0 flex-1 ${showOptions ? "text-foreground font-medium" : "text-muted-foreground"}`}>
          {showOptions
            ? totalCombinations > 0
              ? `${totalCombinations} variante${totalCombinations > 1 ? "s" : ""} configurée${totalCombinations > 1 ? "s" : ""}`
              : "Configurer les variantes par photo"
            : "Variantes par photo (taille, âge, sexe, couleur)"}
        </span>
        <ChevronDown size={20} className={`flex-shrink-0 text-muted-foreground transition-transform ${showOptions ? "rotate-180" : ""}`} />
      </div>

      {showOptions && (
        <div className="space-y-4 animate-in slide-in-from-top-2 duration-200">
          {/* Upload images */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className={inputClass + " cursor-pointer flex items-center justify-between"}
          >
            <span className="text-muted-foreground flex items-center gap-2">
              <Upload size={18} />
              {uploading ? "Téléchargement..." : "Télécharger photos de variantes"}
            </span>
            <Plus size={18} className="text-muted-foreground" />
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleImageUpload}
          />

          {/* Thumbnail strip — tap a photo to edit its options below */}
          {variantImages.length > 0 && (
            <div className="space-y-2">
              <p className="text-[13px] text-muted-foreground">
                Appuyez sur une photo pour configurer ses variantes (taille, âge, sexe, couleur).
              </p>
              <div className="flex flex-wrap gap-3">
                {variantImages.map((url, idx) => {
                  const isSelected = selectedImage === url;
                  const cfg = configByImage[url];
                  const hasOptions =
                    !!cfg &&
                    (cfg.sizes.length > 0 || cfg.ages.length > 0 || cfg.genders.length > 0 || cfg.colors.length > 0);
                  return (
                    <div key={url} className="relative">
                      <button
                        type="button"
                        onClick={() => setSelectedImage(url)}
                        aria-label={`Sélectionner la photo ${idx + 1}`}
                        aria-pressed={isSelected}
                        className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 transition-all focus:outline-none focus:ring-2 focus:ring-primary/40 ${
                          isSelected
                            ? "border-primary ring-2 ring-primary/30 scale-105 shadow-md"
                            : "border-border hover:border-primary/60 hover:scale-[1.03]"
                        }`}
                      >
                        <img src={url} alt={`Variante ${idx + 1}`} className="w-full h-full object-cover" />
                        {isSelected && (
                          <span className="absolute bottom-0 inset-x-0 bg-primary text-primary-foreground text-[10px] font-semibold py-0.5 text-center">
                            Sélectionnée
                          </span>
                        )}
                        {hasOptions && !isSelected && (
                          <span className="absolute top-1 left-1 w-4 h-4 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                            <Check size={10} strokeWidth={3} />
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeImage(idx)}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-white flex items-center justify-center shadow z-10"
                        aria-label={`Supprimer la photo ${idx + 1}`}
                      >
                        <X size={11} strokeWidth={3} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Single editor for the currently selected photo (or fallback no-image) */}
          {variantImages.length > 0 ? (
            selectedImage && (
              <ImageVariantEditor
                key={selectedImage}
                imageUrl={selectedImage}
                index={variantImages.indexOf(selectedImage)}
                config={configByImage[selectedImage] ?? emptyConfig()}
                onConfigChange={(next) => updateImageConfig(selectedImage, next)}
              />
            )
          ) : (
            <ImageVariantEditor
              imageUrl={null}
              index={0}
              config={configByImage[NO_IMAGE_KEY] ?? emptyConfig()}
              onConfigChange={(next) => updateImageConfig(null, next)}
            />
          )}

          {/* Summary chip */}
          {totalCombinations > 0 && (
            <div className="bg-primary/5 border border-primary/20 rounded-xl px-4 py-3 text-[14px] text-foreground">
              <p className="font-semibold text-primary mb-1">
                ✓ {totalCombinations} combinaison{totalCombinations > 1 ? "s" : ""} générée{totalCombinations > 1 ? "s" : ""}
              </p>
              <p className="text-[13px] text-muted-foreground leading-relaxed">
                Chaque photo a ses propres options indépendantes.
              </p>
            </div>
          )}

          {/* Auto-save status */}
          {productId && totalCombinations > 0 && (
            <p className="text-[12px] text-muted-foreground text-right">
              {savingStock
                ? "Enregistrement automatique…"
                : dirtyStock
                ? "Modifications en attente…"
                : "✓ Stock enregistré automatiquement"}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

/* Build rows for one image based on its config */
function buildRowsForImage(
  imageUrl: string | null,
  c: PerImageConfig,
  existing: VariantRow[],
): VariantRow[] {
  const szs: (string | null)[] = c.sizes.length > 0 ? c.sizes : [null];
  const ages: (string | null)[] = c.ages.length > 0 ? c.ages : [null];
  const genders: (string | null)[] = c.genders.length > 0 ? c.genders : [null];
  const cols: ({ name: string; hex: string } | null)[] = c.colors.length > 0 ? c.colors : [null];

  if (c.sizes.length === 0 && c.ages.length === 0 && c.genders.length === 0 && c.colors.length === 0) {
    if (!imageUrl) return [];
    const prev = existing.find((v) => (v.image_url || null) === imageUrl && !v.size && !v.age && !v.gender && !v.color);
    return [{
      id: prev?.id,
      size: null,
      age: null,
      color: null,
      color_hex: null,
      gender: null,
      stock_quantity: prev?.stock_quantity ?? 0,
      price_override: prev?.price_override ?? null,
      sale_price_override: prev?.sale_price_override ?? null,
      sku: prev?.sku ?? null,
      is_available: prev?.is_available ?? true,
      image_url: imageUrl,
    }];
  }

  const rows: VariantRow[] = [];
  for (const sz of szs) {
    for (const age of ages) {
      for (const gender of genders) {
        for (const col of cols) {
        const prev = existing.find(
          (v) =>
            (v.image_url || null) === imageUrl &&
            (v.size || null) === sz &&
            ((v.age || null) === age || (!v.age && !gender && (v.gender || null) === age)) &&
            (v.gender || null) === gender &&
            (v.color || null) === (col?.name || null),
        );
        const candidates: number[] = [];
        if (sz && c.stockBySize[sz] !== undefined) candidates.push(c.stockBySize[sz]);
        if (age && c.stockByAge[age] !== undefined) candidates.push(c.stockByAge[age]);
        if (gender && c.stockByGender[gender] !== undefined) candidates.push(c.stockByGender[gender]);
        if (col?.name && c.stockByColor[col.name] !== undefined) candidates.push(c.stockByColor[col.name]);
        const computedStock = candidates.length > 0 ? Math.min(...candidates) : (prev?.stock_quantity ?? 0);
        rows.push({
          id: prev?.id,
          size: sz,
          age,
          color: col?.name || null,
          color_hex: col?.hex || null,
          gender,
          stock_quantity: computedStock,
          price_override: prev?.price_override ?? null,
          sale_price_override: prev?.sale_price_override ?? null,
          sku: prev?.sku ?? null,
          is_available: prev?.is_available ?? true,
          image_url: imageUrl,
        });
        }
      }
    }
  }
  return rows;
}

export default ProductVariantsManager;
