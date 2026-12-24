"use client";

import { Check, Copy, Download } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/cn";

import { focus } from "./styles";

type Outcome = "copied" | "failed" | "exported";

const messages: Record<Outcome, string> = {
  copied: "Copied",
  failed: "Copying is blocked in this browser. Use Export instead.",
  exported: "Downloaded",
};

const plainText = (title: string, text: string) => `${title}\n\n${text.replaceAll("## ", "\n")}\n`;

function download(title: string, text: string) {
  const url = URL.createObjectURL(new Blob([plainText(title, text)], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")}.txt`;
  link.click();
  // Safari still reads the address after the click.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Copy and Export for one document. `compact` fits below a chat message. */
export function DocumentActions({
  title,
  text,
  compact = false,
}: {
  title: string;
  text: string;
  compact?: boolean;
}) {
  const [outcome, setOutcome] = useState<Outcome>();

  useEffect(() => {
    if (!outcome || outcome === "failed") return;
    const timer = setTimeout(() => setOutcome(undefined), 2000);
    return () => clearTimeout(timer);
  }, [outcome]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(plainText(title, text));
      setOutcome("copied");
    } catch {
      setOutcome("failed");
    }
  };

  const style = cn(
    "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-700 transition-colors duration-150 hover:bg-slate-100",
    !compact && "min-h-12 border border-slate-300 bg-white",
    focus,
  );

  return (
    <>
      <button type="button" onClick={copy} className={style}>
        {outcome === "copied" ? (
          <Check aria-hidden="true" size={17} className="text-emerald-600" />
        ) : (
          <Copy aria-hidden="true" size={17} />
        )}
        {outcome === "copied" ? "Copied" : "Copy"}
      </button>
      {compact ? null : (
        <button
          type="button"
          onClick={() => {
            download(title, text);
            setOutcome("exported");
          }}
          className={style}
        >
          {outcome === "exported" ? (
            <Check aria-hidden="true" size={17} className="text-emerald-600" />
          ) : (
            <Download aria-hidden="true" size={17} />
          )}
          {outcome === "exported" ? "Exported" : "Export"}
        </button>
      )}
      <span
        role="status"
        className={outcome === "failed" ? "basis-full text-sm text-rose-700" : "sr-only"}
      >
        {outcome ? messages[outcome] : ""}
      </span>
    </>
  );
}
