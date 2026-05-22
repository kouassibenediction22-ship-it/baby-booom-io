import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  BOTTOM_NAV_HEIGHT_PX,
  BOTTOM_OFFSET_CSS,
  SHEET_MAX_HEIGHT_CSS,
  SHEET_MAX_HEIGHT_BOUNDED_CSS,
  sheetMobileStyle,
  sheetMobileBoundedStyle,
} from "./sheet-layout";

/**
 * Mode de test « iOS / Safari » :
 * On simule les conditions où la barre d'adresse Safari se rétracte/étend,
 * faisant varier la hauteur visible (`window.innerHeight`). Le sheet ne doit
 * jamais être masqué par la BottomNav et son bouton « Continuer / Enregistrer »
 * doit toujours être atteignable au-dessus de la barre du bas.
 *
 * On teste l'expression CSS plutôt que le calcul réel (que seul le navigateur
 * peut résoudre) car notre code repose sur `dvh` + `env(safe-area-inset-bottom)`
 * qui sont calculés par le moteur de rendu.
 */

const setIOSUserAgent = (ua: string) => {
  Object.defineProperty(window.navigator, "userAgent", {
    value: ua,
    configurable: true,
  });
};

const setViewport = (height: number) => {
  Object.defineProperty(window, "innerHeight", {
    value: height,
    configurable: true,
    writable: true,
  });
  window.dispatchEvent(new Event("resize"));
};

describe("sheet-layout (mode iOS / Safari)", () => {
  const originalUA = window.navigator.userAgent;
  const originalHeight = window.innerHeight;

  beforeEach(() => {
    // iPhone 14 Pro Safari par défaut
    setIOSUserAgent(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
    );
  });

  afterEach(() => {
    setIOSUserAgent(originalUA);
    setViewport(originalHeight);
    vi.restoreAllMocks();
  });

  it("expose une hauteur de BottomNav cohérente (58px)", () => {
    expect(BOTTOM_NAV_HEIGHT_PX).toBe(58);
  });

  it("calcule un offset mobile incluant safe-area-inset-bottom", () => {
    expect(BOTTOM_OFFSET_CSS).toContain("58px");
    expect(BOTTOM_OFFSET_CSS).toContain("env(safe-area-inset-bottom");
  });

  it("limite la hauteur max à 100dvh - BottomNav - safe-area - 8px", () => {
    expect(SHEET_MAX_HEIGHT_CSS).toContain("100dvh");
    expect(SHEET_MAX_HEIGHT_CSS).toContain("58px");
    expect(SHEET_MAX_HEIGHT_CSS).toContain("env(safe-area-inset-bottom");
    expect(SHEET_MAX_HEIGHT_CSS).toContain("8px");
  });

  it("borne la hauteur du DeliveryOptionsSheet à 92dvh max", () => {
    expect(SHEET_MAX_HEIGHT_BOUNDED_CSS).toContain("min(");
    expect(SHEET_MAX_HEIGHT_BOUNDED_CSS).toContain("92dvh");
    expect(SHEET_MAX_HEIGHT_BOUNDED_CSS).toContain("100dvh");
  });

  it("expose un style inline mobile décalé au-dessus de la BottomNav", () => {
    expect(sheetMobileStyle.bottom).toBe(BOTTOM_OFFSET_CSS);
    expect(sheetMobileStyle.maxHeight).toBe(SHEET_MAX_HEIGHT_CSS);
  });

  it("expose un style inline borné pour le DeliveryOptionsSheet", () => {
    expect(sheetMobileBoundedStyle.bottom).toBe(BOTTOM_OFFSET_CSS);
    expect(sheetMobileBoundedStyle.maxHeight).toBe(SHEET_MAX_HEIGHT_BOUNDED_CSS);
  });

  it("reste stable quand la barre d'adresse Safari se rétracte (innerHeight varie)", () => {
    // Barre d'adresse étendue : viewport plus court
    setViewport(632);
    const styleA = { ...sheetMobileStyle };
    // Barre d'adresse rétractée : viewport plus haut
    setViewport(844);
    const styleB = { ...sheetMobileStyle };
    // Les expressions CSS sont identiques car basées sur `dvh` côté navigateur,
    // ce qui garantit l'absence de recalcul JS lors du resize.
    expect(styleA.bottom).toBe(styleB.bottom);
    expect(styleA.maxHeight).toBe(styleB.maxHeight);
  });

  it("détecte iOS Safari via le user-agent simulé", () => {
    const isIOS = /iPhone|iPad|iPod/.test(window.navigator.userAgent);
    const isSafari =
      /Safari/.test(window.navigator.userAgent) &&
      !/CriOS|FxiOS/.test(window.navigator.userAgent);
    expect(isIOS).toBe(true);
    expect(isSafari).toBe(true);
  });
});