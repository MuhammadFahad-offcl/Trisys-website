"use client";

import { ArrowUp, Bookmark, BookmarkCheck, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { documentFor } from "@/content/learn/documents";
import { titleOf } from "@/content/learn/titles";
import { personas, type Draft } from "@/content/learn/tools";
import { cn } from "@/lib/cn";

import { DocumentActions } from "./DocumentActions";
import { useLearn } from "./LearnProvider";
import { MicButton } from "./MicButton";
import { StreamedDocument } from "./StreamedDocument";
import { focus, iconButton, tapCard } from "./styles";
import { ViewTitle } from "./ViewTitle";

function Reply({ draft, writing }: { draft: Draft; writing: boolean }) {
  const { finishReply, save } = useLearn();
  const [savedId, setSavedId] = useState<string>();
  const text = documentFor(draft);
  return (
    <div className="max-w-[94%] rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 pt-3.5 pb-1">
      <StreamedDocument text={text} animate={writing} onDone={finishReply} level={2} />
      <div className={cn("mt-2 -ml-2 flex flex-wrap items-center", writing && "invisible")}>
        <DocumentActions compact title={titleOf(draft)} text={text} />
        <button
          type="button"
          disabled={savedId !== undefined}
          onClick={() => setSavedId(save(draft))}
          className={cn(
            "inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-700 transition-colors duration-150 enabled:hover:bg-slate-100 disabled:text-emerald-700",
            focus,
          )}
        >
          {savedId ? (
            <BookmarkCheck aria-hidden="true" size={17} />
          ) : (
            <Bookmark aria-hidden="true" size={17} />
          )}
          {savedId ? "Saved" : "Save"}
        </button>
      </div>
    </div>
  );
}

function InputBar() {
  const { role, ask, writingId } = useLearn();
  const [text, setText] = useState("");
  const ready = text.trim() !== "" && writingId === undefined;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        ask(text.trim());
        setText("");
      }}
      className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 mx-auto w-full max-w-[430px] border-t border-slate-200 bg-slate-50 px-4 py-2.5"
    >
      <div className="flex items-center gap-1 rounded-2xl border border-slate-400 bg-white p-1 pl-4 focus-within:border-indigo-600 focus-within:outline-2 focus-within:outline-indigo-600">
        <input
          type="text"
          enterKeyHint="send"
          aria-label="Your message"
          placeholder="Ask anything"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-500"
        />
        <MicButton sample={personas[role].starters[0]} onText={setText} />
        <button type="submit" aria-label="Send" disabled={!ready} className={iconButton("primary")}>
          <ArrowUp aria-hidden="true" size={21} />
        </button>
      </div>
    </form>
  );
}

export function ChatView() {
  const { role, messages, writingId, ask, clearChat } = useLearn();
  const lastQuestion = useRef<HTMLParagraphElement>(null);

  // A new question moves to the top, so that its answer is read from the start.
  useEffect(() => {
    if (messages.length > 0) lastQuestion.current?.scrollIntoView({ block: "start" });
  }, [messages.length]);

  return (
    <div className="pb-24">
      {messages.length === 0 ? (
        <div className="space-y-6">
          <ViewTitle title="Chat" detail="Ask a question, or start with one of these." />
          <ul aria-label={`Ideas for a ${role.toLowerCase()}`} className="space-y-3">
            {personas[role].starters.map((starter) => (
              <li key={starter}>
                <button
                  type="button"
                  onClick={() => ask(starter)}
                  className={cn(
                    tapCard,
                    "min-h-14 w-full px-4 py-3 text-base font-semibold text-slate-800",
                  )}
                >
                  {starter}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">Chat</h1>
            <button
              type="button"
              onClick={clearChat}
              aria-label="New chat"
              className={iconButton()}
            >
              <RotateCcw aria-hidden="true" size={20} />
            </button>
          </div>
          <ol aria-label="Conversation" className="mt-4 space-y-4">
            {messages.map((message, index) =>
              message.from === "user" ? (
                <li key={message.id} className="flex justify-end">
                  <p
                    ref={index === messages.length - 2 ? lastQuestion : undefined}
                    className="max-w-[85%] scroll-mt-4 rounded-2xl rounded-br-md bg-indigo-600 px-4 py-3 text-base break-words text-white"
                  >
                    <span className="sr-only">You: </span>
                    {message.text}
                  </p>
                </li>
              ) : (
                <li key={message.id}>
                  <Reply draft={message.draft} writing={message.id === writingId} />
                </li>
              ),
            )}
          </ol>
          <p role="status" className="sr-only">
            {writingId ? "Writing a reply" : "Reply ready"}
          </p>
        </>
      )}
      <InputBar />
    </div>
  );
}
