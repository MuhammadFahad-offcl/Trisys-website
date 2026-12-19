import { fireEvent, render, screen, within } from "@testing-library/react";

import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { CapabilityTicker } from "@/components/sections/CapabilityTicker";
import { CaseStudies, CaseStudiesView } from "@/components/sections/CaseStudies";
import { Contact } from "@/components/sections/Contact";
import { CtaBand } from "@/components/sections/CtaBand";
import { Hero } from "@/components/sections/Hero";
import { Impact } from "@/components/sections/Impact";
import { Pillars } from "@/components/sections/Pillars";
import { Team } from "@/components/sections/Team";
import { WorkflowView } from "@/components/sections/Workflow";
import { getFeatures } from "@/config/features";
import { visibleLinks, primaryNav } from "@/config/site";
import { listPlaceholders } from "@/content/placeholder";
import { caseStudiesCopy, heroCopy, impactCopy, pillarsCopy, tickerCopy } from "@/content/site";
import type * as SiteContent from "@/content/site";
import { resetServerEnvCache } from "@/server/env";

describe("Hero", () => {
  it("renders the H1, both CTAs and a static (non-live) badge", () => {
    render(<Hero />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(heroCopy.heading);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByText(heroCopy.badge)).toBeInTheDocument();
    const primary = screen.getByRole("link", { name: "Book a 30-minute call" });
    expect(primary).toHaveAttribute("data-cta", "book-call");
    expect(screen.getByRole("link", { name: "See how it works" })).toHaveAttribute(
      "href",
      "/#workflow",
    );
  });

  it("reads 'Typical target: 30–65%' (owner Q5)", () => {
    render(<Hero />);
    const value = screen.getByText("30–65%", { exact: false });
    expect(value).toHaveTextContent("Typical target:30–65%");
    expect(screen.getByText("Manual ops hours reclaimed")).toBeInTheDocument();
  });

  it("labels the telemetry card 'Illustrative' and names the diagram", () => {
    render(<Hero />);
    expect(screen.getByText(/Illustrative/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: heroCopy.diagram.svgLabel })).toBeInTheDocument();
    expect(screen.getByText("Pipeline Active · 99.98%")).toBeInTheDocument();
  });

  it("drives data packets with CSS classes, not SMIL (reduced motion can stop them)", () => {
    const { container } = render(<Hero />);
    expect(container.querySelector("animateMotion, animate, animateTransform")).toBeNull();
    const packets = container.querySelectorAll("[data-packet]");
    expect(packets).toHaveLength(3);
    packets.forEach((packet, index) =>
      expect(packet.getAttribute("class")).toContain(`trisys-packet-${index + 1}`),
    );
  });
});

describe("CapabilityTicker", () => {
  it("is a named region whose duplicate row is hidden from assistive tech", () => {
    render(<CapabilityTicker />);
    const region = screen.getByRole("region", { name: tickerCopy.label });
    const lists = region.querySelectorAll("ul");
    expect(lists).toHaveLength(2);
    expect(lists[0]).not.toHaveAttribute("aria-hidden");
    expect(lists[1]).toHaveAttribute("aria-hidden", "true");
    expect(within(region).getAllByRole("listitem")).toHaveLength(tickerCopy.items.length);
  });
});

describe("Pillars", () => {
  it("renders three cut cards with h3 titles and no 'Audited security' wording (owner Q7)", () => {
    const { container } = render(<Pillars />);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Systems",
      "Innovation",
      "Delivery",
    ]);
    expect(container.querySelectorAll(".trisys-cut-card")).toHaveLength(3);
    expect(container.textContent).not.toMatch(/Audited security/);
    expect(screen.getByText(pillarsCopy.cards[2].bullets[0])).toBeInTheDocument();
  });
});

describe("WorkflowView", () => {
  it("marks the active step with aria-current and the toggle with aria-pressed", () => {
    render(<WorkflowView activeStep={1} autoCycle={false} />);
    const steps = screen.getAllByRole("button", { name: /^0\d / });
    expect(steps).toHaveLength(3);
    expect(steps[1]).toHaveAttribute("aria-current", "step");
    expect(steps[0]).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("button", { name: "Auto-Cycle: OFF" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("keeps step titles as h3 headings with the button inside (valid HTML)", () => {
    render(<WorkflowView activeStep={0} autoCycle />);
    for (const heading of screen.getAllByRole("heading", { level: 3 })) {
      expect(within(heading).getByRole("button")).toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "Auto-Cycle: ON" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("calls the handlers when provided", () => {
    const onSelectStep = vi.fn();
    const onToggleAutoCycle = vi.fn();
    render(
      <WorkflowView
        activeStep={0}
        autoCycle
        onSelectStep={onSelectStep}
        onToggleAutoCycle={onToggleAutoCycle}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /^03 / }));
    fireEvent.click(screen.getByRole("button", { name: "Auto-Cycle: ON" }));
    expect(onSelectStep).toHaveBeenCalledWith(2);
    expect(onToggleAutoCycle).toHaveBeenCalledOnce();
  });

  it("falls back to the first progress step for an out-of-range index", () => {
    const { container } = render(<WorkflowView activeStep={9} autoCycle={false} />);
    expect(container.querySelector("[data-workflow-progress]")?.className).toContain(
      "scale-x-[0.3333]",
    );
  });
});

describe("CaseStudiesView", () => {
  it("uses a labelled button group with aria-pressed, not a half-built tablist (ARD §8.2)", () => {
    render(<CaseStudiesView filter="all" />);
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    const group = screen.getByRole("group", { name: caseStudiesCopy.filterLabel });
    const buttons = within(group).getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("aria-pressed"))).toEqual([
      "true",
      "false",
      "false",
      "false",
    ]);
  });

  it("hides 'Read case study' links and labels cards as example engagements (owner Q3/Q4)", () => {
    render(<CaseStudiesView filter="all" />);
    expect(screen.queryByRole("link", { name: /Read case study/ })).not.toBeInTheDocument();
    expect(screen.getAllByText("Example engagement")).toHaveLength(3);
  });

  it("shows only the selected pillar's cards", () => {
    const { container } = render(<CaseStudiesView filter="Innovation" />);
    const items = [...container.querySelectorAll("li[data-pillar]")];
    expect(
      items.filter((li) => !li.hasAttribute("hidden")).map((li) => li.getAttribute("data-pillar")),
    ).toEqual(["Innovation"]);
  });

  it("renders the initial 'All' state in Phase 3", () => {
    render(<CaseStudies />);
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
  });

  it("reports filter clicks", () => {
    const onFilterChange = vi.fn();
    render(<CaseStudiesView filter="all" onFilterChange={onFilterChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Delivery" }));
    expect(onFilterChange).toHaveBeenCalledWith("Delivery");
  });

  it("links to a case-study page once one exists", async () => {
    vi.resetModules();
    vi.doMock("@/content/site", async (importOriginal) => {
      const actual = await importOriginal<typeof SiteContent>();
      const [first, ...rest] = actual.caseStudiesCopy.cards;
      return {
        ...actual,
        caseStudiesCopy: {
          ...actual.caseStudiesCopy,
          cards: [{ ...first, href: "/work/recon" }, ...rest],
        },
      };
    });
    const { CaseStudiesView: View } = await import("@/components/sections/CaseStudies");
    render(<View filter="all" />);
    expect(screen.getByRole("link", { name: /Read case study/ })).toHaveAttribute(
      "href",
      "/work/recon",
    );
    vi.doUnmock("@/content/site");
  });
});

describe("Impact", () => {
  it("shows the final values server-side, with the hero's 30–65% range (owner Q5)", () => {
    const { container } = render(<Impact />);
    const values = [...container.querySelectorAll("[data-stat]")].map((el) => el.textContent);
    expect(values).toEqual(["30–65%", "$150k+", "3–6 wks"]);
    expect(screen.getAllByText(impactCopy.placeholderNote)).toHaveLength(3);
  });
});

describe("CtaBand and Contact", () => {
  it("CTA band uses the shared Book a call link with the light focus ring", () => {
    render(<CtaBand />);
    const cta = screen.getByRole("link", { name: "Book a 30-minute call" });
    expect(cta).toHaveAttribute("data-cta", "book-call");
    expect(cta.className).toContain("focus-visible:outline-canvas");
  });

  it("contact column uses hello@trisys.solutions and renders an optional form slot", () => {
    const { rerender, container } = render(<Contact />);
    expect(screen.getByRole("link", { name: "hello@trisys.solutions" })).toHaveAttribute(
      "href",
      "mailto:hello@trisys.solutions",
    );
    expect(container.textContent).not.toContain("trisys-systems.com");
    rerender(<Contact form={<p>Form goes here</p>} />);
    expect(screen.getByText("Form goes here")).toBeInTheDocument();
  });
});

describe("Team (FEATURE_TEAM)", () => {
  it("renders nothing until members are supplied", () => {
    const { container } = render(<Team />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders members with next/image photos that carry alt text", () => {
    render(
      <Team
        members={[
          {
            name: "Member A",
            role: "Co-founder",
            bio: "Bio",
            photo: { src: "/a.jpg", alt: "Portrait of Member A" },
          },
          { name: "Member B", role: "Co-founder", bio: "Bio" },
        ]}
      />,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Who we are" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Portrait of Member A" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2);
  });
});

describe("feature flags hide sections and their links", () => {
  afterEach(() => {
    resetServerEnvCache();
    vi.unstubAllEnvs();
  });

  it("reads flags from the server environment (default off)", () => {
    expect(getFeatures()).toEqual({ caseStudies: false, team: false });
    resetServerEnvCache();
    vi.stubEnv("FEATURE_CASE_STUDIES", "true");
    vi.stubEnv("FEATURE_TEAM", "true");
    expect(getFeatures()).toEqual({ caseStudies: true, team: true });
  });

  it("drops #outcomes links when case studies are hidden", () => {
    expect(visibleLinks(primaryNav, { caseStudies: false }).map((l) => l.href)).not.toContain(
      "/#outcomes",
    );
    expect(visibleLinks(primaryNav, { caseStudies: true })).toHaveLength(4);
    render(
      <>
        <Header features={{ caseStudies: false, team: false }} />
        <Footer features={{ caseStudies: false, team: false }} />
      </>,
    );
    expect(screen.queryAllByRole("link", { name: "Case Studies" })).toHaveLength(0);
  });
});

describe("ARD §9 placeholders", () => {
  it("marks every listed placeholder item", () => {
    const values = listPlaceholders().map((p) => p.value);
    for (const expected of [
      "30–65%",
      "$150k+",
      "3–6 wks",
      "42 hrs/wk saved",
      "68% faster triage",
      "$180k/yr saved",
      "Verified Benchmarks",
    ]) {
      expect(values, expected).toContain(expected);
    }
    expect(values.some((v) => v.includes("senior systems architect"))).toBe(true);
    expect(values.some((v) => v.startsWith("© 2026"))).toBe(true);
  });
});
