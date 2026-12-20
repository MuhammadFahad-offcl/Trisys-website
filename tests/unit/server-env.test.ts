import { getServerEnv, resetServerEnvCache } from "@/server/env";

describe("getServerEnv", () => {
  afterEach(() => {
    resetServerEnvCache();
    vi.unstubAllEnvs();
  });

  it("parses an explicit source", () => {
    const env = getServerEnv({ FEATURE_TEAM: "true", INQUIRY_NOTIFY_TO: "hello@trisys.solutions" });
    expect(env.FEATURE_TEAM).toBe(true);
    expect(env.INQUIRY_NOTIFY_TO).toBe("hello@trisys.solutions");
  });

  it("throws a readable error for an invalid source", () => {
    expect(() => getServerEnv({ SUPABASE_URL: "nope" })).toThrow(/SUPABASE_URL: /);
  });

  it("enforces required variables in a Netlify production build", () => {
    expect(() => getServerEnv({ NETLIFY: "true", CONTEXT: "production" })).toThrow(
      /is required in production/,
    );
  });

  it("reads process.env once and caches the result", () => {
    vi.stubEnv("FEATURE_CASE_STUDIES", "true");
    expect(getServerEnv().FEATURE_CASE_STUDIES).toBe(true);
    vi.stubEnv("FEATURE_CASE_STUDIES", "false");
    expect(getServerEnv().FEATURE_CASE_STUDIES).toBe(true);
    resetServerEnvCache();
    expect(getServerEnv().FEATURE_CASE_STUDIES).toBe(false);
  });
});
