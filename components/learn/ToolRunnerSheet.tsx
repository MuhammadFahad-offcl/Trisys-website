"use client";

import { Bookmark, BookmarkCheck, ChevronDown, PencilLine } from "lucide-react";
import { useId, useState } from "react";

import { documentFor } from "@/content/learn/documents";
import { titleOf } from "@/content/learn/titles";
import { refinements, toolById, tools, type Draft, type ToolId } from "@/content/learn/tools";
import { cn } from "@/lib/cn";

import { DocumentActions } from "./DocumentActions";
import { useLearn, type RunnerRequest } from "./LearnProvider";
import { MicButton } from "./MicButton";
import { Sheet } from "./Sheet";
import { StreamedDocument } from "./StreamedDocument";
import { field, button, pill, swipeRow, textButton } from "./styles";
import { ToolIcon } from "./ToolIcon";
import { goToTab } from "./useTab";

const steps = ["Tool", "Idea", "Result", "Refine", "Save"] as const;

function Progress({ step }: { step: number }) {
  return (
    <ol aria-label="Progress" className="mb-5 grid grid-cols-5 gap-1.5">
      {steps.map((name, index) => (
        <li
          key={name}
          aria-current={index === step ? "step" : undefined}
          className={cn(
            "border-t-4 pt-1.5 text-sm transition-colors duration-200",
            index <= step ? "border-indigo-600" : "border-slate-200",
            index === step ? "font-semibold text-indigo-700" : "text-slate-600",
          )}
        >
          {name}
          {index < step ? <span className="sr-only"> (done)</span> : null}
        </li>
      ))}
    </ol>
  );
}

/** Tool, idea, result, refine, save. Opens on the result for work that was saved before. */
export function ToolRunnerSheet({ request }: { request: RunnerRequest }) {
  const { closeRunner, save } = useLearn();
  const [toolId, setToolId] = useState<ToolId>(request.toolId);
  const [prompt, setPrompt] = useState(request.draft?.prompt ?? "");
  const [draft, setDraft] = useState<Draft | undefined>(request.draft);
  const [writing, setWriting] = useState(false);
  const [itemId, setItemId] = useState(request.draft?.id);
  const [saved, setSaved] = useState(request.draft !== undefined);
  const promptId = useId();
  const toolSelectId = useId();

  const tool = toolById(toolId);
  const text = draft ? documentFor(draft) : "";

  const generate = (next: Draft) => {
    setDraft(next);
    setWriting(true);
    setSaved(false);
  };

  const start = () => generate({ toolId, prompt: prompt.trim(), variant: "original" });

  const footer = !draft ? (
    <button
      type="submit"
      form={`${promptId}-form`}
      disabled={!prompt.trim()}
      className={cn(button(), "w-full")}
    >
      Create {tool.output.toLowerCase()}
    </button>
  ) : (
    <>
      <div role="group" aria-label="Refine the result" className={cn(swipeRow, "mb-2")}>
        {refinements.map(({ id, label }) => {
          const active = draft.variant === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              disabled={writing}
              // A second tap goes back to the original.
              onClick={() => generate({ ...draft, variant: active ? "original" : id })}
              className={cn(pill(active), "disabled:cursor-wait")}
            >
              {label}
              {id === "spanish" ? <span className="font-normal">(Spanish)</span> : null}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        {saved ? (
          <button
            type="button"
            onClick={() => {
              closeRunner();
              goToTab("library");
            }}
            className={cn(button("success", "sm"), "flex-1")}
          >
            <BookmarkCheck aria-hidden="true" size={19} />
            View in Library
          </button>
        ) : (
          <button
            type="button"
            disabled={writing}
            onClick={() => {
              setItemId(save(draft, itemId));
              setSaved(true);
            }}
            className={cn(button("primary", "sm"), "flex-1")}
          >
            <Bookmark aria-hidden="true" size={19} />
            Save to Library
          </button>
        )}
        <DocumentActions title={titleOf(draft)} text={text} />
      </div>
    </>
  );

  return (
    <Sheet title={tool.name} onClose={closeRunner} footer={footer} tall>
      <Progress step={!draft ? 1 : writing ? 2 : saved ? 4 : 3} />
      {!draft ? (
        <form
          id={`${promptId}-form`}
          onSubmit={(event) => {
            event.preventDefault();
            if (prompt.trim()) start();
          }}
          className="space-y-5"
        >
          <div>
            <label htmlFor={toolSelectId} className="mb-1.5 block text-sm font-semibold">
              Tool
            </label>
            <div className="flex items-center gap-3">
              <ToolIcon id={toolId} className="size-12" />
              <div className="relative min-w-0 flex-1">
                <select
                  id={toolSelectId}
                  value={toolId}
                  onChange={(event) => setToolId(event.target.value as ToolId)}
                  className={cn(field, "min-h-12 min-w-0 appearance-none pr-11")}
                >
                  {tools.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  size={20}
                  className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-slate-600"
                />
              </div>
            </div>
          </div>
          <div>
            <label htmlFor={promptId} className="mb-1.5 block text-sm font-semibold">
              What do you need?
            </label>
            <div className="relative">
              <textarea
                id={promptId}
                rows={4}
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="Topic, class level, anything to include"
                className={cn(field, "block resize-none pb-14")}
              />
              <div className="absolute right-1.5 bottom-1.5">
                <MicButton sample={tool.prompts[0]} onText={setPrompt} />
              </div>
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">Or start from an example</p>
            <ul className="space-y-2">
              {tool.prompts.map((example) => (
                <li key={example}>
                  <button
                    type="button"
                    aria-pressed={prompt === example}
                    onClick={() => setPrompt(example)}
                    className={cn(
                      pill(prompt === example),
                      "h-auto py-2.5 text-left leading-snug whitespace-normal",
                    )}
                  >
                    {example}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </form>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 text-base break-words text-slate-600">{draft.prompt}</p>
            <button
              type="button"
              onClick={() => {
                setDraft(undefined);
                setWriting(false);
              }}
              className={textButton()}
            >
              <PencilLine aria-hidden="true" size={16} />
              Edit
            </button>
          </div>
          <article className="learn-page rounded-2xl border border-slate-200 py-5 pr-4 pl-10">
            <StreamedDocument
              key={`${draft.toolId}-${draft.prompt}-${draft.variant}`}
              text={text}
              animate={writing}
              onDone={() => setWriting(false)}
            />
          </article>
          <p role="status" className="sr-only">
            {writing ? "Writing" : "Your result is ready"}
          </p>
        </div>
      )}
    </Sheet>
  );
}
