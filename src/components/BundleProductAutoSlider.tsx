import { useEffect, useRef, useState } from "react";
import type { BundleRow } from "@/hooks/useBundles";
import BundleProductCard from "./BundleProductCard";

interface Props {
  bundles: BundleRow[];
  onOpen?: (bundle: BundleRow) => void;
  intervalMs?: number;
}

const BundleProductAutoSlider = ({ bundles, onOpen, intervalMs = 3500 }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (paused || reducedMotion || bundles.length <= 1) return;
    const id = window.setInterval(() => {
      const el = ref.current;
      if (!el) return;
      const cardWidth = el.firstElementChild
        ? (el.firstElementChild as HTMLElement).offsetWidth + 12
        : el.clientWidth;
      const maxScroll = el.scrollWidth - el.clientWidth;
      const next = el.scrollLeft + cardWidth;
      if (next >= maxScroll - 4) el.scrollTo({ left: 0, behavior: "smooth" });
      else el.scrollTo({ left: next, behavior: "smooth" });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [paused, reducedMotion, intervalMs, bundles.length]);

  if (bundles.length === 0) return null;

  return (
    <div
      ref={ref}
      className="flex gap-3 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar pb-2"
      style={{ scrollbarWidth: "none" }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      {bundles.map((b) => (
        <div key={b.id} className="snap-start shrink-0">
          <BundleProductCard bundle={b} onOpen={onOpen} />
        </div>
      ))}
    </div>
  );
};

export default BundleProductAutoSlider;