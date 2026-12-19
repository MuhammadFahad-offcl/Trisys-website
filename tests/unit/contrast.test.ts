import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

import {
  composite,
  contrastRatio,
  MIN_RATIO,
  parseHex,
  toHex,
  type Rgb,
} from "@/lib/design/contrast";
import { CONTRAST_PAIRS, type ContrastPair, type Paint } from "@/lib/design/contrast-pairs";

import { readColorTokens, readRepoFile } from "./helpers/tokens";

const tokens = readColorTokens();

function resolveToken(paint: Paint): Rgb {
  const hex = tokens.get(paint.token);
  if (!hex) throw new Error(`Unknown colour token "${paint.token}"`);
  return parseHex(hex);
}

function flatten(stack: ContrastPair["bg"]): Rgb {
  const [base, ...layers] = stack;
  if (base.alpha !== undefined && base.alpha < 1) {
    throw new Error("The bottom background layer must be opaque");
  }
  return layers.reduce<Rgb>(
    (below, layer) => composite(resolveToken(layer), layer.alpha ?? 1, below),
    resolveToken(base),
  );
}

function ratioFor(pair: ContrastPair): number {
  const bg = flatten(pair.bg);
  const fg = composite(resolveToken(pair.fg), pair.fg.alpha ?? 1, bg);
  return contrastRatio(fg, bg);
}

describe("contrast maths", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
    expect(contrastRatio([119, 119, 119], [255, 255, 255])).toBeCloseTo(4.48, 2);
    expect(contrastRatio(parseHex("#172C45"), parseHex("#FFFFFF"))).toBeCloseTo(14.16, 2);
  });

  it("is symmetric and 1:1 for identical colours", () => {
    const navy = parseHex("#172c45");
    const gold = parseHex("#c3993c");
    expect(contrastRatio(navy, gold)).toBe(contrastRatio(gold, navy));
    expect(contrastRatio(navy, navy)).toBe(1);
  });

  it("composites translucent layers", () => {
    expect(toHex(composite([0, 0, 0], 0.5, [255, 255, 255]))).toBe("#808080");
    expect(toHex(composite([10, 20, 30], 1, [255, 255, 255]))).toBe("#0a141e");
    expect(() => composite([0, 0, 0], 1.5, [0, 0, 0])).toThrow(/Alpha/);
  });

  it("rejects malformed hex values", () => {
    expect(() => parseHex("#fff")).toThrow(/6-digit/);
    expect(parseHex("C3993C")).toEqual([195, 153, 60]);
  });
});

describe("contrast pair registry", () => {
  it("has unique ids", () => {
    const ids = CONTRAST_PAIRS.map((pair) => pair.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("only references colour tokens that exist in app/globals.css", () => {
    for (const pair of CONTRAST_PAIRS) {
      for (const paint of [pair.fg, ...pair.bg]) {
        expect(tokens.has(paint.token), `${pair.id}: ${paint.token}`).toBe(true);
      }
    }
  });

  it("gives a reason for every decorative (exempt) pair", () => {
    for (const pair of CONTRAST_PAIRS.filter((p) => p.kind === "decorative")) {
      expect(pair.reason, pair.id).toBeTruthy();
    }
  });

  it("covers hover, focus, active, disabled, placeholder, error and success states", () => {
    const states = new Set(CONTRAST_PAIRS.map((pair) => pair.state));
    for (const state of [
      "default",
      "hover",
      "focus",
      "active",
      "disabled",
      "placeholder",
      "error",
      "success",
    ] as const) {
      expect(states.has(state), state).toBe(true);
    }
  });
});

const checked = CONTRAST_PAIRS.filter((pair) => pair.kind !== "decorative").map((pair) => ({
  pair,
  ratio: ratioFor(pair),
  min: MIN_RATIO[pair.kind as keyof typeof MIN_RATIO],
}));

describe("WCAG 2.2 AA contrast for every pair in use", () => {
  it.each(checked.map((entry) => [entry.pair.id, entry.pair.kind, entry] as const))(
    "%s (%s)",
    (_id, _kind, { pair, ratio, min }) => {
      expect(
        ratio,
        `${pair.usage}: ${pair.fg.token} on ${pair.bg.map((b) => b.token).join("+")} = ${ratio.toFixed(2)}:1, needs ${min}:1`,
      ).toBeGreaterThanOrEqual(min);
    },
  );
});

/**
 * Keeps the registry honest: every colour utility used in source must be
 * represented in it. Text, border, outline and placeholder colours must appear
 * as a foreground; background colours anywhere. SVG fills and gradient stops
 * (fill-, from-, via-, to-) are excluded: they are only used by aria-hidden
 * decorations (logo mark, dividers, progress bar).
 */
describe("registry covers every colour utility used in source", () => {
  const SOURCE_DIRS = ["app", "components", "lib"];
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(tsx?|css)$/.test(entry) && !path.includes(join("lib", "design")))
        files.push(path);
    }
  };
  SOURCE_DIRS.forEach(walk);

  const tokenNames = [...tokens.keys()].sort((a, b) => b.length - a.length);
  const utility = new RegExp(
    `(?<![\\w-])(text|bg|border(?:-[trblxy])?|outline|placeholder)-(${tokenNames.join("|")})(?:/(\\d+))?(?=[\\s"'\`]|$)`,
    "g",
  );

  const key = (token: string, alpha?: number) =>
    alpha === undefined ? token : `${token}/${alpha}`;
  const foregrounds = new Set(CONTRAST_PAIRS.map((pair) => key(pair.fg.token, pair.fg.alpha)));
  const anywhere = new Set(
    CONTRAST_PAIRS.flatMap((pair) => [pair.fg, ...pair.bg]).map((paint) =>
      key(paint.token, paint.alpha),
    ),
  );

  const uses: Array<[string, string, string]> = [];
  for (const file of files) {
    for (const match of readRepoFile(file).matchAll(utility)) {
      const [, kind, token, opacity] = match;
      if (!kind || !token) continue;
      uses.push([
        file,
        `${kind}-${token}${opacity ? `/${opacity}` : ""}`,
        key(token, opacity ? Number(opacity) / 100 : undefined),
      ]);
    }
  }

  it("finds colour utilities to check", () => {
    expect(uses.length).toBeGreaterThan(20);
  });

  it.each(uses)("%s uses %s", (_file, className, paintKey) => {
    const set = className.startsWith("bg-") ? anywhere : foregrounds;
    expect(set.has(paintKey), `${className} is not in lib/design/contrast-pairs.ts`).toBe(true);
  });
});
