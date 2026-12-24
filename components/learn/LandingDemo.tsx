"use client";

import { useState } from "react";

import { documentFor } from "@/content/learn/documents";
import type { Draft } from "@/content/learn/tools";
import { cn } from "@/lib/cn";

import { StreamedDocument } from "./StreamedDocument";
import { pill, swipeRow } from "./styles";

const examples: readonly (Draft & { label: string })[] = [
  {
    label: "Plan a lesson",
    toolId: "lesson",
    prompt: "Lesson plan on ecosystems for Grade 7",
    variant: "simple",
  },
  {
    label: "Write a quiz",
    toolId: "quiz",
    prompt: "Quiz on photosynthesis for Grade 7",
    variant: "simple",
  },
  {
    label: "Tell families",
    toolId: "newsletter",
    prompt: "Newsletter about the science fair",
    variant: "simple",
  },
];

/** The product at work, on the first screen: tap a task and watch it being written. */
export function LandingDemo() {
  const [chosen, setChosen] = useState(0);
  const [touched, setTouched] = useState(false);
  const example = examples[chosen] ?? examples[0]!;
  return (
    <div>
      <div role="group" aria-label="Try an example" className={swipeRow}>
        {examples.map(({ label }, index) => (
          <button
            key={label}
            type="button"
            aria-pressed={index === chosen}
            onClick={() => {
              setChosen(index);
              setTouched(true);
            }}
            className={cn(pill(index === chosen), "px-3.5")}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="learn-page mt-3 h-72 overflow-hidden rounded-2xl border border-slate-200 py-5 pr-4 pl-10">
        <p className="mb-3 text-sm font-semibold text-indigo-700">“{example.prompt}”</p>
        <StreamedDocument key={chosen} text={documentFor(example)} animate={touched} level={2} />
      </div>
    </div>
  );
}
