import { tickerCopy } from "@/content/site";
import { cn } from "@/lib/cn";

function TickerRow({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul className="flex items-center gap-8 px-4" aria-hidden={hidden || undefined}>
      {tickerCopy.items.map((item) => (
        <li key={item.text} className={cn("whitespace-nowrap", item.accent && "text-warm-gold")}>
          {item.accent ? (
            <>
              <span aria-hidden="true">◆ </span>
              {item.text}
            </>
          ) : (
            item.text
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * Capabilities marquee (design l. 416–438, ARD FR-3). CSS-only: pauses on hover
 * and focus, stops under reduced motion. The duplicate row exists only for the
 * seamless loop and is hidden from assistive tech. The pause/play button
 * (owner Q10) is added with the other interactions in Phase 4.
 */
export function CapabilityTicker() {
  return (
    <section
      aria-label={tickerCopy.label}
      data-section="ticker"
      className="overflow-hidden border-y border-deep-navy-hover bg-deep-navy py-2.5 text-on-deep-navy select-none"
    >
      <div className="trisys-ticker-track font-label text-label-sm tracking-wider">
        <TickerRow />
        <TickerRow hidden />
      </div>
    </section>
  );
}
