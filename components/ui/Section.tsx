import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/** 1160px page container with the design's 24px side margin. */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto max-w-[1160px] px-page-margin", className)}>{children}</div>;
}

const barClass = {
  "warm-gold": "bg-warm-gold",
  "forest-green": "bg-forest-green",
  "deep-navy": "bg-deep-navy",
} as const;

const textClass = {
  "deep-navy": "text-deep-navy",
  "warm-gold": "text-warm-gold",
  "forest-green": "text-forest-green",
  "on-forest-green": "text-on-forest-green",
} as const;

/** Short accent bar + label above section headings (design l. 453–456). */
export function Eyebrow({
  children,
  bar = "warm-gold",
  tone = "deep-navy",
}: {
  children: ReactNode;
  bar?: keyof typeof barClass;
  tone?: keyof typeof textClass;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className={cn("h-1 w-6", barClass[bar])} aria-hidden="true" />
      <span className={cn("font-label text-label-md", textClass[tone])}>{children}</span>
    </div>
  );
}

/** Section H2 with the design's responsive headline scale. */
export function SectionHeading({
  id,
  children,
  tone = "deep-navy",
}: {
  id?: string;
  children: ReactNode;
  tone?: "deep-navy" | "on-deep-navy" | "on-forest-green";
}) {
  const color = {
    "deep-navy": "text-deep-navy",
    "on-deep-navy": "text-on-deep-navy",
    "on-forest-green": "text-on-forest-green",
  }[tone];
  return (
    <h2
      id={id}
      className={cn(
        "font-headline text-headline-lg-mobile text-balance lg:text-headline-lg",
        color,
      )}
    >
      {children}
    </h2>
  );
}
