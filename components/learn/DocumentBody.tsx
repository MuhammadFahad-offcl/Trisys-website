interface Block {
  kind: "heading" | "text" | "bullets" | "steps";
  lines: string[];
}

const STEP = /^\d+\.\s/;

function parse(text: string): Block[] {
  const blocks: Block[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    const kind = line.startsWith("## ")
      ? "heading"
      : line.startsWith("- ")
        ? "bullets"
        : STEP.test(line)
          ? "steps"
          : "text";
    const content = line.replace(/^(## |- |\d+\.\s)/, "");
    const last = blocks.at(-1);
    if (last?.kind === kind && (kind === "bullets" || kind === "steps")) last.lines.push(content);
    else blocks.push({ kind, lines: [content] });
  }
  return blocks;
}

/** Shows a generated document (format: content/learn/documents.ts). */
export function DocumentBody({ text, level = 3 }: { text: string; level?: 2 | 3 }) {
  const Heading = `h${level}` as const;
  return (
    <div className="space-y-2.5 text-base leading-relaxed break-words text-slate-800">
      {parse(text).map(({ kind, lines }, index) => {
        const items = lines.map((line, position) => <li key={position}>{line}</li>);
        // The blocks only ever grow at the end, so the index is a stable key.
        switch (kind) {
          case "heading":
            return (
              <Heading
                key={index}
                className="pt-2 font-display text-base font-semibold text-slate-900 first:pt-0"
              >
                {lines[0]}
              </Heading>
            );
          case "bullets":
            return (
              <ul key={index} className="list-disc space-y-1.5 pl-5 marker:text-slate-400">
                {items}
              </ul>
            );
          case "steps":
            return (
              <ol
                key={index}
                className="list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-indigo-700"
              >
                {items}
              </ol>
            );
          case "text":
            return <p key={index}>{lines[0]}</p>;
        }
      })}
    </div>
  );
}
