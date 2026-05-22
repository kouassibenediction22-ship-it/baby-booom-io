import feeding from "@/assets/subcat/feeding.jpg";
import bath from "@/assets/subcat/bath.jpg";
import care from "@/assets/subcat/care.jpg";
import sleep from "@/assets/subcat/sleep.jpg";
import stroll from "@/assets/subcat/stroll.jpg";
import clothes from "@/assets/subcat/clothes.jpg";
import furniture from "@/assets/subcat/furniture.jpg";
import diapers from "@/assets/subcat/diapers.jpg";

const POOL = [feeding, bath, care, sleep, stroll, clothes, furniture, diapers];

// Slug → image mapping. Falls back to hash-based pool selection
// so all sub-categories get a coherent photographic visual.
const KEYMAP: Record<string, string> = {
  alimentation: feeding, biberons: feeding, tetines: feeding,
  bain: bath, baignoires: bath, "sorties-de-bain": bath, "seche-linge": bath,
  soins: care, "soins-corps": care, cosmetiques: care,
  sommeil: sleep, literie: sleep, "draps-couvertures": sleep, "lits-parapluies": sleep,
  promenade: stroll, "sacs-a-langer": stroll, portage: stroll,
  vetements: clothes, "nouveau-ne": clothes, bonnets: clothes, chaussons: clothes, grenouilleres: clothes,
  mobilier: furniture, "mobilier-chambre": furniture, commodes: furniture,
  couches: diapers,
};

const hashIndex = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h) % POOL.length;
};

export const getSubcategoryImage = (slug: string, override?: string | null): string => {
  if (override) return override;
  if (!slug) return POOL[0];
  const key = slug.toLowerCase();
  if (KEYMAP[key]) return KEYMAP[key];
  for (const k of Object.keys(KEYMAP)) {
    if (key.includes(k) || k.includes(key)) return KEYMAP[k];
  }
  return POOL[hashIndex(key)];
};
