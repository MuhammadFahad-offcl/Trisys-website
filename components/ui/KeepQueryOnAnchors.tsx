"use client";

import { useEffect } from "react";

/**
 * Section links are absolute ("/#workflow") so that they work from every page. On
 * "/?utm_source=…" that is a different URL: the browser would reload the page and drop
 * the campaign tags that the inquiry form reports. This carries the query over.
 * Render once, on the home page.
 */
export function KeepQueryOnAnchors() {
  useEffect(() => {
    const keepQuery = ({ target }: MouseEvent) => {
      const { search } = window.location;
      if (!search || !(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>('a[href^="/#"]');
      if (link) link.search = search;
    };
    document.addEventListener("click", keepQuery, { capture: true });
    return () => document.removeEventListener("click", keepQuery, { capture: true });
  }, []);
  return null;
}
