"use client";

import { useState } from "react";

import { categories, tools, type Category } from "@/content/learn/tools";

import { FilterPills } from "./FilterPills";
import { ToolCard } from "./ToolCard";
import { ViewTitle } from "./ViewTitle";

export function ToolsView() {
  const [category, setCategory] = useState<Category | "All">("All");
  const shown = tools.filter((tool) => category === "All" || tool.category === category);
  return (
    <div className="space-y-4">
      <ViewTitle title="Tools" detail="Say what you need. Refine it, then save it." />
      <FilterPills
        label="Tool category"
        options={["All", ...categories]}
        value={category}
        onChange={setCategory}
      />
      <ul className="space-y-3">
        {shown.map((tool) => (
          <li key={tool.id}>
            <ToolCard tool={tool} layout="row" />
          </li>
        ))}
      </ul>
    </div>
  );
}
