/** A figure that can count up: "60 sec" is { to: 60, prefix: "", suffix: " sec" }. */
export interface StatValue {
  /** Lower bound, for ranges such as 40–65%. */
  from?: number;
  to: number;
  prefix: string;
  suffix: string;
}

/**
 * The figure at a given count-up progress (0–1). Both ends of a range count
 * together from 0 (owner Q11), which fixes the design's "40–0%" (l. 789).
 */
export function formatStat({ from, to, prefix, suffix }: StatValue, progress = 1): string {
  const at = (target: number) => String(Math.round(target * progress));
  const range = from === undefined ? at(to) : `${at(from)}–${at(to)}`;
  return `${prefix}${range}${suffix}`;
}
