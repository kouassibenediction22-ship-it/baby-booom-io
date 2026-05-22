/**
 * Constantes de layout partagées par tous les sheets coulissants depuis le
 * bas de l'écran (Livraison, Panier, Mon compte, etc.).
 *
 * Pourquoi ce module ?
 * --------------------
 * Sur mobile, la BottomNav occupe en permanence le bas de l'écran. Chaque
 * sheet doit donc :
 *   1. Être décalé verticalement de la hauteur de la BottomNav + safe-area,
 *      afin que son bouton de footer ne soit pas masqué.
 *   2. Limiter sa hauteur max à la zone visible restante.
 *
 * En centralisant ces calculs ici, on garantit que tous les sheets restent
 * synchronisés si la BottomNav change de taille (ex. nouveau design).
 */

/** Hauteur (en px) de la BottomNav mobile. Synchronisée avec
 *  `h-[58px]` dans `src/components/BottomNav.tsx`. */
export const BOTTOM_NAV_HEIGHT_PX = 58;

/** Expression CSS représentant l'offset total au-dessus duquel un sheet doit
 *  s'arrêter sur mobile : hauteur de la BottomNav + safe-area-inset-bottom. */
export const BOTTOM_OFFSET_CSS = `calc(${BOTTOM_NAV_HEIGHT_PX}px + env(safe-area-inset-bottom, 0px))`;

/** Hauteur max d'un sheet mobile : occupe la zone visible restante au-dessus
 *  de la BottomNav. Soustrait 8px de marge visuelle pour ne jamais coller
 *  au bord supérieur. */
export const SHEET_MAX_HEIGHT_CSS = `calc(100dvh - ${BOTTOM_NAV_HEIGHT_PX}px - env(safe-area-inset-bottom, 0px) - 8px)`;

/** Variante avec borne haute (92dvh) pour les sheets qui peuvent rester
 *  plus courts (ex. DeliveryOptionsSheet sur grand écran mobile). */
export const SHEET_MAX_HEIGHT_BOUNDED_CSS = `min(92dvh, calc(100dvh - ${BOTTOM_NAV_HEIGHT_PX}px - env(safe-area-inset-bottom, 0px)))`;

/** Style inline prêt à l'emploi pour un sheet mobile standard. */
export const sheetMobileStyle: React.CSSProperties = {
  bottom: BOTTOM_OFFSET_CSS,
  maxHeight: SHEET_MAX_HEIGHT_CSS,
};

/** Style inline pour un sheet borné (DeliveryOptionsSheet). */
export const sheetMobileBoundedStyle: React.CSSProperties = {
  bottom: BOTTOM_OFFSET_CSS,
  maxHeight: SHEET_MAX_HEIGHT_BOUNDED_CSS,
};

/** Variante "plein bas d'écran" : utilisée quand la BottomNav est masquée
 *  pendant l'ouverture d'un sheet, pour que ce dernier prenne toute la place
 *  au bas de l'écran (style application native). */
export const sheetMobileFullStyle: React.CSSProperties = {
  bottom: "env(safe-area-inset-bottom, 0px)",
  maxHeight: "calc(100dvh - 8px)",
};

export const sheetMobileFullBoundedStyle: React.CSSProperties = {
  bottom: "env(safe-area-inset-bottom, 0px)",
  maxHeight: "min(96dvh, calc(100dvh - env(safe-area-inset-bottom, 0px)))",
};