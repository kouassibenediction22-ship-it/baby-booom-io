/**
 * Helpers livraison gratuite.
 *
 * Règle métier :
 * - Un produit "livraison gratuite" porte le tag `livraison_gratuite`
 *   (section produit créée côté admin, slug aligné sur `vente_flash`, etc.).
 * - Les zones éligibles à la gratuité sont Abidjan (toutes communes),
 *   Grand-Bassam et Bingerville.
 */

export const FREE_DELIVERY_TAG = "livraison_gratuite";

/** Communes hors-Abidjan considérées comme "Grand Abidjan" pour la promo gratuite. */
const FREE_DELIVERY_EXTRA_COMMUNES = ["bingerville", "grand-bassam", "grand bassam", "bassam"];

/** Toutes les communes du Grand-Abidjan (cart selector) sont éligibles ; on
 *  conserve quand même la liste explicite pour les zones hors Abidjan. */
const ABIDJAN_COMMUNES = [
  "abobo", "adjame", "anyama", "attecoube", "cocody", "koumassi",
  "marcory", "plateau", "port-bouet", "port bouet", "treichville", "yopougon",
  "songon",
];

const normalize = (value?: string | null) =>
  (value || "")
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Le produit (ou la donnée brute Supabase) est-il taggué "livraison gratuite" ? */
export const hasFreeDeliveryTag = (product: any): boolean => {
  const tags: string[] = product?.tags ?? [];
  return Array.isArray(tags) && tags.includes(FREE_DELIVERY_TAG);
};

/** La commune sélectionnée par l'utilisateur est-elle dans la zone gratuite ? */
export const isFreeDeliveryCommune = (commune?: string | null): boolean => {
  const n = normalize(commune);
  if (!n) return false;
  if (ABIDJAN_COMMUNES.includes(n)) return true;
  return FREE_DELIVERY_EXTRA_COMMUNES.includes(n);
};

/** Tous les articles du panier ont-ils le tag livraison gratuite ? */
export const cartIsAllFreeDelivery = (items: Array<{ product?: any }>): boolean => {
  if (!items || items.length === 0) return false;
  return items.every((i) => hasFreeDeliveryTag(i.product));
};

/**
 * Règle métier (mise à jour) :
 * Si AU MOINS un article du panier est taggué "livraison gratuite" ET que
 * la commune de livraison est éligible (Abidjan, Bingerville, Grand-Bassam),
 * alors la livraison est gratuite pour TOUTE la commande, même si les autres
 * produits ne sont pas eux-mêmes étiquetés.
 */
export const cartHasAnyFreeDelivery = (items: Array<{ product?: any }>): boolean => {
  if (!items || items.length === 0) return false;
  return items.some((i) => hasFreeDeliveryTag(i.product));
};