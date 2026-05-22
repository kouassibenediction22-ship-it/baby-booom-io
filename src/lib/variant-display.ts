/**
 * Helpers de calcul d'affichage des variantes produit.
 *
 * Extraits depuis `ProductPage.tsx` afin d'être testables unitairement
 * et de figer la règle « le sélecteur de variantes s'affiche dès qu'il y a
 * au moins une variante avec image, peu importe la présence de couleur ».
 *
 * NE PAS durcir la condition (par ex. exiger `colors.length === 0`) sans
 * mettre à jour `variant-display.test.ts` — cela a déjà cassé l'affichage
 * des variantes en production sur mobile et desktop.
 */

export interface VariantLike {
  id: string;
  image_url: string | null;
  color?: string | null;
  size?: string | null;
  gender?: string | null;
}

/** Variantes ayant une image, à présenter dans le sélecteur. */
export const getPhotoVariants = <T extends VariantLike>(variants: T[] | null | undefined): T[] =>
  (variants ?? []).filter((v) => !!v.image_url);

/** Dédupliquer les variantes par `image_url` (la 1ʳᵉ rencontrée gagne). */
export const getDistinctPhotos = <T extends VariantLike>(variants: T[] | null | undefined): T[] => {
  const photos: T[] = [];
  for (const v of getPhotoVariants(variants)) {
    if (!photos.find((p) => p.image_url === v.image_url)) photos.push(v);
  }
  return photos;
};

/**
 * Le sélecteur de photos/variantes doit être affiché dès qu'au moins
 * une photo de variante existe — indépendamment des couleurs/tailles/genres.
 */
export const shouldShowPhotoSelector = <T extends VariantLike>(
  variants: T[] | null | undefined,
): boolean => getDistinctPhotos(variants).length > 0;