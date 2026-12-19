import { readDesignTailwindConfig, readThemeVariables } from "./helpers/tokens";

/**
 * Every token in design/design_final.html's tailwind.config must exist in
 * app/globals.css with the same value. Read from the design file itself, so the
 * test cannot drift from the source of truth.
 */
const design = readDesignTailwindConfig().theme.extend;
const theme = readThemeVariables();

describe("design tokens match design_final.html", () => {
  it.each(Object.entries(design.colors))("colour %s = %s", (name, hex) => {
    expect(theme.get(`color-${name}`)?.toLowerCase()).toBe(hex.toLowerCase());
  });

  it.each(Object.entries(design.borderRadius))("radius %s = %s", (name, value) => {
    expect(theme.get(`radius-${name}`)).toBe(value);
  });

  it.each(Object.entries(design.spacing))("spacing %s = %s", (name, value) => {
    expect(theme.get(`spacing-${name}`)).toBe(value);
  });

  it.each(Object.entries(design.fontSize))("font size %s", (name, [size, spec]) => {
    expect(theme.get(`text-${name}`)).toBe(size);
    expect(theme.get(`text-${name}--line-height`)).toBe(spec.lineHeight);
    expect(theme.get(`text-${name}--letter-spacing`)).toBe(spec.letterSpacing);
    expect(theme.get(`text-${name}--font-weight`)).toBe(spec.fontWeight);
  });

  it.each(Object.entries(design.transitionDuration))("duration %s = %s", (name, value) => {
    expect(theme.get(`transition-duration-${name}`)).toBe(value);
  });

  it("covers the expected number of design tokens", () => {
    expect(Object.keys(design.colors)).toHaveLength(18);
    expect(Object.keys(design.fontSize)).toHaveLength(15);
  });
});

describe("owner-approved additions (IMPLEMENTATION_PLAN §9, Q12)", () => {
  it("adds the input border and placeholder colours", () => {
    expect(theme.get("color-input-border")).toBe("#767a85");
    expect(theme.get("color-placeholder")).toBe("#6b6e76");
  });

  it("maps every font family to the self-hosted next/font variables", () => {
    for (const family of ["display", "headline", "title", "wordmark"]) {
      expect(theme.get(`font-${family}`)).toBe("var(--font-montserrat), sans-serif");
    }
    for (const family of ["body", "label"]) {
      expect(theme.get(`font-${family}`)).toBe("var(--font-source-sans), sans-serif");
    }
  });
});
