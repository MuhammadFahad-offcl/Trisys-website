import { readPublicEnv } from "@/lib/public-env";

describe("readPublicEnv", () => {
  it("uses safe defaults when nothing is set", () => {
    expect(readPublicEnv({})).toEqual({
      siteUrl: "https://trisys.solutions",
      turnstileSiteKey: undefined,
      bookingUrl: undefined,
      analytics: undefined,
      consentBanner: false,
    });
  });

  it("treats blank strings as unset and strips a trailing slash from the site URL", () => {
    const env = readPublicEnv({
      NEXT_PUBLIC_SITE_URL: "https://preview.trisys.solutions/",
      NEXT_PUBLIC_BOOKING_URL: "   ",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
    });
    expect(env.siteUrl).toBe("https://preview.trisys.solutions");
    expect(env.bookingUrl).toBeUndefined();
    expect(env.turnstileSiteKey).toBeUndefined();
  });

  it("enables analytics only when both provider and domain are set", () => {
    expect(
      readPublicEnv({ NEXT_PUBLIC_ANALYTICS_PROVIDER: "plausible" }).analytics,
    ).toBeUndefined();
    expect(
      readPublicEnv({ NEXT_PUBLIC_ANALYTICS_DOMAIN: "trisys.solutions" }).analytics,
    ).toBeUndefined();
    expect(
      readPublicEnv({
        NEXT_PUBLIC_ANALYTICS_PROVIDER: "plausible",
        NEXT_PUBLIC_ANALYTICS_DOMAIN: "trisys.solutions",
      }).analytics,
    ).toEqual({ provider: "plausible", domain: "trisys.solutions" });
  });

  it.each([
    ["true", true],
    ["TRUE", true],
    ["1", true],
    ["on", true],
    ["false", false],
    ["0", false],
    ["", false],
  ])("reads consent banner flag %j as %s", (value, expected) => {
    expect(readPublicEnv({ NEXT_PUBLIC_CONSENT_BANNER: value }).consentBanner).toBe(expected);
  });

  it("passes through the booking URL and Turnstile site key", () => {
    const env = readPublicEnv({
      NEXT_PUBLIC_BOOKING_URL: "https://cal.com/trisys/30min",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
    });
    expect(env.bookingUrl).toBe("https://cal.com/trisys/30min");
    expect(env.turnstileSiteKey).toBe("1x00000000000000000000AA");
  });
});
