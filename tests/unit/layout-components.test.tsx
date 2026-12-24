import { render, screen, within } from "@testing-library/react";

import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileContactBar } from "@/components/layout/MobileContactBar";
import { DESIGN_DIVIDERS, SectionDivider } from "@/components/layout/SectionDivider";
import { BookCallLink } from "@/components/ui/BookCallLink";
import { LogoMark } from "@/components/ui/Logo";
import { SmartLink } from "@/components/ui/SmartLink";
import { getContactPhone } from "@/config/phone";
import { primaryNav, resolveBookingLink } from "@/config/site";
import { brand } from "@/content/site";
import { primaryButtonClasses, secondaryButtonClasses } from "@/lib/styles";
import { resetServerEnvCache } from "@/server/env";

describe("Header", () => {
  it("renders the logo home link, primary nav, Book a call and the menu toggle", () => {
    render(<Header features={{ caseStudies: true, team: false, impact: true }} />);
    const banner = screen.getByRole("banner");
    expect(within(banner).getByRole("link", { name: /TRISYS/ })).toHaveAttribute("href", "/");
    const nav = within(banner).getByRole("navigation", { name: "Primary" });
    const navLinks = within(nav).getAllByRole("link");
    expect(navLinks.map((link) => link.textContent)).toEqual(primaryNav.map((l) => l.label));
    expect(navLinks.map((link) => link.getAttribute("href"))).toEqual([
      "/#pillars",
      "/#outcomes",
      "/#workflow",
      "/#impact",
    ]);
    expect(within(banner).getByRole("link", { name: "Book a call" })).toBeInTheDocument();
    expect(
      within(banner).getByRole("button", { name: "Toggle navigation menu" }),
    ).toBeInTheDocument();
  });

  it("is 72px tall and sticky", () => {
    render(<Header features={{ caseStudies: true, team: false, impact: true }} />);
    expect(screen.getByRole("banner").className).toMatch(/sticky.*h-\[72px\]/);
  });
});

describe("Footer", () => {
  it("uses h2 column headings (valid outline, ARD §8.3)", () => {
    render(<Footer features={{ caseStudies: true, team: false, impact: true }} />);
    const headings = screen.getAllByRole("heading");
    expect(headings.map((h) => [h.tagName, h.textContent])).toEqual([
      ["H2", "What We Do"],
      ["H2", "Company"],
      ["H2", "Connect"],
    ]);
  });

  it("uses the trisys.solutions email, never the old domain", () => {
    const { container } = render(
      <Footer features={{ caseStudies: true, team: false, impact: true }} />,
    );
    expect(screen.getByRole("link", { name: brand.email })).toHaveAttribute(
      "href",
      "mailto:hello@trisys.solutions",
    );
    expect(container.innerHTML).not.toContain("trisys-systems.com");
  });

  it("links Privacy Policy and Terms to their pages (owner Q7)", () => {
    render(<Footer features={{ caseStudies: true, team: false, impact: true }} />);
    const legal = screen.getByRole("navigation", { name: "Legal" });
    expect(
      within(legal)
        .getAllByRole("link")
        .map((link) => [link.textContent, link.getAttribute("href")]),
    ).toEqual([
      ["Privacy Policy", "/privacy"],
      ["Terms", "/terms"],
    ]);
    expect(screen.queryByText("Security & NDA")).not.toBeInTheDocument();
  });

  it("offers the cookie settings only while the consent banner is in use", () => {
    const features = { caseStudies: true, team: false, impact: true };
    const { rerender } = render(<Footer features={features} consentBanner={false} />);
    expect(screen.queryByRole("button", { name: "Cookie settings" })).not.toBeInTheDocument();
    rerender(<Footer features={features} consentBanner />);
    expect(screen.getByRole("button", { name: "Cookie settings" })).toBeInTheDocument();
  });

  it("labels each link list with its column heading", () => {
    render(<Footer features={{ caseStudies: true, team: false, impact: true }} />);
    expect(screen.getByRole("list", { name: "What We Do" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Company" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Connect" })).toBeInTheDocument();
  });
});

describe("MobileContactBar and TRISYS_PHONE", () => {
  afterEach(() => {
    resetServerEnvCache();
    vi.unstubAllEnvs();
  });
  const setPhone = (value: string) => {
    resetServerEnvCache();
    vi.stubEnv("TRISYS_PHONE", value);
  };
  const links = () => within(screen.getByRole("navigation", { name: "Quick contact" }));

  it("sends both buttons to the form while there is no number", () => {
    setPhone("");
    expect(getContactPhone()).toBeUndefined();
    render(<MobileContactBar />);
    const call = links().getByRole("link", { name: "Call / WhatsApp" });
    expect(call).toHaveAttribute("href", "/#contact");
    expect(call).not.toHaveAttribute("target");
    const book = links().getByRole("link", { name: "Book a Call" });
    expect(book).toHaveAttribute("href", "/#contact");
    expect(book).toHaveAttribute("data-cta", "book-call");
  });

  it("opens WhatsApp once there is a number", () => {
    setPhone("+44 20 7946-0000");
    expect(getContactPhone()).toEqual({
      display: "+44 20 7946-0000",
      tel: "tel:+442079460000",
      whatsapp: "https://wa.me/442079460000",
    });
    render(<MobileContactBar />);
    expect(links().getByRole("link", { name: /^Call \/ WhatsApp/ })).toHaveAttribute(
      "href",
      "https://wa.me/442079460000",
    );
    expect(links().getByRole("link", { name: "Book a Call" })).toHaveAttribute("href", "/#contact");
  });
});

describe("SectionDivider", () => {
  it.each(DESIGN_DIVIDERS)("$from → $to with $accent accent", ({ from, to, accent }) => {
    const { container } = render(<SectionDivider from={from} to={to} accent={accent} />);
    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveAttribute("aria-hidden", "true");
    expect(wrapper?.className).toContain(`bg-${to}`);
    const polygons = container.querySelectorAll("polygon");
    expect(polygons).toHaveLength(3);
    expect(polygons[0]?.getAttribute("class")).toBe(`fill-${from}`);
    expect(polygons[1]?.getAttribute("class")).toBe(`fill-${from}`);
    expect(polygons[2]?.getAttribute("class")).toBe(`fill-${accent}`);
  });

  it("covers all seven dividers in the design", () => {
    expect(new Set(DESIGN_DIVIDERS.map((d) => `${d.from}>${d.to}`)).size).toBe(7);
  });
});

describe("links and buttons", () => {
  it("leads Book a call to the inquiry form unless told otherwise", () => {
    render(<BookCallLink label="Book a call" size="sm" />);
    const link = screen.getByRole("link", { name: "Book a call" });
    expect(link).toHaveAttribute("href", "/#contact");
    expect(link).not.toHaveAttribute("target");
  });

  it("resolves the calendar link to the booking URL, or #contact when it is not set", () => {
    expect(resolveBookingLink("https://cal.com/trisys/30min")).toEqual({
      href: "https://cal.com/trisys/30min",
      external: true,
    });
    expect(resolveBookingLink(undefined)).toEqual({ href: "/#contact", external: false });
  });

  it("opens external links in a new tab safely and announces it", () => {
    render(
      <SmartLink href="https://cal.com/x" external>
        Book
      </SmartLink>,
    );
    const link = screen.getByRole("link", { name: "Book (opens in a new tab)" });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("keeps internal links in the same tab", () => {
    render(<SmartLink href="/#contact">Contact</SmartLink>);
    const link = screen.getByRole("link", { name: "Contact" });
    expect(link).not.toHaveAttribute("target");
    expect(link).not.toHaveAttribute("rel");
  });

  it("renders every Book a call CTA with the same style and destination", () => {
    render(
      <>
        <BookCallLink label="Book a call" size="sm" link={{ href: "/#contact", external: false }} />
        <BookCallLink
          label="Book a 30-minute call"
          size="lg"
          focus="light"
          link={{ href: "/#contact", external: false }}
        />
      </>,
    );
    const ctas = screen.getAllByRole("link");
    for (const cta of ctas) {
      expect(cta).toHaveAttribute("href", "/#contact");
      expect(cta).toHaveAttribute("data-cta", "book-call");
      expect(cta.className).toContain("bg-warm-gold");
    }
    expect(ctas[1]?.className).toContain("focus-visible:outline-canvas");
  });

  it("builds button classes with sizes, disabled state and the secondary style", () => {
    expect(primaryButtonClasses()).toContain("text-label-lg");
    expect(primaryButtonClasses()).toContain("disabled:bg-warm-gold/60");
    expect(primaryButtonClasses({ size: "lg", className: "x" })).toMatch(/px-7.* x$/);
    expect(secondaryButtonClasses()).toContain("border-forest-green");
    expect(secondaryButtonClasses({ size: "sm", className: "y" })).toMatch(/px-5.* y$/);
  });

  it("renders a mono logo mark for dark surfaces", () => {
    const { container } = render(<LogoMark variant="mono-light" />);
    const fills = [...container.querySelectorAll("polygon")].map((p) => p.getAttribute("class"));
    expect(fills).toEqual(["fill-canvas", "fill-canvas", "fill-canvas"]);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
