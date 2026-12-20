import { contentSecurityPolicy, securityHeaders } from "@/lib/security-headers";

const production = { analytics: false, development: false };
const directive = (policy: string, name: string) =>
  policy
    .split("; ")
    .find((entry) => entry.startsWith(`${name} `))
    ?.split(" ")
    .slice(1);

describe("Content-Security-Policy", () => {
  it("allows only our own origin and Turnstile by default", () => {
    const policy = contentSecurityPolicy(production);
    expect(new Set(policy.match(/https?:\/\/[^\s;]+/g))).toEqual(
      new Set(["https://challenges.cloudflare.com"]),
    );
    expect(directive(policy, "frame-src")).toEqual(["https://challenges.cloudflare.com"]);
    expect(directive(policy, "connect-src")).toEqual(["'self'"]);
    expect(directive(policy, "object-src")).toEqual(["'none'"]);
    expect(directive(policy, "frame-ancestors")).toEqual(["'none'"]);
    expect(policy).not.toContain("unsafe-eval");
  });

  it("allows Plausible's script and endpoint only when analytics is on", () => {
    const policy = contentSecurityPolicy({ ...production, analytics: true });
    expect(directive(policy, "script-src")).toContain("https://plausible.io");
    expect(directive(policy, "connect-src")).toEqual(["'self'", "https://plausible.io"]);
  });

  it("allows eval and WebSockets for the development server only", () => {
    const policy = contentSecurityPolicy({ analytics: false, development: true });
    expect(directive(policy, "script-src")).toContain("'unsafe-eval'");
    expect(directive(policy, "connect-src")).toContain("ws:");
  });
});

it("sets every header of ARD §8.4, each once", () => {
  const headers = securityHeaders(production);
  expect(headers.map(({ key }) => key)).toEqual([
    "Content-Security-Policy",
    "Strict-Transport-Security",
    "X-Content-Type-Options",
    "X-Frame-Options",
    "Referrer-Policy",
    "Permissions-Policy",
  ]);
  expect(headers[1]?.value).toBe("max-age=63072000; includeSubDomains; preload");
});
