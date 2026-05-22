import { Package } from "lucide-react";

/**
 * Layouts available for the auto-collage (Amazon-style bundle visual).
 * No real image fusion: each product image is placed in a CSS grid cell.
 */
export type CollageLayout =
  | "auto"      // pick the best layout based on item count
  | "single"    // 1 image only
  | "strip-3"   // 3 images side-by-side (1 row, 3 cols)
  | "strip-4"   // 4 images side-by-side (1 row, 4 cols)
  | "grid-2x2"  // 2x2
  | "grid-3x3"  // 3x3
  | "hero-left" // 1 large left + 2 small right
  | "hero-top"; // 1 large top + 2 small bottom

export const COLLAGE_LAYOUTS: { id: CollageLayout; label: string; hint: string }[] = [
  { id: "auto", label: "Auto", hint: "Choix automatique selon le nombre d'articles" },
  { id: "single", label: "1 image", hint: "Une seule image en grand" },
  { id: "strip-3", label: "Bande × 3", hint: "3 produits côte à côte" },
  { id: "strip-4", label: "Bande × 4", hint: "4 produits côte à côte" },
  { id: "grid-2x2", label: "Grille 2×2", hint: "4 produits en mosaïque" },
  { id: "grid-3x3", label: "Grille 3×3", hint: "Jusqu'à 9 produits" },
  { id: "hero-left", label: "Héros gauche", hint: "1 grand à gauche + 2 petits à droite" },
  { id: "hero-top", label: "Héros haut", hint: "1 grand en haut + 2 petits en bas" },
];

const resolveAuto = (count: number): CollageLayout => {
  if (count <= 1) return "single";
  if (count === 2) return "strip-3"; // 2 will fill first 2 cells
  if (count === 3) return "hero-left";
  if (count === 4) return "grid-2x2";
  if (count <= 6) return "hero-top";
  return "grid-3x3";
};

const Tile = ({ src, alt }: { src?: string; alt?: string }) =>
  src ? (
    <img
      src={src}
      alt={alt || ""}
      className="w-full h-full object-cover"
      loading="lazy"
    />
  ) : (
    <div className="w-full h-full flex items-center justify-center bg-[#f0f0f0]">
      <Package size={18} className="text-[#bbb]" />
    </div>
  );

interface BundleCollageProps {
  images: string[];
  layout?: CollageLayout;
  className?: string;
  /** Optional aspect ratio class (defaults to aspect-[4/3]) */
  aspectClass?: string;
}

/**
 * CSS-based "collage" that lays out multiple product photos side-by-side
 * to look like a single bundle visual (Amazon-style). No raster fusion.
 */
const BundleCollage = ({
  images,
  layout = "auto",
  className = "",
  aspectClass = "aspect-[4/3]",
}: BundleCollageProps) => {
  const safe = images.filter(Boolean);
  const resolved: CollageLayout = layout === "auto" ? resolveAuto(safe.length) : layout;

  const wrapper = `relative w-full ${aspectClass} bg-[#e9e9e9] overflow-hidden ${className}`;

  if (safe.length === 0) {
    return (
      <div className={wrapper}>
        <div className="w-full h-full flex items-center justify-center">
          <Package size={36} className="text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (resolved === "single") {
    return (
      <div className={wrapper}>
        <Tile src={safe[0]} />
      </div>
    );
  }

  if (resolved === "strip-3" || resolved === "strip-4") {
    const cells = resolved === "strip-3" ? 3 : 4;
    return (
      <div
        className={wrapper}
        style={{ display: "grid", gridTemplateColumns: `repeat(${cells}, 1fr)`, gap: 2 }}
      >
        {Array.from({ length: cells }).map((_, i) => (
          <Tile key={i} src={safe[i]} />
        ))}
      </div>
    );
  }

  if (resolved === "grid-2x2") {
    return (
      <div
        className={wrapper}
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gridTemplateRows: "1fr 1fr",
          gap: 2,
        }}
      >
        {Array.from({ length: 4 }).map((_, i) => (
          <Tile key={i} src={safe[i]} />
        ))}
      </div>
    );
  }

  if (resolved === "grid-3x3") {
    return (
      <div
        className={wrapper}
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gridTemplateRows: "repeat(3, 1fr)",
          gap: 2,
        }}
      >
        {Array.from({ length: 9 }).map((_, i) => (
          <Tile key={i} src={safe[i]} />
        ))}
      </div>
    );
  }

  if (resolved === "hero-left") {
    // 1 hero left (full height) + up to 2 stacked right
    return (
      <div
        className={wrapper}
        style={{
          display: "grid",
          gridTemplateColumns: "2fr 1fr",
          gridTemplateRows: "1fr 1fr",
          gap: 2,
        }}
      >
        <div style={{ gridRow: "span 2" }} className="h-full">
          <Tile src={safe[0]} />
        </div>
        <Tile src={safe[1]} />
        <Tile src={safe[2]} />
      </div>
    );
  }

  // hero-top: 1 hero top + up to 4 small bottom
  return (
    <div
      className={wrapper}
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        gridTemplateRows: "2fr 1fr",
        gap: 2,
      }}
    >
      <div style={{ gridColumn: "span 4" }}>
        <Tile src={safe[0]} />
      </div>
      {Array.from({ length: 4 }).map((_, i) => (
        <Tile key={i} src={safe[i + 1]} />
      ))}
    </div>
  );
};

export default BundleCollage;