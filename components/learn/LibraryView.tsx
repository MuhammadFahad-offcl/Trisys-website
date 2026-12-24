"use client";

import { PencilLine, Search, Trash2 } from "lucide-react";
import { useState } from "react";

import { documentFor } from "@/content/learn/documents";
import { titleOf } from "@/content/learn/titles";
import { toolById, type SavedItem } from "@/content/learn/tools";
import { cn } from "@/lib/cn";

import { DocumentActions } from "./DocumentActions";
import { DocumentBody } from "./DocumentBody";
import { FilterPills } from "./FilterPills";
import { useLearn } from "./LearnProvider";
import { SavedCard } from "./SavedCard";
import { Sheet } from "./Sheet";
import { card, field, button, textButton } from "./styles";
import { ViewTitle } from "./ViewTitle";

function Preview({ item, onClose }: { item: SavedItem; onClose: () => void }) {
  const { openTool, remove } = useLearn();
  const text = documentFor(item);
  return (
    <Sheet
      title={titleOf(item)}
      onClose={onClose}
      footer={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              openTool(item.toolId, item);
            }}
            className={cn(button(), "basis-full")}
          >
            <PencilLine aria-hidden="true" size={18} />
            Resume in {toolById(item.toolId).name}
          </button>
          <DocumentActions title={titleOf(item)} text={text} />
        </div>
      }
    >
      <p className="mb-4 text-sm text-slate-600">{[...item.tags, item.savedAt].join(" · ")}</p>
      <article className="learn-page rounded-2xl border border-slate-200 py-5 pr-4 pl-10">
        <DocumentBody text={text} />
      </article>
      <button
        type="button"
        onClick={() => {
          onClose();
          remove(item.id);
        }}
        className={cn(textButton("danger"), "mt-4 -ml-2")}
      >
        <Trash2 aria-hidden="true" size={16} />
        Delete from Library
      </button>
    </Sheet>
  );
}

export function LibraryView() {
  const { library } = useLearn();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("All");
  const [openId, setOpenId] = useState<string>();

  const kinds = ["All", ...new Set(library.map((item) => toolById(item.toolId).output))];
  // Deleting the last item of a kind removes its filter.
  const activeKind = kinds.includes(kind) ? kind : "All";
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = library.filter((item) => {
    const haystack = [titleOf(item), ...item.tags].join(" ").toLowerCase();
    return (
      (activeKind === "All" || toolById(item.toolId).output === activeKind) &&
      words.every((word) => haystack.includes(word))
    );
  });
  const open = library.find((item) => item.id === openId);

  return (
    <div className="space-y-4">
      <ViewTitle title="Library" detail="Everything you saved, ready to reuse." />
      <div className="relative">
        <Search
          aria-hidden="true"
          size={19}
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-500"
        />
        <input
          type="search"
          aria-label="Search your library"
          placeholder="Search by topic, subject or grade"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className={cn(field, "min-h-12 pl-11")}
        />
      </div>
      <FilterPills label="Type of work" options={kinds} value={activeKind} onChange={setKind} />
      <p role="status" className="text-sm text-slate-600">
        {shown.length} {shown.length === 1 ? "item" : "items"}
      </p>
      {shown.length > 0 ? (
        <ul className="space-y-3">
          {shown.map((item) => (
            <li key={item.id}>
              <SavedCard item={item} onOpen={() => setOpenId(item.id)} />
            </li>
          ))}
        </ul>
      ) : (
        <div className={cn(card, "p-5")}>
          <p className="text-base text-slate-700">
            {library.length === 0
              ? "Your library is empty. Save something from any tool and it appears here."
              : "Nothing matches. Try another word, or show everything."}
          </p>
          {library.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setKind("All");
              }}
              className={cn(textButton(), "mt-2 -ml-2")}
            >
              Show everything
            </button>
          ) : (
            <a href="#tools" className={cn(textButton(), "mt-2 -ml-2")}>
              Go to Tools
            </a>
          )}
        </div>
      )}
      {open ? <Preview item={open} onClose={() => setOpenId(undefined)} /> : null}
    </div>
  );
}
