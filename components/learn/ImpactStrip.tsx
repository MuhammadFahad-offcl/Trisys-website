import { impactMetrics } from "@/content/learn/tools";
import { cn } from "@/lib/cn";

import { card, focus, swipeRow } from "./styles";

export function ImpactStrip() {
  return (
    <ul
      aria-label="Impact metrics, sample figures"
      // Scrollable areas need to be reachable with the keyboard.
      tabIndex={0}
      className={cn(swipeRow, "snap-x snap-mandatory scroll-px-5 gap-3", focus)}
    >
      {impactMetrics.map(({ value, label, detail }) => (
        <li key={value} className={cn(card, "w-52 shrink-0 snap-start p-4")}>
          <p className="font-display text-xl font-bold whitespace-nowrap text-emerald-700">
            {value}
          </p>
          <p className="mt-1 text-base font-semibold text-slate-900">{label}</p>
          <p className="text-sm text-slate-600">{detail}</p>
        </li>
      ))}
    </ul>
  );
}
