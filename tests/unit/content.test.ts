import { listPlaceholders, PLACEHOLDER } from "@/content/placeholder";
import { footerCopy, privacyCopy, termsCopy, type LegalDocument } from "@/content/site";

describe("PLACEHOLDER", () => {
  it("returns the value unchanged and records why it must be replaced", () => {
    const value = PLACEHOLDER("Example", "test reason");
    expect(value).toBe("Example");
    expect(listPlaceholders()).toContainEqual({ value: "Example", reason: "test reason" });
  });

  it("flags the © line until the registered company name is known (ARD §9)", () => {
    expect(listPlaceholders().map((entry) => entry.value)).toContain(footerCopy.copyright);
  });
});

describe("legal pages", () => {
  const all = { analytics: true, consentBanner: true, automation: true };
  const none = { analytics: false, consentBanner: false, automation: false };
  const text = (document: LegalDocument) => JSON.stringify(document.sections);

  it("names every processor of inquiry data (ARD §8.5)", () => {
    for (const processor of ["Netlify", "Supabase", "Resend", "Cloudflare Turnstile", "Cal.com"]) {
      expect(text(privacyCopy(none))).toContain(processor);
    }
  });

  it("describes optional services only when they are in use", () => {
    expect(text(privacyCopy(none))).not.toMatch(/Plausible|n8n|trisys-consent/);
    expect(text(privacyCopy(all))).toMatch(/Plausible/);
    expect(text(privacyCopy(all))).toMatch(/n8n/);
    expect(text(privacyCopy(all))).toMatch(/trisys-consent/);
  });

  it("flags every passage in square brackets, so that launch is blocked until it is replaced", () => {
    const flagged = listPlaceholders().map((entry) => entry.value);
    for (const document of [privacyCopy(all), termsCopy]) {
      const passages = JSON.stringify(document).match(/\[[A-Z][^\]]+\]/g) ?? [];
      expect(passages.length).toBeGreaterThanOrEqual(4);
      for (const passage of passages) expect(flagged).toContain(passage);
    }
  });
});
