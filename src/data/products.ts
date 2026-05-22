export interface Product {
  id: string;
  name: string;
  price: number;
  categoryId: string;
  subcategoryId: string;
  description: string;
  image: string;
  stock: number;
  original_price?: number | null;
  sale_price?: number | null;
  discount_percent?: number | null;
  has_variants?: boolean;
  parcel_size?: string | null;
  favorites_count?: number | null;
  tags?: string[] | null;
}

// Mock products for demo
export const products: Product[] = [
  {
    id: "1",
    name: "Trousseau Naissance Complet",
    price: 50000,
    categoryId: "vetements",
    subcategoryId: "nouveau-ne",
    description: "Ensemble complet pour accueillir bébé : 6 bodys, 4 pyjamas, bonnets, chaussettes et bavoirs.",
    image: "https://images.unsplash.com/photo-1522771930-78848d9293e8?w=400&q=80",
    stock: 15,
  },
  {
    id: "2",
    name: "Kit Biberons Anti-Colique",
    price: 12500,
    categoryId: "alimentation",
    subcategoryId: "biberons",
    description: "Lot de 3 biberons anti-colique avec tétines débit lent pour nouveau-né.",
    image: "https://images.unsplash.com/photo-1584839404042-8bc31dd71c48?w=400&q=80",
    stock: 25,
  },
  {
    id: "3",
    name: "Couches Premium Taille 1",
    price: 8500,
    categoryId: "soins",
    subcategoryId: "couches",
    description: "Paquet de 60 couches ultra-absorbantes pour nouveau-né (2-5 kg).",
    image: "https://images.unsplash.com/photo-1590005354167-6da97870c757?w=400&q=80",
    stock: 50,
  },
  {
    id: "4",
    name: "Baignoire Pliable Bébé",
    price: 18000,
    categoryId: "bain",
    subcategoryId: "baignoires",
    description: "Baignoire ergonomique pliable avec support intégré et thermomètre.",
    image: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=400&q=80",
    stock: 8,
  },
  {
    id: "5",
    name: "Poussette Légère Pliable",
    price: 45000,
    categoryId: "promenade",
    subcategoryId: "poussettes",
    description: "Poussette ultra-légère, pliable en un geste. Idéale pour la ville.",
    image: "https://images.unsplash.com/photo-1586222515643-71e21df7cc52?w=400&q=80",
    stock: 5,
  },
  {
    id: "6",
    name: "Kit Soins Bébé 10 Pièces",
    price: 7500,
    categoryId: "soins",
    subcategoryId: "kits-soins",
    description: "Trousse complète : thermomètre, coupe-ongles, brosse, peigne et plus.",
    image: "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=400&q=80",
    stock: 30,
  },
  {
    id: "7",
    name: "Kangourou Porte-Bébé",
    price: 15000,
    categoryId: "promenade",
    subcategoryId: "portage",
    description: "Porte-bébé ergonomique 4 positions, de 0 à 18 mois.",
    image: "https://images.unsplash.com/photo-1492725764893-90b379c2b6e7?w=400&q=80",
    stock: 12,
  },
  {
    id: "8",
    name: "Peluche Doudou Éléphant",
    price: 5000,
    categoryId: "jeux",
    subcategoryId: "peluches",
    description: "Doudou tout doux en coton bio, parfait compagnon de bébé.",
    image: "https://images.unsplash.com/photo-1559715541-5daf8a0296d0?w=400&q=80",
    stock: 20,
  },
  {
    id: "9",
    name: "Matelas Berceau Premium",
    price: 22000,
    categoryId: "sommeil",
    subcategoryId: "couchage",
    description: "Matelas berceau hypoallergénique avec housse lavable.",
    image: "https://images.unsplash.com/photo-1555252333-9f8e92e65df9?w=400&q=80",
    stock: 10,
  },
  {
    id: "10",
    name: "Ceinture de Grossesse",
    price: 9500,
    categoryId: "maternite",
    subcategoryId: "grossesse",
    description: "Ceinture de soutien lombaire pour femme enceinte, ajustable.",
    image: "https://images.unsplash.com/photo-1493894473891-10fc1e5dbd22?w=400&q=80",
    stock: 15,
  },
  {
    id: "11",
    name: "Siège Auto Groupe 0+",
    price: 35000,
    categoryId: "promenade",
    subcategoryId: "auto-sieges",
    description: "Siège auto homologué pour bébé de 0 à 13 kg, installation facile.",
    image: "https://images.unsplash.com/photo-1596483776834-ff3b75b02e15?w=400&q=80",
    stock: 6,
  },
  {
    id: "12",
    name: "Lot 5 Bodys Coton",
    price: 12000,
    categoryId: "vetements",
    subcategoryId: "nourrisson",
    description: "5 bodys en coton doux, manches longues, motifs variés. 3-12 mois.",
    image: "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=400&q=80",
    stock: 35,
  },
];

export const formatPrice = (price: number): string => {
  return new Intl.NumberFormat("fr-FR").format(price) + " F CFA";
};
