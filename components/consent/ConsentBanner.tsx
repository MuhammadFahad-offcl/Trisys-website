"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { useConsent } from "@/hooks/useConsent";
import { chooseConsent, type ConsentChoice } from "@/lib/consent";
import { cn } from "@/lib/cn";
import { focusRing, secondaryButtonClasses } from "@/lib/styles";

/**
 * Consent banner (audit item 5). Not modal: the page stays usable, and nothing optional
 * loads until the visitor accepts. Both answers look the same, so neither is favoured.
 */
export function ConsentBanner({
  copy,
  privacyLink,
}: {
  copy: { label: string; body: string; accept: string; reject: string };
  privacyLink: ReactNode;
}) {
  const { bannerOpen, openedBy } = useConsent();
  const ref = useRef<HTMLElement>(null);

  // On a first visit focus stays where it is: the visitor did not ask for the banner.
  useEffect(() => {
    if (bannerOpen && openedBy) ref.current?.focus();
  }, [bannerOpen, openedBy]);

  if (!bannerOpen) return null;

  const choose = (choice: ConsentChoice) => {
    // The button that has focus is about to disappear.
    const next = openedBy ?? document.querySelector("main");
    chooseConsent(choice);
    next?.focus({ preventScroll: true });
  };
  const button = (choice: ConsentChoice, label: string) => (
    <button
      type="button"
      onClick={() => choose(choice)}
      className={secondaryButtonClasses({ size: "sm", className: "flex-1 cursor-pointer" })}
    >
      {label}
    </button>
  );

  return (
    <section
      ref={ref}
      tabIndex={-1}
      aria-label={copy.label}
      data-consent-banner=""
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t-4 border-deep-navy bg-canvas shadow-[0_-2px_8px_rgb(0_0_0/0.15)]",
        focusRing.navy,
        "focus-visible:-outline-offset-4",
      )}
    >
      <div className="mx-auto flex max-w-[1160px] flex-col gap-4 px-page-margin py-5 md:flex-row md:items-center md:justify-between md:gap-8">
        <p className="max-w-2xl font-body text-body-sm text-on-canvas">
          {copy.body} {privacyLink}
        </p>
        <div className="flex gap-3 md:w-64 md:shrink-0">
          {button("denied", copy.reject)}
          {button("granted", copy.accept)}
        </div>
      </div>
    </section>
  );
}
