/**
 * Marks copy that must be replaced or confirmed before launch (ARD §9).
 *
 * The value is returned unchanged so the page renders as designed. The literal
 * call `PLACEHOLDER(` is what `npm run launch-check` (Phase 8) searches for, so
 * the build cannot ship while any marker remains.
 */
export interface PlaceholderEntry {
  value: string;
  reason: string;
}

const registry: PlaceholderEntry[] = [];

export function PLACEHOLDER(value: string, reason: string): string {
  registry.push({ value, reason });
  return value;
}

/** Every placeholder registered so far (for tests and reporting). */
export function listPlaceholders(): readonly PlaceholderEntry[] {
  return registry;
}
