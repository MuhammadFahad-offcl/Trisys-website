import { tickerCopy } from "@/content/site";
import { cn } from "@/lib/cn";

import { TickerMarquee } from "./TickerMarquee";

function TickerRow({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul
      className="flex min-w-[100vw] shrink-0 items-center justify-around gap-8 px-4"
      aria-hidden={hidden || undefined}
    >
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
 * Capabilities marquee (design l. 416–438, ARD FR-3). The movement is CSS: it
 * pauses on hover or with its button and stops under reduced motion. The duplicate row exists only
 * for the seamless loop and is hidden from assistive tech. Each row is at least as wide as
 * the window, or the loop would show a gap.
 */
export function CapabilityTicker() {
  return (
    <section
      aria-label={tickerCopy.label}
      data-section="ticker"
      className="border-y border-deep-navy-hover bg-deep-navy text-on-deep-navy select-none"
    >
      <TickerMarquee pauseLabel={tickerCopy.pause} playLabel={tickerCopy.play}>
        <TickerRow />
        <TickerRow hidden />
      </TickerMarquee>
    </section>
  );
}
