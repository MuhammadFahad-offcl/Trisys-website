import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";

import { CapabilityTicker } from "@/components/sections/CapabilityTicker";
import { CaseStudies } from "@/components/sections/CaseStudies";
import { HeroTelemetry, TELEMETRY_INTERVAL_MS } from "@/components/sections/HeroTelemetry";
import { Impact } from "@/components/sections/Impact";
import { Workflow } from "@/components/sections/Workflow";
import { WORKFLOW_INTERVAL_MS } from "@/components/sections/WorkflowStepper";
import { caseStudiesCopy, impactCopy, tickerCopy } from "@/content/site";
import { formatStat } from "@/lib/format-stat";

import {
  enterViewport,
  placeAboveViewport,
  placeBelowViewport,
  setReducedMotion,
} from "./helpers/browser";

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

afterEach(() => {
  vi.useRealTimers();
});

describe("formatStat", () => {
  it("counts both ends of a range up from 0 (owner Q11; the design showed 40–0%)", () => {
    const range = { from: 30, to: 65, prefix: "", suffix: "%" };
    expect([0, 0.5, 1].map((p) => formatStat(range, p))).toEqual(["0–0%", "15–33%", "30–65%"]);
    const single = { to: 150, prefix: "$", suffix: "k+" };
    expect([0, 0.5, 1].map((p) => formatStat(single, p))).toEqual(["$0k+", "$75k+", "$150k+"]);
  });

  it("ends on exactly the copy shown for every Impact stat", () => {
    for (const stat of impactCopy.stats) expect(formatStat(stat.value)).toBe(stat.display);
  });
});

describe("Impact counters", () => {
  it("animate only the copy hidden from assistive tech", () => {
    vi.useFakeTimers();
    const { container } = render(<Impact />);
    const stat = container.querySelector("[data-stat]");
    const counter = stat?.parentElement;
    if (!stat || !counter) throw new Error("stat counter missing");
    placeBelowViewport(counter);
    expect(stat).toHaveTextContent("0–0%");
    expect(stat).toHaveAttribute("aria-hidden", "true");
    expect(within(counter).getByText("40–65%")).toHaveClass("sr-only");
    enterViewport(counter);
    advance(1000);
    expect(stat).toHaveTextContent("40–65%");
  });
});

describe("HeroTelemetry", () => {
  const messages = ["One", "Two", "Three"];
  const shown = () => messages.filter((m) => !screen.getByText(m).classList.contains("invisible"));
  const readout = () => screen.getByText("One").parentElement as HTMLElement;

  beforeEach(() => vi.useFakeTimers());

  it("cycles only while on screen", () => {
    render(<HeroTelemetry messages={messages} />);
    advance(TELEMETRY_INTERVAL_MS);
    expect(shown()).toEqual(["One"]);
    enterViewport(readout());
    advance(TELEMETRY_INTERVAL_MS);
    expect(shown()).toEqual(["Two"]);
    placeAboveViewport(readout());
    advance(TELEMETRY_INTERVAL_MS * 3);
    expect(shown()).toEqual(["Two"]);
  });

  it("stays on the first message under reduced motion and is not a live region", () => {
    setReducedMotion(true);
    render(<HeroTelemetry messages={messages} />);
    enterViewport(readout());
    advance(TELEMETRY_INTERVAL_MS * 2);
    expect(shown()).toEqual(["One"]);
    expect(readout().closest("[aria-live], [role=status]")).toBeNull();
  });
});

describe("Workflow", () => {
  const step = (n: number) =>
    within(screen.getByRole("list")).getAllByRole("button")[n - 1] as HTMLElement;
  const activeSteps = () => [1, 2, 3].filter((n) => step(n).getAttribute("aria-current"));
  const toggle = () => screen.getByRole("button", { name: /^Auto-play/ });
  const region = () => screen.getByRole("list").parentElement as HTMLElement;

  beforeEach(() => vi.useFakeTimers());

  const setup = () => {
    const view = render(<Workflow />);
    enterViewport(region());
    return view;
  };

  it("cycles through the steps with the progress rail", () => {
    const { container } = setup();
    const rail = container.querySelector("[data-workflow-progress]");
    expect(toggle()).toHaveAccessibleName("Auto-play: On");
    expect(toggle()).toHaveAttribute("aria-pressed", "true");
    expect(activeSteps()).toEqual([1]);
    expect(rail?.className).toContain("scale-x-[0.3333]");
    advance(WORKFLOW_INTERVAL_MS);
    expect(activeSteps()).toEqual([2]);
    expect(rail?.className).toContain("scale-x-[0.6667]");
    advance(WORKFLOW_INTERVAL_MS);
    expect(activeSteps()).toEqual([3]);
    expect(rail?.className).toContain("scale-x-100");
    advance(WORKFLOW_INTERVAL_MS);
    expect(activeSteps()).toEqual([1]);
  });

  it("keeps step titles as h3 headings with the button inside (valid HTML)", () => {
    setup();
    for (const heading of screen.getAllByRole("heading", { level: 3 })) {
      expect(within(heading).getByRole("button")).toBeInTheDocument();
    }
  });

  it("selects a clicked step and switches auto-cycle off", () => {
    setup();
    fireEvent.click(step(3));
    expect(activeSteps()).toEqual([3]);
    expect(toggle()).toHaveAccessibleName("Auto-play: Off");
    expect(toggle()).toHaveAttribute("aria-pressed", "false");
    advance(WORKFLOW_INTERVAL_MS * 3);
    expect(activeSteps()).toEqual([3]);
  });

  it("stops and restarts with the toggle", () => {
    setup();
    fireEvent.click(toggle());
    advance(WORKFLOW_INTERVAL_MS * 2);
    expect(activeSteps()).toEqual([1]);
    fireEvent.click(toggle());
    advance(WORKFLOW_INTERVAL_MS);
    expect(activeSteps()).toEqual([2]);
  });

  it("holds while the pointer is over the steps", () => {
    setup();
    fireEvent.pointerEnter(region());
    advance(WORKFLOW_INTERVAL_MS * 2);
    expect(activeSteps()).toEqual([1]);
    expect(toggle()).toHaveAccessibleName("Auto-play: On");
    fireEvent.pointerLeave(region());
    advance(WORKFLOW_INTERVAL_MS);
    expect(activeSteps()).toEqual([2]);
  });

  it("holds while focus is anywhere inside the steps", () => {
    setup();
    act(() => step(1).focus());
    act(() => step(2).focus());
    advance(WORKFLOW_INTERVAL_MS * 2);
    expect(activeSteps()).toEqual([1]);
    act(() => toggle().focus());
    advance(WORKFLOW_INTERVAL_MS);
    expect(activeSteps()).toEqual([2]);
  });

  it("holds while the steps are off screen", () => {
    setup();
    placeAboveViewport(region());
    advance(WORKFLOW_INTERVAL_MS * 2);
    expect(activeSteps()).toEqual([1]);
  });

  it("starts off under reduced motion, but can still be switched on", () => {
    setReducedMotion(true);
    setup();
    expect(toggle()).toHaveAccessibleName("Auto-play: Off");
    advance(WORKFLOW_INTERVAL_MS * 2);
    expect(activeSteps()).toEqual([1]);
    fireEvent.click(toggle());
    advance(WORKFLOW_INTERVAL_MS);
    expect(activeSteps()).toEqual([2]);
  });

  it("leaves no timer behind on unmount", () => {
    const { unmount } = setup();
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("Pause button (owner Q10, WCAG 2.2.2)", () => {
  const messages = ["One", "Two"];
  const pageMotion = () => document.documentElement.getAttribute("data-motion");
  const pauseButton = () => screen.getByRole("button", { name: tickerCopy.pause });
  const playButton = () => screen.getByRole("button", { name: tickerCopy.play });

  it("pauses and resumes the CSS motion page-wide, naming the action it will take", () => {
    render(<CapabilityTicker />);
    expect(pageMotion()).toBeNull();
    fireEvent.click(pauseButton());
    expect(pageMotion()).toBe("paused");
    fireEvent.click(playButton());
    expect(pageMotion()).toBeNull();
    expect(pauseButton()).toBeInTheDocument();
  });

  it("holds the hero telemetry on its current message, then carries on from it", () => {
    vi.useFakeTimers();
    render(
      <>
        <HeroTelemetry messages={messages} />
        <CapabilityTicker />
      </>,
    );
    const visible = () =>
      messages.filter((m) => !screen.getByText(m).classList.contains("invisible"));
    enterViewport(screen.getByText("One").parentElement as HTMLElement);
    advance(TELEMETRY_INTERVAL_MS);
    expect(visible()).toEqual(["Two"]);

    fireEvent.click(pauseButton());
    expect(vi.getTimerCount()).toBe(0);
    advance(TELEMETRY_INTERVAL_MS * 3);
    expect(visible()).toEqual(["Two"]);

    fireEvent.click(playButton());
    advance(TELEMETRY_INTERVAL_MS);
    expect(visible()).toEqual(["One"]);
  });

  it("stays paused when the ticker is mounted again", () => {
    const { unmount } = render(<CapabilityTicker />);
    fireEvent.click(pauseButton());
    unmount();
    render(<CapabilityTicker />);
    expect(playButton()).toBeInTheDocument();
  });

  it("is left out when nothing moves: reduced motion or no JavaScript", () => {
    setReducedMotion(true);
    render(<CapabilityTicker />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(renderToString(<CapabilityTicker />)).not.toContain("<button");
  });
});

describe("Case-study filter", () => {
  const button = (name: string) =>
    within(screen.getByRole("group", { name: caseStudiesCopy.filterLabel })).getByRole("button", {
      name,
    });
  const visiblePillars = () =>
    screen.getAllByRole("listitem").map((item) => item.getAttribute("data-pillar"));

  it("shows every card at first and announces nothing", () => {
    render(<CaseStudies />);
    expect(button("All")).toHaveAttribute("aria-pressed", "true");
    expect(visiblePillars()).toEqual(["Systems", "Innovation", "Delivery"]);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it.each(["Systems", "Innovation", "Delivery"])("narrows the list to %s", (pillar) => {
    render(<CaseStudies />);
    fireEvent.click(button(pillar));
    expect(visiblePillars()).toEqual([pillar]);
    expect(button(pillar)).toHaveAttribute("aria-pressed", "true");
    expect(button("All")).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("status")).toHaveTextContent("Showing 1 example");
  });

  it("goes back to all cards", () => {
    render(<CaseStudies />);
    fireEvent.click(button("Delivery"));
    fireEvent.click(button("All"));
    expect(visiblePillars()).toHaveLength(3);
    expect(screen.getByRole("status")).toHaveTextContent("Showing 3 examples");
  });
});
