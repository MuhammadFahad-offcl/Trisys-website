"use client";

import { Check } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";

import { cn } from "@/lib/cn";

import { card, focus } from "./styles";

const audiences = [
  {
    id: "teachers",
    label: "Teachers",
    title: "Tomorrow’s lesson, planned tonight in minutes",
    points: [
      "Plans, slides and worksheets from one sentence",
      "Quizzes with an answer rubric, ready to print",
      "The same task at three levels for mixed classes",
    ],
  },
  {
    id: "students",
    label: "Students",
    title: "Help that shows the steps, not just the answer",
    points: [
      "Works through homework one step at a time",
      "Practice quizzes on the topic you choose",
      "Simpler wording or Spanish with one tap",
    ],
  },
  {
    id: "admins",
    label: "Admins",
    title: "Know which students need a call this week",
    points: [
      "Attendance check-in lists in plain language",
      "Results across classes without a spreadsheet",
      "Letters to families, ready to send",
    ],
  },
] as const;

/** Tabs following the ARIA pattern: arrow keys move between them. */
export function LandingRoles() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const audience = audiences[active] ?? audiences[0];

  const onKeyDown = (event: KeyboardEvent) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!move) return;
    event.preventDefault();
    const next = (active + move + audiences.length) % audiences.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className={cn(card, "mt-5 overflow-hidden")}>
      <div
        role="tablist"
        aria-label="Who it is for"
        onKeyDown={onKeyDown}
        className="grid grid-cols-3 border-b border-slate-200"
      >
        {audiences.map(({ id, label }, index) => {
          const selected = index === active;
          return (
            <button
              key={id}
              ref={(element) => {
                tabs.current[index] = element;
              }}
              id={`tab-${id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="role-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(index)}
              className={cn(
                "min-h-12 border-b-2 text-base font-semibold transition-colors duration-150",
                selected
                  ? "border-indigo-600 text-indigo-700"
                  : "border-transparent text-slate-600 hover:text-slate-900",
                focus,
                "focus-visible:-outline-offset-2",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
      <div id="role-panel" role="tabpanel" aria-labelledby={`tab-${audience.id}`} className="p-5">
        <h3 className="font-display text-lg font-semibold text-balance text-slate-900">
          {audience.title}
        </h3>
        <ul className="mt-4 space-y-3">
          {audience.points.map((point) => (
            <li key={point} className="flex gap-3 text-base text-slate-700">
              <Check aria-hidden="true" size={20} className="mt-0.5 shrink-0 text-emerald-600" />
              {point}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
