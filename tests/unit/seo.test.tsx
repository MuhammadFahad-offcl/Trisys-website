import { render } from "@testing-library/react";

import { JsonLd } from "@/components/ui/JsonLd";
import { pageMetadata } from "@/config/metadata";
import { organizationJsonLd } from "@/config/structured-data";
import { seoCopy } from "@/content/site";

it("gives every page a unique title and description of a usable length", () => {
  const { home, privacy, terms, notFound } = seoCopy;
  const pages = [home, privacy, terms, notFound];
  expect(new Set(pages.map((page) => page.title)).size).toBe(pages.length);
  expect(new Set(pages.map((page) => page.description)).size).toBe(pages.length);
  for (const { title, description } of pages) {
    expect(title.length).toBeLessThanOrEqual(60);
    expect(description.length).toBeLessThanOrEqual(160);
  }
});

it("builds the full set of tags, with an address only for real pages", () => {
  const page = { title: "T", description: "D" };
  expect(pageMetadata(page, "/privacy")).toMatchObject({
    alternates: { canonical: "/privacy" },
    openGraph: { title: "T", description: "D", url: "/privacy", type: "website" },
    twitter: { card: "summary_large_image" },
  });
  expect(pageMetadata(page)).not.toHaveProperty("alternates");
  expect(pageMetadata(page).openGraph).not.toHaveProperty("url");
});

it("describes the organization with absolute addresses", () => {
  expect(organizationJsonLd("https://example.com")).toMatchObject({
    "@type": ["Organization", "ProfessionalService"],
    url: "https://example.com",
    logo: "https://example.com/icon-512.png",
    email: "hello@trisys.solutions",
  });
});

it("cannot be closed early by a value inside it", () => {
  const { container } = render(<JsonLd data={{ name: "</script><b>" }} />);
  const script = container.querySelector("script");
  expect(script?.innerHTML).not.toContain("</script>");
  expect(JSON.parse(script?.innerHTML ?? "")).toEqual({ name: "</script><b>" });
});
