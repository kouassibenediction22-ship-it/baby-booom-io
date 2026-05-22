import { useEffect, useState } from "react";
import DesktopHeader from "@/components/DesktopHeader";

interface DesktopLayoutProps {
  children: React.ReactNode;
  rightPanel?: React.ReactNode;
}

const DesktopLayout = ({ children, rightPanel }: DesktopLayoutProps) => {
  const [bandHeight, setBandHeight] = useState(0);
  useEffect(() => {
    const onBand = (e: Event) => {
      const detail = (e as CustomEvent<{ height: number }>).detail;
      setBandHeight(detail?.height ?? 0);
    };
    window.addEventListener("desktop-band-height", onBand as EventListener);
    return () =>
      window.removeEventListener("desktop-band-height", onBand as EventListener);
  }, []);
  return (
    <>
      <DesktopHeader onCartClick={() => window.dispatchEvent(new CustomEvent("open-checkout-drawer"))} />

      {/* Mobile: just render children normally */}
      <div className="md:hidden">
        {children}
      </div>

      {/* Tablet: single column below 2-line header (62px + 42px = 104px) */}
      <div className="hidden md:block lg:hidden pt-[104px]">
        {children}
      </div>

      {/* Desktop: 2-column layout below the 2-line header */}
      <div className="hidden lg:flex pt-[104px] h-screen">
        {/* Left column — fixed; never shifted by the dropdown band */}
        <div className={`${rightPanel ? "w-[70%]" : "w-full"} overflow-y-auto`}>
          {children}
        </div>

        {/* Right column — 30% — scrolls independently */}
        {rightPanel && (
          <div
            className="w-[30%] overflow-y-auto border-l border-border bg-secondary/30 transition-[padding] duration-200"
            style={{ paddingTop: bandHeight }}
          >
            {rightPanel}
          </div>
        )}
      </div>
    </>
  );
};

export default DesktopLayout;
