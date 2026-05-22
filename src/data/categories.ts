export interface SubCategory {
  id: string;
  name: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  slug: string;
  subcategories: SubCategory[];
}

export const categories: Category[] = [
  {
    id: "alimentation",
    name: "Alimentation & Repas",
    icon: "🍼",
    slug: "alimentation",
    subcategories: [
      { id: "allaitement", name: "Allaitement" },
      { id: "biberons", name: "Biberons & Tétines" },
      { id: "preparation", name: "Préparation & Conservation" },
      { id: "repas", name: "Repas & Diversification" },
      { id: "bavoirs", name: "Bavoirs & Protection" },
    ],
  },
  {
    id: "bain",
    name: "Bain & Toilette",
    icon: "🛁",
    slug: "bain",
    subcategories: [
      { id: "baignoires", name: "Baignoires & Supports" },
      { id: "serviettes", name: "Serviettes & Capes" },
      { id: "accessoires-bain", name: "Accessoires de bain" },
      { id: "nettoyage", name: "Nettoyage biberons" },
    ],
  },
  {
    id: "soins",
    name: "Soins & Hygiène",
    icon: "🧴",
    slug: "soins",
    subcategories: [
      { id: "kits-soins", name: "Kits & Trousses de soins" },
      { id: "couches", name: "Couches & Change" },
      { id: "soins-change", name: "Soins du change" },
      { id: "soins-corps", name: "Soins du corps" },
      { id: "soins-specifiques", name: "Soins spécifiques" },
    ],
  },
  {
    id: "sommeil",
    name: "Sommeil & Chambre",
    icon: "🌙",
    slug: "sommeil",
    subcategories: [
      { id: "couchage", name: "Couchage" },
      { id: "literie", name: "Literie" },
      { id: "ambiance", name: "Ambiance & Confort" },
      { id: "surveillance", name: "Surveillance" },
      { id: "protection-sommeil", name: "Protection" },
    ],
  },
  {
    id: "promenade",
    name: "Promenade & Déplacement",
    icon: "🚗",
    slug: "promenade",
    subcategories: [
      { id: "poussettes", name: "Poussettes & Accessoires" },
      { id: "portage", name: "Portage" },
      { id: "auto-sieges", name: "Auto & Sièges" },
    ],
  },
  {
    id: "vetements",
    name: "Vêtements & Accessoires",
    icon: "👕",
    slug: "vetements",
    subcategories: [
      { id: "nouveau-ne", name: "Nouveau-né (0-3 mois)" },
      { id: "nourrisson", name: "Nourrisson (3-12 mois)" },
      { id: "tout-petit", name: "Tout-petit (12-36 mois)" },
      { id: "chaussures", name: "Chaussures" },
      { id: "accessoires-mode", name: "Accessoires" },
    ],
  },
  {
    id: "jeux",
    name: "Jeux & Éveil",
    icon: "🧸",
    slug: "jeux",
    subcategories: [
      { id: "eveil", name: "Éveil sensoriel" },
      { id: "dentition", name: "Jouets de dentition" },
      { id: "musicaux", name: "Jouets musicaux & lumineux" },
      { id: "educatifs", name: "Jouets éducatifs" },
      { id: "peluches", name: "Peluches & Doudous" },
    ],
  },
  {
    id: "mobilier",
    name: "Mobilier & Rangement",
    icon: "🏠",
    slug: "mobilier",
    subcategories: [
      { id: "mobilier-chambre", name: "Mobilier" },
      { id: "rangement", name: "Rangement" },
      { id: "chaises", name: "Chaises & Assises" },
    ],
  },
  {
    id: "securite",
    name: "Sécurité",
    icon: "🔒",
    slug: "securite",
    subcategories: [
      { id: "protection-maison", name: "Protection maison" },
      { id: "securite-deplacement", name: "Sécurité déplacement" },
      { id: "surveillance-securite", name: "Surveillance" },
    ],
  },
  {
    id: "maternite",
    name: "Maternité & Maman",
    icon: "🤰",
    slug: "maternite",
    subcategories: [
      { id: "grossesse", name: "Grossesse" },
      { id: "post-partum", name: "Post-partum" },
      { id: "allaitement-maman", name: "Allaitement" },
      { id: "bien-etre", name: "Bien-être maman" },
    ],
  },
];
