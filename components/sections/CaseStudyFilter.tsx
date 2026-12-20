"use client";

import { useState, type ReactNode } from "react";

import { ALL_CASES } from "@/lib/case-filter";
import { cn } from "@/lib/cn";
import { focusRing } from "@/lib/styles";

export interface CaseFilterOption {
  /** `ALL_CASES` or the category of the cards to keep. */
  value: string;
  label: string;
  /** Announced after choosing this filter, e.g. "Showing 1 case study". */
  status: string;
}

export interface FilterableCard {
  id: string;
  category: string;
  /** Server-rendered card. */
  content: ReactNode;
}

/**
 * Filter buttons and the card list (design l. 1233–1260, ARD FR-6). Buttons with
 * aria-pressed in a labelled group, not tabs: they narrow one list rather than
 * switch between panels (ARD §8.2).
 */
export function CaseStudyFilter({
  intro,
  groupLabel,
  options,
  cards,
}: {
  intro: ReactNode;
  groupLabel: string;
  options: readonly CaseFilterOption[];
  cards: readonly FilterableCard[];
}) {
  const [filter, setFilter] = useState(ALL_CASES);
  // Empty until a filter is used, so it is not read out as page content.
  const [status, setStatus] = useState("");

  return (
    <>
      <div
        className="mb-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
        data-reveal
      >
        {intro}
        <div role="group" aria-label={groupLabel} className="flex flex-wrap items-center gap-2">
          {options.map((option) => {
            const pressed = option.value === filter;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={pressed}
                onClick={() => {
                  setFilter(option.value);
                  setStatus(option.status);
                }}
                className={cn(
                  "min-h-11 cursor-pointer rounded-xs border px-4 py-2 font-label text-label-sm transition-colors duration-state-change",
                  pressed
                    ? "border-deep-navy bg-deep-navy text-on-deep-navy"
                    : "border-outline-subtle bg-canvas text-deep-navy hover:border-deep-navy",
                  focusRing.navy,
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <p role="status" className="sr-only">
        {status}
      </p>

      <ul className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
        {cards.map((card) => (
          <li
            key={card.id}
            hidden={filter !== ALL_CASES && filter !== card.category}
            data-pillar={card.category}
            className="flex"
          >
            {card.content}
          </li>
        ))}
      </ul>
    </>
  );
}
