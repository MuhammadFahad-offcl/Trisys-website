"use client";

import { Menu, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";

import { cn } from "@/lib/cn";
import { focusRing } from "@/lib/styles";

export interface MobileNavLink {
  label: string;
  href: string;
}

/**
 * Mobile navigation disclosure (design l. 276–288, ARD FR-1).
 * - toggle exposes aria-expanded + aria-controls
 * - opening moves focus to the first link
 * - Esc closes and returns focus to the toggle
 * - choosing any link (incl. the CTA) or clicking outside closes it
 * The closed drawer keeps the `hidden` attribute so its links leave the tab order.
 *
 * Copy and the CTA arrive as props from the server-rendered Header, so this
 * client island never imports content/ or config/ (keeps them out of the bundle).
 */
export function MobileNav({
  links,
  toggleLabel,
  navLabel,
  cta,
}: {
  links: readonly MobileNavLink[];
  toggleLabel: string;
  navLabel: string;
  cta?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const drawerId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) toggleRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    firstLinkRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) close(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, close]);

  // Delegated: any link inside the drawer (nav links and the CTA) closes it.
  const onDrawerClick = (event: MouseEvent<HTMLElement>) => {
    if ((event.target as Element).closest("a")) close(false);
  };

  const Icon = open ? X : Menu;

  return (
    <div ref={containerRef} className="md:hidden">
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-controls={drawerId}
        aria-label={toggleLabel}
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "inline-flex size-11 items-center justify-center rounded-xs border border-outline-subtle text-deep-navy hover:bg-mist",
          focusRing.navy,
        )}
      >
        <Icon aria-hidden="true" focusable="false" size={22} strokeWidth={2} />
      </button>

      <nav
        id={drawerId}
        aria-label={navLabel}
        hidden={!open}
        onClick={onDrawerClick}
        className="absolute inset-x-0 top-full flex-col gap-3 border-b border-outline-subtle bg-canvas px-page-margin py-4 shadow-sm [&:not([hidden])]:flex"
      >
        {links.map((link, index) => (
          <a
            key={link.href}
            ref={index === 0 ? firstLinkRef : undefined}
            href={link.href}
            className={cn(
              "flex min-h-11 items-center py-2 font-label text-label-md text-deep-navy hover:text-forest-green",
              focusRing.navy,
            )}
          >
            {link.label}
          </a>
        ))}
        {cta}
      </nav>
    </div>
  );
}
