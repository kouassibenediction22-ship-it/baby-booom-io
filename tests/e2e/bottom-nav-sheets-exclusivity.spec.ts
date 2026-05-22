import { test, expect, type Page } from "@playwright/test";

/**
 * E2E — Exclusivité des bandes (sheets) ouvertes depuis le header bas.
 *
 * Règle UX vérifiée :
 *   « Lorsqu'on ouvre un nouvel onglet du header bas, la bande de l'onglet
 *     précédent disparaît pour laisser place à la nouvelle. »
 *   ➜ Aucun chevauchement possible entre les sheets.
 *
 * Onglets testés (réellement présents dans `BottomNav.tsx`) :
 *   - Accueil (n'ouvre PAS de sheet : navigue / scroll-top)
 *   - Mon compte (sheet)
 *   - Livraison (sheet — DeliveryOptionsSheet)
 *   - Panier (sheet)
 *
 * Note : la spec utilisateur mentionnait « Recherche / Catégories », mais
 * ces onglets n'existent pas dans la BottomNav actuelle (la barre est
 * fixée à 4 entrées). Pour rester fidèle à l'intention (vérifier
 * l'exclusion mutuelle), on couvre les 3 sheets réels + l'Accueil.
 *
 * Plateformes simulées : iOS Safari (iPhone 14) et Android (Pixel 7).
 */

const DEVICES = [
  {
    name: "iOS Safari (iPhone 14)",
    viewport: { width: 390, height: 844 },
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    isMobile: true,
    hasTouch: true,
  },
  {
    name: "Android Chrome (Pixel 7)",
    viewport: { width: 412, height: 915 },
    userAgent:
      "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
    isMobile: true,
    hasTouch: true,
  },
] as const;

/** Onglets de la BottomNav qui ouvrent un sheet (donc concernés par
 *  l'exclusion mutuelle). On exclut « Accueil » qui ne fait que naviguer. */
const SHEET_TABS = ["Mon compte", "Livraison", "Panier"] as const;

/** Compte le nombre de sheets visibles à l'écran.
 *  - Sheets BottomNav : `<div role="dialog" aria-modal="true">` (cf. `Sheet`
 *    dans `BottomNav.tsx`).
 *  - DeliveryOptionsSheet : structure custom `<div ... aria-modal="true">`.
 *  Tous deux exposent `role="dialog"` quand ouverts. */
const countOpenSheets = async (page: Page): Promise<number> => {
  return page.locator('[role="dialog"][aria-modal="true"]:visible').count();
};

for (const device of DEVICES) {
  test.describe(`BottomNav · exclusivité des sheets — ${device.name}`, () => {
    test.use({
      viewport: device.viewport,
      userAgent: device.userAgent,
      isMobile: device.isMobile,
      hasTouch: device.hasTouch,
    });

    test("un seul sheet visible à la fois en cyclant entre les onglets", async ({
      page,
    }) => {
      await page.goto("/");

      // Au chargement, la BottomNav est présente et aucun sheet n'est ouvert.
      const bottomNav = page.locator("nav.fixed.bottom-0").first();
      await expect(bottomNav).toBeVisible();
      expect(await countOpenSheets(page)).toBe(0);

      // Onglet Accueil : ne doit ouvrir aucun sheet.
      await page.getByRole("button", { name: "Accueil" }).click();
      await page.waitForTimeout(200);
      expect(await countOpenSheets(page)).toBe(0);

      // Cycle complet : on ouvre chaque sheet successivement et on s'assure
      // qu'à tout instant il n'y a jamais plus d'un sheet visible.
      for (const tab of SHEET_TABS) {
        await page.getByRole("button", { name: tab }).click();
        // Laisse l'animation slide-in-from-bottom se terminer (~300ms).
        await page.waitForTimeout(350);

        const open = await countOpenSheets(page);
        expect(
          open,
          `Après ouverture de « ${tab} », il devrait y avoir exactement 1 sheet visible (trouvé ${open}).`
        ).toBe(1);
      }

      // Re-cycle dans l'ordre inverse : on revérifie l'unicité.
      for (const tab of [...SHEET_TABS].reverse()) {
        await page.getByRole("button", { name: tab }).click();
        await page.waitForTimeout(350);
        expect(await countOpenSheets(page)).toBe(1);
      }

      // Retour Accueil : tous les sheets doivent se fermer.
      await page.getByRole("button", { name: "Accueil" }).click();
      await page.waitForTimeout(350);
      expect(await countOpenSheets(page)).toBe(0);
    });

    test("le sheet précédent disparaît visuellement quand on ouvre le suivant", async ({
      page,
    }) => {
      await page.goto("/");

      // 1. Ouvre « Mon compte »
      await page.getByRole("button", { name: "Mon compte" }).click();
      await page.waitForTimeout(350);
      const accountDialog = page
        .locator('[role="dialog"][aria-modal="true"]:visible')
        .first();
      await expect(accountDialog).toBeVisible();

      // 2. Ouvre « Panier » → le sheet Mon compte doit disparaître
      await page.getByRole("button", { name: "Panier" }).click();
      await page.waitForTimeout(350);

      // Toujours exactement un sheet visible.
      expect(await countOpenSheets(page)).toBe(1);

      // Le titre « Mon panier » est visible (sheet panier ouvert).
      await expect(
        page.getByRole("heading", { name: /mon panier/i })
      ).toBeVisible();

      // 3. Ouvre « Livraison » → le sheet Panier doit disparaître
      await page.getByRole("button", { name: "Livraison" }).click();
      await page.waitForTimeout(350);
      expect(await countOpenSheets(page)).toBe(1);

      // Le sheet panier n'est plus visible (titre disparu).
      await expect(
        page.getByRole("heading", { name: /mon panier/i })
      ).toHaveCount(0);
    });
  });
}