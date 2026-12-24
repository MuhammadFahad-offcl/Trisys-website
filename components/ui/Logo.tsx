import { brand } from "@/content/site";
import { cn } from "@/lib/cn";

/** The three-piece TRISYS mark (design l. 253–257 colour, l. 992–996 mono). */
export function LogoMark({
  variant = "colour",
  className,
}: {
  variant?: "colour" | "mono-light";
  className?: string;
}) {
  const fills =
    variant === "colour"
      ? ["fill-deep-navy", "fill-warm-gold", "fill-forest-green"]
      : ["fill-canvas", "fill-canvas", "fill-canvas"];
  return (
    <svg
      width="36"
      height="32"
      viewBox="0 0 120 104"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <polygon points="0,104 42,31 56,55 28,104" className={fills[0]} />
      <polygon points="48,21 60,0 106,80 78,80" className={fills[1]} />
      <polygon points="36,104 50,80 106,80 120,104" className={fills[2]} />
    </svg>
  );
}

/** Mark + wordmark. The visible text is the link's name; the tagline needs a wide screen. */
export function Logo({
  tone = "dark",
  className,
}: {
  /** "dark" = navy text on light surfaces (header); "light" = white text on navy (footer). */
  tone?: "dark" | "light";
  className?: string;
}) {
  return (
    <span className={cn("flex items-center gap-3", className)}>
      <LogoMark
        variant={tone === "dark" ? "colour" : "mono-light"}
        className={
          tone === "dark"
            ? "transition-transform duration-surface-enter motion-safe:group-hover:scale-105"
            : undefined
        }
      />
      <span className="flex flex-col">
        <span
          className={cn(
            "font-wordmark text-wordmark leading-none uppercase",
            tone === "dark" ? "text-deep-navy" : "text-on-deep-navy",
          )}
        >
          {brand.name}
        </span>
        <span
          className={cn(
            "mt-1 hidden font-wordmark text-wordmark-sub leading-none uppercase lg:block",
            tone === "dark" ? "text-on-surface-muted" : "text-outline",
          )}
        >
          {brand.tagline}
        </span>
      </span>
    </span>
  );
}
