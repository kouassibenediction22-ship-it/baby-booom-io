import { useEffect, useRef, useState } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";
import type { BundleRow } from "@/hooks/useBundles";
import BundleAmazonCard from "./BundleAmazonCard";

interface BundleAutoSliderProps {
  bundles: BundleRow[];
  /** Interval between auto-scroll moves in ms. Default 3500. */
  intervalMs?: number;
  onOpen?: (bundle: BundleRow) => void;
}

/**
 * Horizontal auto-scrolling slider for Amazon-style bundle cards.
 * - One card per page on mobile (with small peek of next card)
 * - Two cards on tablet, three on desktop
 * - Auto-advances every `intervalMs`, pauses on hover/touch
 * - Respects prefers-reduced-motion
 */
const BundleAutoSlider = ({ bundles, intervalMs = 3500, onOpen }: BundleAutoSliderProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Detect prefers-reduced-motion once
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  // Auto-advance
  useEffect(() => {
    if (paused || reducedMotion || bundles.length <= 1) return;
    const id = window.setInterval(() => {
      const el = scrollRef.current;
      if (!el) return;
      const cardWidth = el.firstElementChild
        ? (el.firstElementChild as HTMLElement).offsetWidth + 12 /* gap */
        : el.clientWidth;
      const maxScroll = el.scrollWidth - el.clientWidth;
      const nextLeft = el.scrollLeft + cardWidth;
      if (nextLeft >= maxScroll - 4) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollTo({ left: nextLeft, behavior: "smooth" });
      }
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [paused, reducedMotion, intervalMs, bundles.length]);

  // Update active dot on manual scroll
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const cardWidth = el.firstElementChild
        ? (el.firstElementChild as HTMLElement).offsetWidth + 12
        : el.clientWidth;
      if (cardWidth <= 0) return;
      setActiveIndex(Math.round(el.scrollLeft / cardWidth));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const scrollByDir = (dir: 1 | -1) => {
    const el = scrollRef.current;
    if (!el) return;
    const cardWidth = el.firstElementChild
      ? (el.firstElementChild as HTMLElement).offsetWidth + 12
      : el.clientWidth;
    el.scrollBy({ left: dir * cardWidth, behavior: "smooth" });
  };

  if (bundles.length === 0) return null;

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      {/* Desktop nav arrows */}
      {bundles.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Précédent"
            onClick={() => scrollByDir(-1)}
            className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 shadow-md items-center justify-center hover:bg-white"
          >
            <ChevronLeft size={18} className="text-[#0F1111]" />
          </button>
          <button
            type="button"
            aria-label="Suivant"
            onClick={() => scrollByDir(1)}
            className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/95 shadow-md items-center justify-center hover:bg-white"
          >
            <ChevronRight size={18} className="text-[#0F1111]" />
          </button>
        </>
      )}

      {/* Scroll track */}
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar pb-2"
        style={{ scrollbarWidth: "none" }}
      >
        {bundles.map((b) => (
          <div
            key={b.id}
            className="snap-start shrink-0 w-[92%] sm:w-[70%] md:w-[55%] lg:w-[38%]"
          >
            <BundleAmazonCard bundle={b} onOpen={onOpen} />
          </div>
        ))}
      </div>

    </div>
  );
};

export default BundleAutoSlider;