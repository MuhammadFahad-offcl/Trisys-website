import { act } from "@testing-library/react";

/**
 * Stand-ins for browser APIs that jsdom does not implement. They are installed
 * before every test (tests/setup/vitest.setup.ts); tests drive them through the
 * exported functions.
 */

let reducedMotion = false;
const mediaListeners = new Set<() => void>();

/** Change the visitor's motion preference, notifying subscribers like a browser does. */
export function setReducedMotion(value: boolean): void {
  reducedMotion = value;
  act(() => mediaListeners.forEach((listener) => listener()));
}

export const mediaListenerCount = () => mediaListeners.size;

export class FakeIntersectionObserver implements IntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  readonly root = null;
  readonly rootMargin = "0px";
  readonly scrollMargin = "0px";
  readonly thresholds: readonly number[];
  readonly targets = new Set<Element>();

  constructor(
    private readonly callback: IntersectionObserverCallback,
    options: IntersectionObserverInit = {},
  ) {
    this.thresholds = [options.threshold ?? 0].flat();
    FakeIntersectionObserver.instances.push(this);
  }

  observe(target: Element) {
    this.targets.add(target);
  }
  unobserve(target: Element) {
    this.targets.delete(target);
  }
  disconnect() {
    this.targets.clear();
  }
  takeRecords() {
    return [];
  }

  notify(elements: readonly Element[], isIntersecting: boolean, top: number) {
    const entries = elements
      .filter((element) => this.targets.has(element))
      .map((target) => ({
        target,
        isIntersecting,
        intersectionRatio: isIntersecting ? 1 : 0,
        boundingClientRect: new DOMRect(0, top, 100, 100),
        intersectionRect: new DOMRect(),
        rootBounds: null,
        time: 0,
      }));
    if (entries.length > 0) this.callback(entries, this);
  }
}

const report = (elements: readonly Element[], isIntersecting: boolean, top: number) =>
  act(() => {
    for (const observer of [...FakeIntersectionObserver.instances]) {
      observer.notify(elements, isIntersecting, top);
    }
  });

/** Report elements as on screen, below the viewport or above it. */
export const enterViewport = (...elements: Element[]) => report(elements, true, 100);
export const placeBelowViewport = (...elements: Element[]) => report(elements, false, 5000);
export const placeAboveViewport = (...elements: Element[]) => report(elements, false, -500);

/** Elements still watched by any observer: 0 after a clean unmount. */
export const observedCount = () =>
  FakeIntersectionObserver.instances.reduce((sum, { targets }) => sum + targets.size, 0);

export function installBrowserFakes(): void {
  reducedMotion = false;
  mediaListeners.clear();
  FakeIntersectionObserver.instances = [];
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  vi.stubGlobal("matchMedia", (query: string): Partial<MediaQueryList> => ({
    media: query,
    get matches() {
      return reducedMotion;
    },
    addEventListener: (_type: string, listener: unknown) =>
      mediaListeners.add(listener as () => void),
    removeEventListener: (_type: string, listener: unknown) =>
      mediaListeners.delete(listener as () => void),
  }));
}
