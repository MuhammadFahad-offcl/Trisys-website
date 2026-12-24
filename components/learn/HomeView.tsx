"use client";

import { ArrowUp, Eye, Search } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { homeToolIds, personas, sampleNote, toolById, tools } from "@/content/learn/tools";
import { cn } from "@/lib/cn";

import { ImpactStrip } from "./ImpactStrip";
import { useLearn } from "./LearnProvider";
import { MicButton } from "./MicButton";
import { RoleSwitcher } from "./RoleSwitcher";
import { SavedCard } from "./SavedCard";
import { card, iconButton, sectionTitle, textButton } from "./styles";
import { ToolCard } from "./ToolCard";

function PromptBar() {
  const { role, ask, openTool } = useLearn();
  const [text, setText] = useState("");
  const query = text.trim().toLowerCase();
  const matches =
    query.length < 2
      ? []
      : tools.filter(({ name, output }) => `${name} ${output}`.toLowerCase().includes(query));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (query) ask(text.trim());
  };

  return (
    <form role="search" onSubmit={submit}>
      <div
        className={cn(
          card,
          "flex items-center gap-1 border-slate-400 py-1 pr-1 pl-4 focus-within:border-indigo-600 focus-within:outline-2 focus-within:outline-indigo-600",
        )}
      >
        <Search aria-hidden="true" size={19} className="shrink-0 text-slate-500" />
        <input
          type="text"
          enterKeyHint="send"
          aria-label="Ask anything or pick a tool"
          placeholder="Ask anything or pick a tool..."
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="min-h-12 min-w-0 flex-1 bg-transparent px-2 text-base text-ellipsis text-slate-900 outline-none placeholder:text-slate-500"
        />
        {query ? (
          <button type="submit" aria-label="Ask" className={iconButton("primary")}>
            <ArrowUp aria-hidden="true" size={21} />
          </button>
        ) : (
          <MicButton sample={personas[role].starters[0]} onText={setText} />
        )}
      </div>
      {matches.length > 0 ? (
        <ul aria-label="Matching tools" className="mt-2 flex flex-wrap gap-2">
          {matches.slice(0, 3).map(({ id, name }) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => openTool(id)}
                className={cn(textButton(), "border border-slate-200 bg-white px-3")}
              >
                Open {name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}

export function HomeView() {
  const { role, library, openTool } = useLearn();
  const persona = personas[role];
  const recent = library.filter((item) => item.role === role).slice(0, 3);

  return (
    <div className="space-y-7">
      <header className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Hello, {persona.name.split(" ")[0]}
            </h1>
            <p className="mt-1 text-base text-slate-600">{persona.greeting}</p>
          </div>
          <Link href="/learn/landing" aria-label="Landing page preview" className={iconButton()}>
            <Eye aria-hidden="true" size={21} />
          </Link>
        </div>
        <RoleSwitcher />
        <PromptBar />
      </header>

      <section aria-labelledby="home-tools">
        <h2 id="home-tools" className={sectionTitle}>
          Start something
        </h2>
        <ul className="mt-3 grid grid-cols-2 gap-3">
          {homeToolIds.map((id) => (
            <li key={id}>
              <ToolCard tool={toolById(id)} layout="tile" />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="home-impact">
        <h2 id="home-impact" className={cn(sectionTitle, "mb-2")}>
          Impact so far
        </h2>
        <ImpactStrip />
      </section>

      <section aria-labelledby="home-recent">
        <div className="flex items-center justify-between">
          <h2 id="home-recent" className={sectionTitle}>
            Continue recent work
          </h2>
          <a href="#library" className={cn(textButton(), "-mr-2")}>
            See all
          </a>
        </div>
        {recent.length > 0 ? (
          <ul className="mt-2 space-y-3">
            {recent.map((item) => (
              <li key={item.id}>
                <SavedCard item={item} onOpen={() => openTool(item.toolId, item)} />
              </li>
            ))}
          </ul>
        ) : (
          <p className={cn(card, "mt-2 p-5 text-base text-slate-600")}>
            Nothing saved yet. Pick a tool above, and what you save appears here.
          </p>
        )}
      </section>

      <p className="text-sm text-slate-600">{sampleNote}</p>
    </div>
  );
}
