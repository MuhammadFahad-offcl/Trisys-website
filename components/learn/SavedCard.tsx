import type { SavedItem } from "@/content/learn/tools";
import { titleOf } from "@/content/learn/titles";
import { cn } from "@/lib/cn";

import { tapCard } from "./styles";
import { ToolIcon } from "./ToolIcon";

/** One piece of saved work in a list. */
export function SavedCard({ item, onOpen }: { item: SavedItem; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(tapCard, "flex w-full items-start gap-4 p-4")}
    >
      <ToolIcon id={item.toolId} />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-base leading-snug font-semibold break-words text-slate-900">
          {titleOf(item)}
        </span>
        <span className="mt-1 block text-sm text-slate-600">
          {[...item.tags, item.savedAt].join(" · ")}
        </span>
      </span>
    </button>
  );
}
