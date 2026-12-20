/**
 * The visitor's answer to the consent banner (audit item 5), kept in local storage.
 * Nothing is read or written unless the banner is switched on (NEXT_PUBLIC_CONSENT_BANNER).
 */
export type ConsentChoice = "granted" | "denied";

export interface ConsentState {
  choice: ConsentChoice | undefined;
  bannerOpen: boolean;
  /** The "Cookie settings" button that opened the banner; undefined on a first visit. */
  openedBy: HTMLElement | undefined;
}

export const CONSENT_STORAGE_KEY = "trisys-consent";

/** What the server HTML assumes: not asked yet, and no banner until the browser knows. */
const SERVER_STATE: ConsentState = { choice: undefined, bannerOpen: false, openedBy: undefined };

let state: ConsentState | undefined;
const listeners = new Set<() => void>();

function readChoice(): ConsentChoice | undefined {
  try {
    const stored = localStorage.getItem(CONSENT_STORAGE_KEY);
    return stored === "granted" || stored === "denied" ? stored : undefined;
  } catch {
    return undefined; // Storage is blocked, so the visitor is asked on every page.
  }
}

function update(next: ConsentState): void {
  state = next;
  listeners.forEach((listener) => listener());
}

export function getConsent(): ConsentState {
  if (!state) {
    const choice = readChoice();
    state = { choice, bannerOpen: choice === undefined, openedBy: undefined };
  }
  return state;
}

export const getServerConsent = (): ConsentState => SERVER_STATE;

export function subscribeToConsent(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function chooseConsent(choice: ConsentChoice): void {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Storage is blocked: the choice still holds for this page.
  }
  update({ choice, bannerOpen: false, openedBy: undefined });
}

export function openConsentSettings(openedBy: HTMLElement): void {
  update({ ...getConsent(), bannerOpen: true, openedBy });
}

/** Test helper: forget the state, as a page load does. */
export function resetConsent(): void {
  state = undefined;
}
