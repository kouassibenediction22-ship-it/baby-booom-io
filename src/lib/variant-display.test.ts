import { describe, it, expect } from "vitest";
import {
  getDistinctPhotos,
  getPhotoVariants,
  shouldShowPhotoSelector,
} from "./variant-display";

/**
 * Régression historique : le sélecteur de variantes ne s'affichait pas
 * dès qu'un produit avait des couleurs ou une seule image, cassant la
 * page produit sur mobile ET desktop. Ces tests verrouillent la règle.
 */
describe("variant-display", () => {
  const v = (over: Partial<{ id: string; image_url: string | null; color: string | null; size: string | null; gender: string | null }> = {}) => ({
    id: over.id ?? Math.random().toString(36),
    image_url: over.image_url ?? null,
    color: over.color ?? null,
    size: over.size ?? null,
    gender: over.gender ?? null,
  });

  it("retourne [] quand variants est null/undefined/vide", () => {
    expect(getPhotoVariants(null)).toEqual([]);
    expect(getPhotoVariants(undefined)).toEqual([]);
    expect(getPhotoVariants([])).toEqual([]);
    expect(shouldShowPhotoSelector(null)).toBe(false);
  });

  it("filtre les variantes sans image_url", () => {
    const variants = [v({ image_url: "a.jpg" }), v({ image_url: null }), v({ image_url: "" })];
    expect(getPhotoVariants(variants)).toHaveLength(1);
  });

  it("affiche le sélecteur dès qu'une variante a une image", () => {
    expect(shouldShowPhotoSelector([v({ image_url: "a.jpg" })])).toBe(true);
  });

  it("affiche le sélecteur même quand la variante a aussi une couleur", () => {
    // Régression : avant le fix, la présence d'une couleur masquait le sélecteur.
    expect(
      shouldShowPhotoSelector([v({ image_url: "a.jpg", color: "rouge" })]),
    ).toBe(true);
  });

  it("affiche le sélecteur même avec une seule photo", () => {
    // Régression : avant le fix, photos.length === 1 désactivait le sélecteur.
    expect(getDistinctPhotos([v({ image_url: "a.jpg" })])).toHaveLength(1);
    expect(shouldShowPhotoSelector([v({ image_url: "a.jpg" })])).toBe(true);
  });

  it("déduplique les variantes par image_url", () => {
    const variants = [
      v({ image_url: "a.jpg", size: "S" }),
      v({ image_url: "a.jpg", size: "M" }),
      v({ image_url: "b.jpg", size: "L" }),
    ];
    const photos = getDistinctPhotos(variants);
    expect(photos).toHaveLength(2);
    expect(photos.map((p) => p.image_url)).toEqual(["a.jpg", "b.jpg"]);
  });

  it("ne s'affiche pas si aucune variante n'a d'image", () => {
    expect(
      shouldShowPhotoSelector([v({ color: "rouge", size: "S" })]),
    ).toBe(false);
  });
});