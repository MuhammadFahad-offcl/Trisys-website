import { heroCopy } from "@/content/site";

const copy = heroCopy.diagram;

/**
 * Animated three-piece system card (design l. 339–410). Server Component: all
 * motion is CSS (globals.css) and stops under prefers-reduced-motion. The
 * pointer tilt and telemetry cycling are added in Phase 4.
 */
export function HeroSystemDiagram() {
  return (
    <div
      data-hero-card
      className="relative w-full max-w-[440px] overflow-hidden border border-outline-subtle bg-canvas p-6 transition-transform duration-300 ease-out"
    >
      {/* Scan beam (l. 343) */}
      <div
        className="trisys-scan-beam pointer-events-none absolute inset-x-0 top-0 z-20 h-12 bg-gradient-to-b from-warm-gold/0 via-warm-gold/25 to-warm-gold/0"
        aria-hidden="true"
      />

      <div className="relative z-10 mb-4 flex items-center justify-between gap-2 border-b border-outline-subtle pb-3">
        <span className="font-label text-label-sm text-deep-navy">
          {copy.cardTitle} <span className="text-on-surface-muted">· {copy.illustrativeLabel}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-forest-green">
          <span className="trisys-live-indicator size-2 bg-forest-green" aria-hidden="true" />
          <span data-telemetry className="tabular-nums">
            {copy.telemetry[0]}
          </span>
        </span>
      </div>

      <svg
        viewBox="0 0 380 310"
        className="relative z-10 h-auto w-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={copy.svgLabel}
      >
        {/* 60-degree grid lines */}
        <g className="stroke-outline-subtle" strokeWidth="1">
          <line x1="20" y1="270" x2="176" y2="0" />
          <line x1="360" y1="270" x2="204" y2="0" />
          <line x1="20" y1="270" x2="360" y2="270" />
        </g>

        {/* Flow lines */}
        <path
          d="M 105 180 L 148 106"
          className="trisys-flow-line stroke-deep-navy"
          strokeWidth="2.2"
        />
        <path
          d="M 225 130 L 258 188"
          className="trisys-flow-line stroke-warm-gold"
          strokeWidth="2.2"
        />
        <path
          d="M 145 232 L 245 232"
          className="trisys-flow-line stroke-forest-green"
          strokeWidth="2.2"
        />

        {/* Data packets: CSS-driven along the same straight paths (see globals.css) */}
        <rect
          width="7"
          height="7"
          className="trisys-packet trisys-packet-1 fill-deep-navy"
          data-packet
        />
        <rect
          width="7"
          height="7"
          className="trisys-packet trisys-packet-2 fill-warm-gold"
          data-packet
        />
        <rect
          width="7"
          height="7"
          className="trisys-packet trisys-packet-3 fill-forest-green"
          data-packet
        />

        {/* The three pieces */}
        <g className="trisys-piece-navy">
          <polygon points="44,258 134,102 162,150 99,258" className="fill-deep-navy" />
          <line
            x1="44"
            y1="258"
            x2="134"
            y2="102"
            className="stroke-deep-navy-hover"
            strokeWidth="2"
          />
        </g>
        <g className="trisys-piece-gold">
          <polygon points="150,74 178,26 286,212 230,212" className="fill-warm-gold" />
        </g>
        <g className="trisys-piece-forest">
          <polygon points="118,258 146,210 286,210 314,258" className="fill-forest-green" />
        </g>

        {/* Pulsing nodes */}
        <rect
          x="131"
          y="99"
          width="6"
          height="6"
          className="trisys-node-ring stroke-deep-navy"
          strokeWidth="1.5"
        />
        <rect x="131" y="99" width="6" height="6" className="fill-deep-navy" />
        <rect
          x="227"
          y="209"
          width="6"
          height="6"
          className="trisys-node-ring stroke-warm-gold"
          strokeWidth="1.5"
        />
        <rect x="227" y="209" width="6" height="6" className="fill-warm-gold" />
        <rect
          x="143"
          y="207"
          width="6"
          height="6"
          className="trisys-node-ring stroke-forest-green"
          strokeWidth="1.5"
        />
        <rect x="143" y="207" width="6" height="6" className="fill-forest-green" />

        <g className="font-display" fontSize="11" fontWeight="700">
          <text x="44" y="286" className="fill-deep-navy">
            {copy.labels[0]}
          </text>
          <text x="206" y="42" className="fill-deep-navy">
            {copy.labels[1]}
          </text>
          <text x="234" y="286" className="fill-forest-green">
            {copy.labels[2]}
          </text>
        </g>
      </svg>

      <div className="relative z-10 mt-4 flex items-center justify-between border-t border-outline-subtle pt-3 text-on-surface-muted">
        <span className="font-body text-body-sm">{copy.footerLeft}</span>
        <span className="font-label text-label-sm text-deep-navy tabular-nums">
          {copy.footerRight}
        </span>
      </div>
    </div>
  );
}
