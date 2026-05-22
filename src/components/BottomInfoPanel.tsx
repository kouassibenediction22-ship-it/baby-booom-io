import { useEffect, useRef, useState, type ReactNode } from "react";

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(",");

const PANEL_LABELS: Record<string, string> = {
  description: "Description du produit",
  commentaires: "Avis et commentaires",
  livraison: "Option de livraison",
  retours: "Politique de retour et de remboursement",
  securite: "Sécurité et vie privée",
};

interface BottomInfoPanelProps {
  openPanel: string | null;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Panneau bas non-modal de la page produit.
 * - Pas d'overlay : la page reste visible et interactive autour.
 * - Fermeture par swipe vers le bas (drag du panneau ou de la "handle").
 * - Fermeture par touche Échap, sans déclencher d'autres actions.
 */
const BottomInfoPanel = ({ openPanel, onClose, children }: BottomInfoPanelProps) => {
  const [dragY, setDragY] = useState(0);
  const startY = useRef<number | null>(null);
  const startT = useRef<number>(0);
  const dragging = useRef(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  // Gestion clavier : Échap ferme + focus piégé (Tab / Shift+Tab)
  useEffect(() => {
    if (!openPanel) return;
    // Mémorise l'élément actif avant ouverture pour le restaurer ensuite
    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    // Focus initial sur le panneau
    requestAnimationFrame(() => {
      const node = panelRef.current;
      if (!node) return;
      const first = node.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      (first ?? node).focus();
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === "Tab" && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => !el.hasAttribute("disabled") && el.offsetParent !== null);
        if (focusables.length === 0) {
          e.preventDefault();
          panelRef.current.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey && (active === first || !panelRef.current.contains(active))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true } as any);
      // Restaure le focus précédent si possible
      lastFocusedRef.current?.focus?.();
    };
  }, [openPanel, onClose]);

  // Reset drag à chaque ouverture
  useEffect(() => {
    if (openPanel) setDragY(0);
  }, [openPanel]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Ne pas démarrer le drag si l'utilisateur clique un bouton/lien
    const target = e.target as HTMLElement;
    if (target.closest("button, a, input, textarea, select")) return;
    // Ne pas démarrer le drag si l'utilisateur scrolle dans une zone scrollable interne
    const scrollable = target.closest('[data-scrollable="true"]') as HTMLElement | null;
    if (scrollable && scrollable.scrollTop > 0) return;
    startY.current = e.clientY;
    startT.current = performance.now();
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    // Verrouille le scroll de la page pendant le drag
    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || startY.current === null) return;
    const dy = e.clientY - startY.current;
    // Empêche le scroll natif pendant le drag vertical
    if (e.cancelable) e.preventDefault();
    if (dy > 0) setDragY(dy);
  };

  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    // Seuils combinés : distance OU vitesse (flick)
    const elapsed = Math.max(1, performance.now() - startT.current);
    const velocity = dragY / elapsed; // px/ms
    const panelH = panelRef.current?.offsetHeight ?? 0;
    const distanceThreshold = Math.max(80, panelH * 0.25); // 25% du panneau, min 80px
    const velocityThreshold = 0.6; // ~600 px/s = flick rapide
    const shouldClose =
      dragY >= distanceThreshold || (velocity >= velocityThreshold && dragY > 30);
    setDragY(0);
    startY.current = null;
    try { (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId); } catch {}
    // Restaure le scroll de la page
    document.body.style.overflow = "";
    document.body.style.touchAction = "";
    if (shouldClose) onClose();
  };

  // Sécurité : si le composant se démonte en plein drag, on restaure le scroll
  useEffect(() => {
    return () => {
      document.body.style.overflow = "";
      document.body.style.touchAction = "";
    };
  }, []);

  const label = openPanel ? PANEL_LABELS[openPanel] ?? "Panneau d'information" : "";

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      className="fixed inset-x-0 bottom-0 z-drawer flex flex-col bg-background rounded-t-2xl shadow-[0_-8px_24px_rgba(0,0,0,0.15)] lg:max-w-md lg:left-1/2 lg:-translate-x-1/2 animate-in slide-in-from-bottom duration-300 touch-pan-y"
      style={{
        maxHeight: "85vh",
        transform: dragY ? `translateY(${dragY}px)` : undefined,
        transition: dragging.current ? "none" : "transform 200ms ease-out",
      }}
      role="dialog"
      aria-modal="false"
      aria-label={label}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
    >
      {children}
    </div>
  );
};

export default BottomInfoPanel;