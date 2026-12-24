import type { Category } from "@/content/learn/tools";
import { cn } from "@/lib/cn";

/** Shared looks of the /learn app. Every interactive element is at least 44 px tall. */
export const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";

/**
 * Colours and sizes are chosen here and not overridden at the call site: between two
 * conflicting utilities, the order in the stylesheet decides and not the order in `class`.
 */
const buttonTones = {
  primary:
    "bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-500",
  secondary: "border border-slate-300 bg-white text-slate-900 hover:bg-slate-50",
  success: "bg-emerald-700 text-white hover:bg-emerald-800",
} as const;

const buttonSizes = {
  md: "min-h-12 px-5 text-base",
  /** For narrow places: rows of buttons and the header. */
  sm: "min-h-11 px-3 text-sm whitespace-nowrap",
} as const;

export const button = (
  tone: keyof typeof buttonTones = "primary",
  size: keyof typeof buttonSizes = "md",
) =>
  cn(
    "inline-flex items-center justify-center gap-2 rounded-xl font-semibold",
    "transition duration-150 motion-safe:active:scale-[0.98] disabled:cursor-not-allowed",
    buttonTones[tone],
    buttonSizes[size],
    focus,
  );

const iconTones = {
  quiet: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  primary:
    "bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-500",
} as const;

export const iconButton = (tone: keyof typeof iconTones = "quiet") =>
  cn(
    "inline-flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors duration-150",
    iconTones[tone],
    focus,
  );

const textTones = {
  accent: "text-indigo-700 hover:bg-indigo-50",
  danger: "text-rose-700 hover:bg-rose-50",
} as const;

export const textButton = (tone: keyof typeof textTones = "accent") =>
  cn(
    "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold transition-colors duration-150",
    textTones[tone],
    focus,
  );

export const card = "rounded-2xl border border-slate-200 bg-white";

/** A card that can be tapped. */
export const tapCard = cn(
  card,
  "text-left transition duration-150 hover:border-slate-300 motion-safe:active:scale-[0.98]",
  focus,
);

export const pill = (active: boolean) =>
  cn(
    "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border px-4 text-sm font-semibold whitespace-nowrap",
    "transition-colors duration-150",
    active
      ? "border-indigo-600 bg-indigo-600 text-white"
      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
    focus,
  );

/** 16 px text, so that iPhones do not zoom in on focus. */
export const field =
  "w-full rounded-xl border border-slate-400 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-500 focus:border-indigo-600 focus:outline-2 focus:outline-indigo-600";

/** A row that scrolls sideways to the edges of the screen. */
export const swipeRow = cn(
  "-mx-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
);

export const sectionTitle = "font-display text-lg font-semibold text-slate-900";

/** One colour per category, the same everywhere a tool or its work appears. */
export const categoryTint: Record<Category, string> = {
  Planning: "bg-indigo-50 text-indigo-700",
  Teaching: "bg-sky-50 text-sky-700",
  Assessment: "bg-amber-50 text-amber-800",
  Communication: "bg-rose-50 text-rose-700",
  Data: "bg-emerald-50 text-emerald-700",
};
