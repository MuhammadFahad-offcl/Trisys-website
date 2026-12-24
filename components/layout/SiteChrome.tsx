"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Pages below this address are an app of their own, with their own header, main and navigation. */
const STANDALONE = /^\/learn(\/|$)/;

interface SiteChromeProps {
  before: ReactNode;
  header: ReactNode;
  footer: ReactNode;
  mainId: string;
  children: ReactNode;
}

/** The marketing site's frame around a page. Standalone pages get none of it. */
export function SiteChrome({
  before,
  header,
  footer,
  mainId,
  children,
}: Readonly<SiteChromeProps>) {
  if (STANDALONE.test(usePathname())) return children;
  return (
    <>
      {before}
      <div className="flex min-h-screen flex-col">
        {header}
        <main id={mainId} tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        {footer}
      </div>
    </>
  );
}
