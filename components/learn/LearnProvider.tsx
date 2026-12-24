"use client";

import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";

import {
  savedWork,
  toolById,
  toolForPrompt,
  type Draft,
  type Role,
  type SavedItem,
  type ToolId,
} from "@/content/learn/tools";

import { goToTab } from "./useTab";

export type ChatMessage =
  { id: string; from: "user"; text: string } | { id: string; from: "assistant"; draft: Draft };

/** What the tool runner opens with. A draft with a prompt opens on its result. */
export interface RunnerRequest {
  toolId: ToolId;
  draft?: SavedItem;
}

interface LearnState {
  role: Role;
  setRole: (role: Role) => void;
  library: readonly SavedItem[];
  /** Adds the draft, or replaces the item it came from. Returns the item's id. */
  save: (draft: Draft, id?: string) => string;
  remove: (id: string) => void;
  runner: RunnerRequest | undefined;
  openTool: (toolId: ToolId, draft?: SavedItem) => void;
  closeRunner: () => void;
  messages: readonly ChatMessage[];
  /** The reply that is still being written. */
  writingId: string | undefined;
  finishReply: () => void;
  /** Sends a message and shows the chat. */
  ask: (text: string) => void;
  clearChat: () => void;
}

const LearnContext = createContext<LearnState | undefined>(undefined);

export function useLearn(): LearnState {
  const state = useContext(LearnContext);
  if (!state) throw new Error("useLearn needs a LearnProvider around it");
  return state;
}

/** All state of the prototype. It lives in memory: a reload starts over. */
export function LearnProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>("Teacher");
  const [library, setLibrary] = useState(savedWork);
  const [runner, setRunner] = useState<RunnerRequest>();
  const [messages, setMessages] = useState<readonly ChatMessage[]>([]);
  const [writingId, setWritingId] = useState<string>();
  const counter = useRef(0);

  const state = useMemo<LearnState>(() => {
    const nextId = () => `n${(counter.current += 1)}`;
    return {
      role,
      setRole,
      library,
      save: (draft, id = nextId()) => {
        setLibrary((items) => {
          const previous = items.find((item) => item.id === id);
          const item = {
            tags: [toolById(draft.toolId).category],
            role,
            ...previous,
            ...draft,
            id,
            savedAt: "Just now",
          };
          return [item, ...items.filter((other) => other.id !== id)];
        });
        return id;
      },
      remove: (id) => setLibrary((items) => items.filter((item) => item.id !== id)),
      runner,
      openTool: (toolId, draft) => {
        if (toolId === "chat" && !draft) goToTab("chat");
        else setRunner({ toolId, draft });
      },
      closeRunner: () => setRunner(undefined),
      messages,
      writingId,
      finishReply: () => setWritingId(undefined),
      ask: (text) => {
        const question = nextId();
        const reply = nextId();
        setMessages((all) => [
          ...all,
          { id: question, from: "user", text },
          {
            id: reply,
            from: "assistant",
            draft: { toolId: toolForPrompt(text), prompt: text, variant: "original" },
          },
        ]);
        setWritingId(reply);
        goToTab("chat");
      },
      clearChat: () => {
        setMessages([]);
        setWritingId(undefined);
      },
    };
  }, [role, library, runner, messages, writingId]);

  return <LearnContext value={state}>{children}</LearnContext>;
}
