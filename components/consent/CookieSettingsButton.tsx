"use client";

import { openConsentSettings } from "@/lib/consent";

/** Reopens the consent banner, so that a choice can be changed at any time. */
export function CookieSettingsButton({ label, className }: { label: string; className: string }) {
  return (
    <button
      type="button"
      onClick={(event) => openConsentSettings(event.currentTarget)}
      className={className}
    >
      {label}
    </button>
  );
}
