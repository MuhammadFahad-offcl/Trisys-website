/**
 * WCAG 2.x contrast maths (https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio).
 * Pure functions, used by the contrast unit test.
 */

export type Rgb = readonly [number, number, number];

export function parseHex(hex: string): Rgb {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  const value = match?.[1];
  if (!value) throw new Error(`Expected a 6-digit hex colour, got "${hex}"`);
  const channel = (offset: number) => parseInt(value.slice(offset, offset + 2), 16);
  return [channel(0), channel(2), channel(4)];
}

export function toHex([r, g, b]: Rgb): string {
  const hex = (channel: number) => Math.round(channel).toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

/** Alpha-composite `top` (with opacity `alpha`) over an opaque `bottom`. */
export function composite(top: Rgb, alpha: number, bottom: Rgb): Rgb {
  if (alpha < 0 || alpha > 1) throw new Error(`Alpha must be between 0 and 1, got ${alpha}`);
  const mix = (t: number, b: number) => t * alpha + b * (1 - alpha);
  return [mix(top[0], bottom[0]), mix(top[1], bottom[1]), mix(top[2], bottom[2])];
}

export function relativeLuminance([r, g, b]: Rgb): number {
  const linear = (channel: number) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** WCAG 2.2 AA minimums. */
export const MIN_RATIO = {
  /** 1.4.3: normal text. */
  text: 4.5,
  /** 1.4.3: >= 24px regular or >= 18.66px bold (700). */
  "large-text": 3,
  /** 1.4.11: UI component boundaries, state indicators, focus rings, meaningful icons. */
  ui: 3,
} as const;
