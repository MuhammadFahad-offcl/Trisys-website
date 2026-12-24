import {
  formatEnvErrors,
  REQUIRED_IN_PRODUCTION,
  shouldRequireAllEnv,
  validateEnv,
  type EnvSource,
} from "@/lib/env-schema";

// Fixture values are deliberately low-entropy placeholders so the gitleaks scan
// in CI never mistakes them for real credentials.
const fullValidEnv: EnvSource = {
  SUPABASE_URL: "https://abc.supabase.co",
  SUPABASE_SERVICE_ROLE_KEY: "placeholder-service-role",
  SUPABASE_STUDIO_URL: "https://supabase.com/dashboard/project/abc/editor",
  TURNSTILE_SECRET_KEY: "placeholder-turnstile",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0x4AAAAAAAexample",
  RESEND_API_KEY: "placeholder-resend",
  INQUIRY_NOTIFY_TO: "hello@trisys.solutions",
  INQUIRY_FROM: "TRISYS <hello@trisys.solutions>",
  IP_HASH_SALT: "a-long-random-salt-value",
  CRON_SECRET: "a-long-random-cron-secret",
  NEXT_PUBLIC_SITE_URL: "https://trisys.solutions",
  NEXT_PUBLIC_BOOKING_URL: "https://cal.com/trisys/30min",
  NEXT_PUBLIC_ANALYTICS_PROVIDER: "plausible",
  NEXT_PUBLIC_ANALYTICS_ID: "pa-example_1",
  TRISYS_PHONE: "+44 20 7946 0000",
};

describe("validateEnv", () => {
  it("accepts an empty environment outside production (local, CI, preview)", () => {
    const result = validateEnv({}, { requireAll: false });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.public.NEXT_PUBLIC_SITE_URL).toBe("https://trisys.solutions");
    expect(result.server.FEATURE_CASE_STUDIES).toBe(false);
    expect(result.server.FEATURE_TEAM).toBe(false);
    expect(result.server.FEATURE_IMPACT).toBe(false);
    expect(result.public.NEXT_PUBLIC_CONSENT_BANNER).toBe(false);
  });

  it("treats blank values from `KEY=` lines as unset", () => {
    const result = validateEnv(
      { SUPABASE_URL: "", NEXT_PUBLIC_BOOKING_URL: "  ", IP_HASH_SALT: "" },
      { requireAll: false },
    );
    expect(result.ok).toBe(true);
  });

  it.each([
    ["NEXT_PUBLIC_TURNSTILE_SITE_KEY", "1x00000000000000000000AA"],
    ["NEXT_PUBLIC_TURNSTILE_SITE_KEY", "3x00000000000000000000FF"],
    ["TURNSTILE_SECRET_KEY", "1x0000000000000000000000000000000AA"],
  ])("refuses Cloudflare's test key for %s in production only", (name, key) => {
    const env = { ...fullValidEnv, [name]: key };
    expect(validateEnv(env, { requireAll: false }).ok).toBe(true);
    const result = validateEnv(env, { requireAll: true });
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).toContain(`${name}: is one of Cloudflare's test keys`);
    expect(JSON.stringify(result)).not.toContain(key);
  });

  it("accepts a complete production environment", () => {
    const result = validateEnv(fullValidEnv, { requireAll: true });
    expect(result).toMatchObject({ ok: true });
  });

  it("reports every missing required variable in production", () => {
    const result = validateEnv({}, { requireAll: true });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    for (const name of REQUIRED_IN_PRODUCTION) {
      expect(result.errors).toContain(`${name}: is required in production`);
    }
  });

  it("does not require optional variables in production", () => {
    const optionalKeys = new Set([
      "N8N_INQUIRY_WEBHOOK_URL",
      "SUPABASE_STUDIO_URL",
      "NEXT_PUBLIC_BOOKING_URL",
      "NEXT_PUBLIC_ANALYTICS_PROVIDER",
      "NEXT_PUBLIC_ANALYTICS_ID",
      "TRISYS_PHONE",
    ]);
    const requiredOnly = Object.fromEntries(
      Object.entries(fullValidEnv).filter(([key]) => !optionalKeys.has(key)),
    );
    expect(validateEnv(requiredOnly, { requireAll: true }).ok).toBe(true);
  });

  it.each([
    ["SUPABASE_URL", "not-a-url"],
    ["SUPABASE_URL", "ftp://abc.supabase.co"],
    ["INQUIRY_NOTIFY_TO", "not-an-email"],
    ["INQUIRY_FROM", "TRISYS hello@"],
    ["IP_HASH_SALT", "short"],
    ["CRON_SECRET", "short"],
    ["NEXT_PUBLIC_BOOKING_URL", "cal.com/no-scheme"],
    ["NEXT_PUBLIC_ANALYTICS_PROVIDER", "google"],
    ["NEXT_PUBLIC_ANALYTICS_ID", "https://plausible.io/js/pa-example.js"],
    ["NEXT_PUBLIC_ANALYTICS_ID", "trisys.solutions"],
    ["FEATURE_CASE_STUDIES", "maybe"],
    ["TRISYS_PHONE", "020 7946 0000"],
    ["TRISYS_PHONE", "+44 (0)20 7946 0000"],
    ["TRISYS_PHONE", "+44 123"],
    ["TRISYS_PHONE", "https://wa.me/442079460000"],
  ])("rejects a malformed %s", (name, value) => {
    const result = validateEnv({ ...fullValidEnv, [name]: value }, { requireAll: false });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.some((error) => error.startsWith(`${name}:`))).toBe(true);
  });

  it("accepts the addresses of local services", () => {
    const result = validateEnv(
      { SUPABASE_URL: "http://127.0.0.1:54321", NEXT_PUBLIC_SITE_URL: "http://localhost:3000" },
      { requireAll: false },
    );
    expect(result.ok).toBe(true);
  });

  it("accepts a bare email address as INQUIRY_FROM", () => {
    const result = validateEnv(
      { ...fullValidEnv, INQUIRY_FROM: "hello@trisys.solutions" },
      { requireAll: true },
    );
    expect(result.ok).toBe(true);
  });

  it("requires an analytics ID when a provider is set", () => {
    const result = validateEnv(
      { NEXT_PUBLIC_ANALYTICS_PROVIDER: "plausible" },
      { requireAll: false },
    );
    expect(result).toEqual({
      ok: false,
      errors: ["NEXT_PUBLIC_ANALYTICS_ID: is required when NEXT_PUBLIC_ANALYTICS_PROVIDER is set"],
    });
  });

  it.each([
    ["true", true],
    ["false", false],
    ["1", true],
    ["0", false],
  ])("parses feature flag value %s", (value, expected) => {
    const result = validateEnv(
      { FEATURE_CASE_STUDIES: value, FEATURE_TEAM: value, FEATURE_IMPACT: value },
      { requireAll: false },
    );
    expect(result.ok && result.server.FEATURE_CASE_STUDIES).toBe(expected);
    expect(result.ok && result.server.FEATURE_TEAM).toBe(expected);
    expect(result.ok && result.server.FEATURE_IMPACT).toBe(expected);
  });

  it("never echoes a variable's value in error messages", () => {
    const secretValue = "super-secret-but-malformed-value";
    const result = validateEnv(
      { ...fullValidEnv, SUPABASE_URL: secretValue, INQUIRY_NOTIFY_TO: secretValue },
      { requireAll: true },
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    const message = formatEnvErrors(result.errors);
    expect(message).not.toContain(secretValue);
    expect(message).toContain("SUPABASE_URL");
    expect(message).toContain(".env.example");
  });
});

describe("shouldRequireAllEnv", () => {
  it.each([
    [{ NETLIFY: "true", CONTEXT: "production" }, true],
    [{ REQUIRE_ALL_ENV: "true" }, true],
    [{ NETLIFY: "true", CONTEXT: "deploy-preview" }, false],
    [{ NETLIFY: "true", CONTEXT: "branch-deploy" }, false],
    // CONTEXT alone is too common a name to mean Netlify.
    [{ CONTEXT: "production" }, false],
    [{}, false],
  ])("%j → %s", (source, expected) => {
    expect(shouldRequireAllEnv(source)).toBe(expected);
  });
});
