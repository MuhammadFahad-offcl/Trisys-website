import { cn } from "@/lib/cn";

/**
 * Angled band between sections (design l. 440–447 and six more instances).
 * The wrapper takes the *next* section's colour; the polygons draw the
 * *previous* section's colour with a 6 px accent slash.
 */
export type DividerSurface = "canvas" | "mist" | "deep-navy" | "forest-green";
export type DividerAccent = "warm-gold" | "forest-green";

// Full class names so Tailwind can see them at build time.
const backgroundClass: Record<DividerSurface, string> = {
  canvas: "bg-canvas",
  mist: "bg-mist",
  "deep-navy": "bg-deep-navy",
  "forest-green": "bg-forest-green",
};

const fillClass: Record<DividerSurface | DividerAccent, string> = {
  canvas: "fill-canvas",
  mist: "fill-mist",
  "deep-navy": "fill-deep-navy",
  "forest-green": "fill-forest-green",
  "warm-gold": "fill-warm-gold",
};

/** The seven dividers used in the design, in page order. */
export const DESIGN_DIVIDERS = [
  { from: "deep-navy", to: "canvas", accent: "warm-gold" },
  { from: "canvas", to: "deep-navy", accent: "warm-gold" },
  { from: "deep-navy", to: "mist", accent: "forest-green" },
  { from: "mist", to: "canvas", accent: "warm-gold" },
  { from: "canvas", to: "forest-green", accent: "warm-gold" },
  { from: "forest-green", to: "mist", accent: "warm-gold" },
  { from: "mist", to: "deep-navy", accent: "warm-gold" },
] as const satisfies ReadonlyArray<{
  from: DividerSurface;
  to: DividerSurface;
  accent: DividerAccent;
}>;

export function SectionDivider({
  from,
  to,
  accent,
}: {
  from: DividerSurface;
  to: DividerSurface;
  accent: DividerAccent;
}) {
  return (
    <div
      className={cn("leading-none", backgroundClass[to])}
      aria-hidden="true"
      data-divider={`${from}-${to}`}
    >
      <svg
        viewBox="0 0 1440 48"
        preserveAspectRatio="none"
        className="block h-10 w-full"
        focusable="false"
      >
        <polygon points="0,0 1440,0 1440,48 1360,48 1332,0 0,0" className={fillClass[from]} />
        <polygon points="0,0 120,0 92,48 0,48" className={fillClass[from]} />
        <polygon points="120,0 126,0 98,48 92,48" className={fillClass[accent]} />
      </svg>
    </div>
  );
}
