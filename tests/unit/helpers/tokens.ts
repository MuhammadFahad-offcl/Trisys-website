import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();

export const readRepoFile = (relative: string) => readFileSync(resolve(root, relative), "utf8");

/** `--name: value;` declarations from the `@theme` blocks in app/globals.css. */
export function readThemeVariables(): Map<string, string> {
  const css = readRepoFile("app/globals.css");
  const vars = new Map<string, string>();
  for (const match of css.matchAll(/--([a-z0-9-]+):\s*([^;]+);/gi)) {
    const [, name, value] = match;
    if (name && value) vars.set(name, value.trim());
  }
  return vars;
}

/** Colour tokens (`--color-*`) as lower-case hex, keyed by token name. */
export function readColorTokens(): Map<string, string> {
  const colors = new Map<string, string>();
  for (const [name, value] of readThemeVariables()) {
    if (name.startsWith("color-")) colors.set(name.slice("color-".length), value.toLowerCase());
  }
  return colors;
}

type FontSizeSpec = [string, { lineHeight: string; letterSpacing: string; fontWeight: string }];

export interface DesignTailwindConfig {
  theme: {
    extend: {
      colors: Record<string, string>;
      borderRadius: Record<string, string>;
      spacing: Record<string, string>;
      fontSize: Record<string, FontSizeSpec>;
      transitionDuration: Record<string, string>;
    };
  };
}

/**
 * The `tailwind.config` object literal from design/design_final.html, evaluated
 * as data. The design file is a trusted source file in this repository.
 */
export function readDesignTailwindConfig(): DesignTailwindConfig {
  const html = readRepoFile("design/design_final.html");
  const match = /globalThis\.tailwind\.config\s*=\s*(\{[\s\S]*?\n {4}\});/.exec(html);
  if (!match?.[1]) throw new Error("Could not find the tailwind config in design_final.html");
  return new Function(`return (${match[1]});`)() as DesignTailwindConfig;
}
