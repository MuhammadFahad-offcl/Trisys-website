"use client";

import { useEffect } from "react";

/**
 * Animates the scroll after a click on a section link, and nothing else (globals.css).
 * With smooth scrolling always on, Safari can stop halfway when the page is still loading
 * or focus moves on, which leaves a visitor in the wrong section or a focused field out of
 * sight. Render once, on the home page: only it has sections.
 */
export function SmoothSectionLinks() {
  useEffect(() => {
    const { dataset } = document.documentElement;
    const onClick = ({ target }: MouseEvent) => {
      const link = target instanceof Element ? target.closest("a") : null;
      if (link?.hash && link.pathname === window.location.pathname) dataset.smoothScroll = "";
      else delete dataset.smoothScroll;
    };
    const onKeyDown = () => delete dataset.smoothScroll;
    document.addEventListener("click", onClick, { capture: true });
    document.addEventListener("keydown", onKeyDown, { capture: true });
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("keydown", onKeyDown, { capture: true });
      onKeyDown();
    };
  }, []);
  return null;
}
