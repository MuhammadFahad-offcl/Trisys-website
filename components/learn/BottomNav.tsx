import {
  CircleUserRound,
  House,
  LayoutGrid,
  Library,
  MessageCircle,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/cn";

import { focus } from "./styles";
import type { TabId } from "./useTab";

const tabs: readonly { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: "home", label: "Home", icon: House },
  { id: "tools", label: "Tools", icon: LayoutGrid },
  { id: "chat", label: "Chat", icon: MessageCircle },
  { id: "library", label: "Library", icon: Library },
  { id: "account", label: "Account", icon: CircleUserRound },
];

export function BottomNav({ active }: { active: TabId }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-[430px] border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid h-16 grid-cols-5">
        {tabs.map(({ id, label, icon: Icon }) => {
          const current = id === active;
          return (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-full flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors duration-150",
                  current ? "text-indigo-700" : "text-slate-600 hover:text-slate-900",
                  focus,
                  "focus-visible:-outline-offset-2",
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-7 w-14 items-center justify-center rounded-full transition-colors duration-200",
                    current && "bg-indigo-100",
                  )}
                >
                  <Icon aria-hidden="true" size={21} strokeWidth={current ? 2.3 : 1.9} />
                </span>
                {label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
