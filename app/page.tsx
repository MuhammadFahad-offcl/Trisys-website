// The landing page must be served entirely from the CDN. With Cache Components
// on, this makes `next build` (and `next dev`) fail if anything here ever reads
// request data (headers, cookies, searchParams) or does an uncached fetch.
export const ensureStatic = "navigation";

// Phase 1 placeholder: proves the token pipeline (fonts, colours, type scale)
// end to end. Replaced by the real sections in Phase 3.
export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-[1160px] items-center bg-mist px-page-margin">
      <h1 className="font-display text-display-lg-mobile text-balance text-deep-navy lg:text-display-lg">
        TRISYS — Systems &amp; Innovation
      </h1>
    </main>
  );
}
