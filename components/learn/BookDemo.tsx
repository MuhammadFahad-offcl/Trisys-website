"use client";

import { CircleCheck } from "lucide-react";
import { useId, useState, type FormEvent } from "react";

import { cn } from "@/lib/cn";

import { Sheet } from "./Sheet";
import { field, button } from "./styles";

const fields = [
  {
    name: "name",
    label: "Your name",
    type: "text",
    autoComplete: "name",
    error: "Enter your name.",
  },
  {
    name: "email",
    label: "Work email",
    type: "email",
    autoComplete: "email",
    error: "Enter an email address, such as name@school.org.",
  },
  {
    name: "school",
    label: "School or district",
    type: "text",
    autoComplete: "organization",
    error: "Enter your school or district.",
  },
] as const;

type FieldName = (typeof fields)[number]["name"];

const isValid = (name: FieldName, value: string) =>
  name === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) : value !== "";

function DemoSheet({ onClose }: { onClose: () => void }) {
  const [invalid, setInvalid] = useState<readonly FieldName[]>([]);
  const [sent, setSent] = useState(false);
  const id = useId();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const wrong = fields
      .map(({ name }) => name)
      .filter((name) => !isValid(name, String(data.get(name)).trim()));
    setInvalid(wrong);
    if (wrong[0]) form.querySelector<HTMLInputElement>(`[name="${wrong[0]}"]`)?.focus();
    else setSent(true);
  };

  return (
    <Sheet title="Book a demo" onClose={onClose}>
      {sent ? (
        <div role="status" className="py-4 text-center">
          <CircleCheck aria-hidden="true" size={44} className="mx-auto text-emerald-600" />
          <p className="mt-3 font-display text-xl font-semibold">That’s all we need</p>
          <p className="mt-2 text-base text-slate-600">
            In the finished product, this is where you would pick a time. This preview did not send
            or store your details.
          </p>
          <button
            type="button"
            onClick={onClose}
            className={cn(button("secondary"), "mt-6 w-full")}
          >
            Done
          </button>
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="space-y-4">
          <p className="text-base text-slate-600">
            A 30-minute walkthrough for schools and districts, using your own subjects.
          </p>
          {fields.map(({ name, label, error, ...input }) => {
            const wrong = invalid.includes(name);
            return (
              <div key={name}>
                <label htmlFor={`${id}-${name}`} className="mb-1.5 block text-sm font-semibold">
                  {label}
                </label>
                <input
                  id={`${id}-${name}`}
                  name={name}
                  {...input}
                  aria-invalid={wrong}
                  aria-describedby={wrong ? `${id}-${name}-error` : undefined}
                  className={cn(field, "min-h-12", wrong && "border-rose-600")}
                />
                {wrong ? (
                  <p id={`${id}-${name}-error`} className="mt-1.5 text-sm text-rose-700">
                    {error}
                  </p>
                ) : null}
              </div>
            );
          })}
          <button type="submit" className={cn(button(), "w-full")}>
            Request a demo
          </button>
        </form>
      )}
    </Sheet>
  );
}

/** The button and the form it opens. */
export function BookDemo({ className = button() }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>
        Book a Demo
      </button>
      {open ? <DemoSheet onClose={() => setOpen(false)} /> : null}
    </>
  );
}
