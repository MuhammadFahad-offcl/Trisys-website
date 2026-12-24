"use client";

import { ChevronRight } from "lucide-react";

import type { Tool } from "@/content/learn/tools";
import { cn } from "@/lib/cn";

import { useLearn } from "./LearnProvider";
import { tapCard } from "./styles";
import { ToolIcon } from "./ToolIcon";

/** `tile` for the grid on Home, `row` for lists. */
export function ToolCard({ tool, layout }: { tool: Tool; layout: "tile" | "row" }) {
  const { openTool } = useLearn();
  const row = layout === "row";
  return (
    <button
      type="button"
      onClick={() => openTool(tool.id)}
      className={cn(
        tapCard,
        "flex w-full p-4",
        row ? "items-center gap-4" : "h-full flex-col items-start gap-3",
      )}
    >
      <ToolIcon id={tool.id} />
      <span className="min-w-0 flex-1">
        <span className="block text-base font-semibold text-slate-900">{tool.name}</span>
        <span className="mt-0.5 block text-sm leading-snug text-slate-600">{tool.description}</span>
      </span>
      {row ? (
        <ChevronRight aria-hidden="true" size={20} className="shrink-0 text-slate-400" />
      ) : null}
    </button>
  );
}
