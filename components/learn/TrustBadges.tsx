import { ShieldCheck } from "lucide-react";

import { compliance } from "@/content/learn/tools";
import { cn } from "@/lib/cn";

import { card } from "./styles";

export function TrustBadges() {
  return (
    <ul className="grid grid-cols-3 gap-2">
      {compliance.map(({ name, detail }) => (
        <li key={name} className={cn(card, "px-2 py-4 text-center")}>
          <ShieldCheck aria-hidden="true" size={22} className="mx-auto text-emerald-600" />
          <p className="mt-1.5 text-base font-semibold text-slate-900">{name}</p>
          <p className="text-sm leading-snug text-slate-600">{detail}</p>
        </li>
      ))}
    </ul>
  );
}
