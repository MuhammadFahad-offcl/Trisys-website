"use client";

import { roles } from "@/content/learn/tools";
import { cn } from "@/lib/cn";

import { useLearn } from "./LearnProvider";

/** Teacher, Student or Admin. Changes the greeting, the recent work and the chat starters. */
export function RoleSwitcher() {
  const { role, setRole } = useLearn();
  return (
    <fieldset className="grid grid-cols-3 rounded-full border border-slate-200 bg-slate-100 p-1">
      <legend className="sr-only">Your role</legend>
      {roles.map((option) => (
        <label
          key={option}
          className={cn(
            "flex min-h-11 cursor-pointer items-center justify-center rounded-full text-sm font-semibold transition-colors duration-150",
            "has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-indigo-600",
            option === role
              ? "bg-white text-indigo-700 shadow-sm"
              : "text-slate-600 hover:text-slate-900",
          )}
        >
          <input
            type="radio"
            name="role"
            value={option}
            checked={option === role}
            onChange={() => setRole(option)}
            className="sr-only"
          />
          {option}
        </label>
      ))}
    </fieldset>
  );
}
