import { act, render, screen } from "@testing-library/react";

import { ScrollProgress } from "@/components/layout/ScrollProgress";
import { computeScrollProgress, HEADER_SHADOW_OFFSET } from "@/hooks/useScrollProgress";

describe("computeScrollProgress", () => {
  it.each([
    [0, 2000, 1000, 0],
    [500, 2000, 1000, 0.5],
    [1000, 2000, 1000, 1],
    [1500, 2000, 1000, 1],
    [-20, 2000, 1000, 0],
    [0, 800, 1000, 0],
    [0, 1000, 1000, 0],
  ])("scrollY=%i height=%i viewport=%i → %f", (scrollY, height, viewport, expected) => {
    expect(computeScrollProgress(scrollY, height, viewport)).toBe(expected);
  });
});

describe("ScrollProgress", () => {
  let frames: FrameRequestCallback[] = [];

  beforeEach(() => {
    frames = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => undefined);
    Object.defineProperty(document.documentElement, "scrollHeight", {
      configurable: true,
      value: 3000,
    });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 1000 });
    window.scrollY = 0;
  });

  const flushFrames = () =>
    act(() => {
      const pending = frames;
      frames = [];
      pending.forEach((callback) => callback(0));
    });

  const scrollTo = (y: number) => {
    window.scrollY = y;
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });
  };

  it("is aria-hidden and starts at zero", () => {
    const { container } = render(<ScrollProgress />);
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByTestId("scroll-progress-bar").style.transform).toBe("scaleX(0)");
    expect(document.documentElement.dataset.scrolled).toBe("false");
  });

  it("updates once per animation frame, using transform only", () => {
    render(<ScrollProgress />);
    scrollTo(500);
    scrollTo(1000);
    expect(frames).toHaveLength(1);
    flushFrames();
    const bar = screen.getByTestId("scroll-progress-bar");
    expect(bar.style.transform).toBe("scaleX(0.5)");
    expect(bar.style.width).toBe("");
  });

  it("flags the header shadow after the scroll threshold", () => {
    render(<ScrollProgress />);
    scrollTo(HEADER_SHADOW_OFFSET);
    flushFrames();
    expect(document.documentElement.dataset.scrolled).toBe("false");
    scrollTo(HEADER_SHADOW_OFFSET + 1);
    flushFrames();
    expect(document.documentElement.dataset.scrolled).toBe("true");
  });

  it("also recalculates on resize", () => {
    render(<ScrollProgress />);
    window.scrollY = 2000;
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    flushFrames();
    expect(screen.getByTestId("scroll-progress-bar").style.transform).toBe("scaleX(1)");
  });

  it("cleans up listeners, pending frames and the html attribute on unmount", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = render(<ScrollProgress />);
    scrollTo(100);
    unmount();
    expect(remove).toHaveBeenCalledWith("scroll", expect.any(Function));
    expect(remove).toHaveBeenCalledWith("resize", expect.any(Function));
    expect(window.cancelAnimationFrame).toHaveBeenCalledWith(1);
    expect(document.documentElement.dataset.scrolled).toBeUndefined();
  });
});
