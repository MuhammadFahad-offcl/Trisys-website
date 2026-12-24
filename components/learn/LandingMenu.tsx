"use client";

import { Menu } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/cn";

import { Sheet } from "./Sheet";
import { focus, iconButton } from "./styles";

const links = [
  { href: "#impact", label: "Impact" },
  { href: "#roles", label: "Who it is for" },
  { href: "#pricing", label: "Pricing" },
  { href: "#trust", label: "Privacy and trust" },
  { href: "/learn", label: "Open the app" },
];

export function LandingMenu() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={iconButton()}
      >
        <Menu aria-hidden="true" size={23} />
      </button>
      {open ? (
        <Sheet title="Menu" onClose={() => setOpen(false)}>
          <nav aria-label="Page">
            <ul className="divide-y divide-slate-200">
              {links.map(({ href, label }) => (
                <li key={href}>
                  <a
                    href={href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex min-h-14 items-center text-lg font-semibold text-slate-900 hover:text-indigo-700",
                      focus,
                    )}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </Sheet>
      ) : null}
    </>
  );
}
