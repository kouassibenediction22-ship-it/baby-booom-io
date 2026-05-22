/**
 * Skeleton placeholders for product strips and category sections.
 * Dimensions are LOCKED to the real components on the home so the
 * React skeleton → real content swap produces ZERO layout shift.
 *
 * Real CategorySection (mobile):
 *  - Container: bg-white rounded-xl mx-2 shadow-card
 *  - Header row: 49px (px-4 py-3 with 19px bold title + 17px "Voir tout" + 1px border-bottom)
 *  - Body row:  218px = 12px (py-3) + 140px (image aspect-square) +
 *               ~58px (price 22px + name 2 lines 34px + spacing) + 12px (py-3)
 *  - Card width: exactly 140px (min-w-[140px] max-w-[140px])
 *
 * Real CategoryStrip (tablet only, md:block lg:hidden):
 *  - Card width 110px, image tile 90px, label 38px → total 128px
 */

export const ProductStripSkeleton = ({ cards = 4 }: { cards?: number }) => (
  <section className="bg-white rounded-xl mx-2 md:mx-0 shadow-card overflow-hidden">
    {/* Header — 49px to match px-4 py-3 + border-bottom of real section */}
    <div className="flex items-center justify-between px-4 py-3 border-b border-border h-[49px]">
      <div className="h-[18px] w-[130px] bg-muted rounded img-shimmer" />
      <div className="h-[14px] w-[64px] bg-muted rounded img-shimmer" />
    </div>
    {/* Card row — 218px to match real card height (140 image + 78 meta+padding) */}
    <div className="flex gap-2 overflow-hidden px-3 py-3">
      {Array.from({ length: cards }).map((_, i) => (
        <div
          key={i}
          className="min-w-[140px] max-w-[140px] w-[140px] shrink-0 bg-white border border-gray-100 rounded-lg overflow-hidden"
        >
          <div className="w-[140px] h-[140px] img-shimmer" />
          <div className="px-2 pt-2 pb-2.5">
            <div className="h-[20px] w-[70%] bg-muted rounded mb-2 img-shimmer" />
            <div className="h-[11px] w-[95%] bg-muted rounded mb-1 img-shimmer" />
            <div className="h-[11px] w-[60%] bg-muted rounded img-shimmer" />
          </div>
        </div>
      ))}
    </div>
  </section>
);

export const CategoryStripSkeleton = () => (
  <section className="bg-white rounded-xl mx-2 md:mx-0 shadow-card overflow-hidden">
    <div className="flex items-center justify-between px-4 py-3 border-b border-border h-[49px]">
      <div className="h-[18px] w-[110px] bg-muted rounded img-shimmer" />
      <div className="h-[14px] w-[64px] bg-muted rounded img-shimmer" />
    </div>
    <div className="flex gap-3 overflow-hidden px-3 py-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="shrink-0 rounded-[18px] overflow-hidden bg-white"
          style={{ width: 110, boxShadow: "0 3px 12px rgba(13,112,128,0.14)" }}
        >
          <div className="h-[90px] w-[110px] img-shimmer" />
          <div className="h-[38px] flex items-center justify-center px-1">
            <div className="h-[10px] w-[70%] bg-muted rounded img-shimmer" />
          </div>
        </div>
      ))}
    </div>
  </section>
);

export const CategorySectionsSkeleton = ({ count = 2 }: { count?: number }) => (
  <div className="space-y-4 md:space-y-6">
    {Array.from({ length: count }).map((_, i) => (
      <ProductStripSkeleton key={i} />
    ))}
  </div>
);
