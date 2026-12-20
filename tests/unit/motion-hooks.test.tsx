import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { useRef } from "react";
import { renderToString } from "react-dom/server";

import { useAutoCycle } from "@/hooks/useAutoCycle";
import { COUNT_UP_DURATION_MS, useCountUp } from "@/hooks/useCountUp";
import { useInView } from "@/hooks/useInView";
import { tiltTransform, usePointerTilt } from "@/hooks/usePointerTilt";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { REVEAL_STAGGER_MS, useReveal } from "@/hooks/useReveal";

import {
  enterViewport,
  mediaListenerCount,
  observedCount,
  placeAboveViewport,
  placeBelowViewport,
  setReducedMotion,
} from "./helpers/browser";

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      "setTimeout",
      "clearTimeout",
      "setInterval",
      "clearInterval",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "performance",
    ],
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useReducedMotion", () => {
  it("reads the preference, follows changes and unsubscribes on unmount", () => {
    const { result, unmount } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
    setReducedMotion(true);
    expect(result.current).toBe(true);
    setReducedMotion(false);
    expect(result.current).toBe(false);
    unmount();
    expect(mediaListenerCount()).toBe(0);
  });

  it("is true in the server HTML, so nothing claims to move without JavaScript", () => {
    function Probe() {
      return <>{String(useReducedMotion())}</>;
    }
    expect(renderToString(<Probe />)).toBe("true");
  });
});

describe("useInView", () => {
  function Probe() {
    const ref = useRef<HTMLDivElement>(null);
    return (
      <div ref={ref} data-testid="box">
        {String(useInView(ref))}
      </div>
    );
  }

  it("follows the element on and off screen and disconnects on unmount", () => {
    const { unmount } = render(<Probe />);
    const box = screen.getByTestId("box");
    expect(box).toHaveTextContent("false");
    enterViewport(box);
    expect(box).toHaveTextContent("true");
    placeAboveViewport(box);
    expect(box).toHaveTextContent("false");
    unmount();
    expect(observedCount()).toBe(0);
  });
});

describe("useAutoCycle", () => {
  const setup = (running: boolean, count = 3) =>
    renderHook((props) => useAutoCycle({ intervalMs: 1000, ...props }), {
      initialProps: { running, count },
    });

  it("steps through the items and wraps around", () => {
    const { result } = setup(true);
    const seen = [result.current[0]];
    for (let i = 0; i < 3; i += 1) {
      advance(1000);
      seen.push(result.current[0]);
    }
    expect(seen).toEqual([0, 1, 2, 0]);
  });

  it("keeps its place while paused and waits a full interval after resuming", () => {
    const { result, rerender } = setup(true);
    advance(1000);
    rerender({ running: false, count: 3 });
    expect(vi.getTimerCount()).toBe(0);
    advance(10_000);
    expect(result.current[0]).toBe(1);
    rerender({ running: true, count: 3 });
    advance(999);
    expect(result.current[0]).toBe(1);
    advance(1);
    expect(result.current[0]).toBe(2);
  });

  it("continues from a directly selected item", () => {
    const { result } = setup(true);
    act(() => result.current[1](2));
    expect(result.current[0]).toBe(2);
    advance(1000);
    expect(result.current[0]).toBe(0);
  });

  it("starts no timer for a single item, and leaves none after unmount", () => {
    setup(true, 1);
    expect(vi.getTimerCount()).toBe(0);
    const { unmount } = setup(true);
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("useCountUp", () => {
  function Probe() {
    const ref = useRef<HTMLDivElement>(null);
    return (
      <div ref={ref} data-testid="stat">
        {useCountUp(ref).toFixed(3)}
      </div>
    );
  }
  const stat = () => screen.getByTestId("stat");
  const progress = () => Number(stat().textContent);

  it("waits at 0 below the fold, then eases to 1 exactly once when seen", () => {
    render(<Probe />);
    expect(progress()).toBe(1);
    placeBelowViewport(stat());
    expect(progress()).toBe(0);
    enterViewport(stat());

    const samples: number[] = [];
    for (let elapsed = 0; elapsed < COUNT_UP_DURATION_MS + 100; elapsed += 50) {
      advance(50);
      samples.push(progress());
    }
    expect(samples).toEqual([...samples].sort((a, b) => a - b));
    // Ease-out: well past half way at half time.
    expect(samples[8]).toBeGreaterThan(0.7);
    expect(samples[8]).toBeLessThan(1);
    expect(samples.at(-1)).toBe(1);

    expect(vi.getTimerCount()).toBe(0);
    expect(observedCount()).toBe(0);
  });

  it.each([
    ["on screen", enterViewport],
    ["above the viewport", placeAboveViewport],
  ])("keeps the final figure when already %s at hydration", (_where, place) => {
    render(<Probe />);
    place(stat());
    expect(progress()).toBe(1);
    expect(observedCount()).toBe(0);
    advance(COUNT_UP_DURATION_MS);
    expect(progress()).toBe(1);
  });

  it("does nothing under reduced motion", () => {
    setReducedMotion(true);
    render(<Probe />);
    expect(observedCount()).toBe(0);
    expect(progress()).toBe(1);
  });

  it("jumps to the final figure if reduced motion is switched on mid-count", () => {
    render(<Probe />);
    placeBelowViewport(stat());
    enterViewport(stat());
    advance(100);
    expect(progress()).toBeLessThan(1);
    setReducedMotion(true);
    expect(progress()).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("cancels its frame and observer on unmount", () => {
    const { unmount } = render(<Probe />);
    placeBelowViewport(stat());
    enterViewport(stat());
    advance(100);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(observedCount()).toBe(0);
  });
});

describe("useReveal", () => {
  function Page() {
    useReveal();
    return (
      <>
        {["a", "b", "c"].map((id) => (
          <div key={id} data-reveal data-testid={id} />
        ))}
      </>
    );
  }
  const items = () => screen.getAllByTestId(/^[abc]$/);
  const states = () => items().map((item) => item.dataset.revealState);

  it("puts no hidden state in the server HTML", () => {
    expect(renderToString(<Page />)).not.toContain("data-reveal-state");
  });

  it("hides only content below the viewport and reveals it with a stagger", () => {
    render(<Page />);
    expect(states()).toEqual([undefined, undefined, undefined]);
    const [a, b, c] = items() as [HTMLElement, HTMLElement, HTMLElement];
    enterViewport(a);
    placeBelowViewport(b, c);
    expect(states()).toEqual([undefined, "pending", "pending"]);

    enterViewport(b, c);
    advance(0);
    expect(states()).toEqual([undefined, "shown", "pending"]);
    advance(REVEAL_STAGGER_MS);
    expect(states()).toEqual([undefined, "shown", "shown"]);
    expect(observedCount()).toBe(0);
  });

  it("leaves content above the viewport visible (reload half way down)", () => {
    render(<Page />);
    placeAboveViewport(...items());
    expect(states()).toEqual([undefined, undefined, undefined]);
    expect(observedCount()).toBe(0);
  });

  it("does nothing under reduced motion, and shows everything if it is switched on", () => {
    render(<Page />);
    placeBelowViewport(...items());
    expect(states()).toEqual(["pending", "pending", "pending"]);
    setReducedMotion(true);
    expect(states()).toEqual([undefined, undefined, undefined]);
    expect(observedCount()).toBe(0);
  });

  it("clears timers, observers and hidden state on unmount", () => {
    const outside = document.createElement("div");
    outside.dataset.reveal = "true";
    document.body.append(outside);
    const { unmount } = render(<Page />);
    placeBelowViewport(outside, ...items());
    enterViewport(...items());
    expect(vi.getTimerCount()).toBe(3);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(observedCount()).toBe(0);
    expect(outside.dataset.revealState).toBeUndefined();
    outside.remove();
  });
});

describe("usePointerTilt", () => {
  function Card() {
    const ref = useRef<HTMLDivElement>(null);
    usePointerTilt(ref);
    return <div ref={ref} data-testid="card" />;
  }
  const setup = () => {
    const view = render(<Card />);
    const card = screen.getByTestId("card");
    vi.spyOn(card, "getBoundingClientRect").mockReturnValue(new DOMRect(100, 100, 200, 400));
    return { card, ...view };
  };

  it("rotates at most 3 degrees towards each corner (design l. 1076)", () => {
    expect(tiltTransform(0.5, 0.5)).toBe("perspective(900px) rotateY(0.00deg) rotateX(0.00deg)");
    expect(tiltTransform(1, 0)).toBe("perspective(900px) rotateY(3.00deg) rotateX(3.00deg)");
    expect(tiltTransform(0, 1)).toBe("perspective(900px) rotateY(-3.00deg) rotateX(-3.00deg)");
  });

  it("follows the mouse once per frame and resets when it leaves", () => {
    const { card } = setup();
    fireEvent.pointerMove(card, { pointerType: "mouse", clientX: 100, clientY: 100 });
    fireEvent.pointerMove(card, { pointerType: "mouse", clientX: 300, clientY: 100 });
    expect(vi.getTimerCount()).toBe(1);
    advance(20);
    // Browsers (and jsdom) normalise "3.00deg" to "3deg".
    expect(card.style.transform).toBe("perspective(900px) rotateY(3deg) rotateX(3deg)");
    fireEvent.pointerLeave(card);
    expect(card.style.transform).toBe("");
  });

  it("ignores touch", () => {
    const { card } = setup();
    fireEvent.pointerMove(card, { pointerType: "touch", clientX: 300, clientY: 100 });
    advance(20);
    expect(card.style.transform).toBe("");
  });

  it("is off under reduced motion", () => {
    const { card } = setup();
    setReducedMotion(true);
    fireEvent.pointerMove(card, { pointerType: "mouse", clientX: 300, clientY: 100 });
    advance(20);
    expect(card.style.transform).toBe("");
  });

  it("cancels its pending frame on unmount", () => {
    const { card, unmount } = setup();
    fireEvent.pointerMove(card, { pointerType: "mouse", clientX: 300, clientY: 100 });
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
