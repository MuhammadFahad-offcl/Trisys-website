import type { Metadata, Viewport } from "next";

import "./learn.css";

// A concept with sample content: keep it out of search engines and off the sitemap.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export const viewport: Viewport = { themeColor: "#f8fafc", viewportFit: "cover" };

/** A phone-sized column, centred on larger screens. */
export default function LearnLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-dvh bg-slate-200">
      <div className="mx-auto min-h-dvh max-w-[430px] bg-slate-50 text-slate-900 sm:shadow-xl">
        {children}
      </div>
    </div>
  );
}
