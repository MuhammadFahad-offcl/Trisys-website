import { DESIGN_DIVIDERS, SectionDivider } from "@/components/layout/SectionDivider";

// The landing page must be served entirely from the CDN. With Cache Components
// on, this makes `next build` (and `next dev`) fail if anything here ever reads
// request data (headers, cookies, searchParams) or does an uncached fetch.
export const ensureStatic = "navigation";

const surfaceClass = {
  canvas: "bg-canvas",
  mist: "bg-mist",
  "deep-navy": "bg-deep-navy",
  "forest-green": "bg-forest-green",
} as const;

// Phase 2 placeholder: the heading proves the token pipeline, and the empty
// bands show every section divider in design order inside the real layout
// shell. Replaced by the real sections in Phase 3.
export default function HomePage() {
  return (
    <>
      <div className="bg-mist px-page-margin py-section-lg">
        <h1 className="mx-auto max-w-[1160px] font-display text-display-lg-mobile text-balance text-deep-navy lg:text-display-lg">
          TRISYS — Systems &amp; Innovation
        </h1>
      </div>
      <div className="h-24 bg-deep-navy" aria-hidden="true" />
      {DESIGN_DIVIDERS.map((divider) => (
        <div key={`${divider.from}-${divider.to}`}>
          <SectionDivider {...divider} />
          <div className={`h-48 ${surfaceClass[divider.to]}`} aria-hidden="true" />
        </div>
      ))}
    </>
  );
}
