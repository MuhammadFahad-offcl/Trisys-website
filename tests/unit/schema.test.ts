import {
  BUDGET_RANGES,
  INQUIRY_TYPES,
  SERVICES,
  parseInquiry,
  type FieldErrors,
  type Inquiry,
} from "@/lib/schema";

const valid = {
  fullName: "Ada Example",
  workEmail: "ada@example.com",
  problem: "We copy orders between two systems by hand.",
  consent: true,
  turnstileToken: "token",
  idempotencyKey: "00000000-0000-4000-8000-000000000001",
};

const parsed = (overrides: object): Inquiry => {
  const result = parseInquiry({ ...valid, ...overrides });
  if (!result.ok) throw new Error(JSON.stringify(result.fieldErrors));
  return result.data;
};
const errors = (overrides: object): FieldErrors => {
  const result = parseInquiry({ ...valid, ...overrides });
  return result.ok ? {} : result.fieldErrors;
};

describe("inquiry schema (ARD §6.2)", () => {
  it("accepts the required fields alone", () => {
    expect(parsed({})).toEqual(valid);
  });

  it("trims text, lower-cases the email and treats blank optional fields as absent", () => {
    const data = parsed({
      fullName: "  Ada Example ",
      workEmail: " Ada@Example.COM ",
      company: "   ",
      budgetTimeline: "",
      service: "",
    });
    expect(data.fullName).toBe("Ada Example");
    expect(data.workEmail).toBe("ada@example.com");
    expect(data.company).toBeUndefined();
    expect(data.budgetTimeline).toBeUndefined();
    expect(data.service).toBeUndefined();
    expect(data.inquiryType).toBeUndefined();
  });

  it.each(BUDGET_RANGES)("accepts budget %s", (budgetTimeline) => {
    expect(parsed({ budgetTimeline }).budgetTimeline).toBe(budgetTimeline);
  });

  it.each(INQUIRY_TYPES)("accepts inquiry type %s", (inquiryType) => {
    expect(parsed({ inquiryType }).inquiryType).toBe(inquiryType);
  });

  it.each(SERVICES)("accepts service %s", (service) => {
    expect(parsed({ service }).service).toBe(service);
  });

  it.each(["30k-60k-6w", "15k-50k"])(
    "refuses budget %s, which the form no longer offers",
    (old) => {
      expect(errors({ budgetTimeline: old })).toEqual({ budgetTimeline: "invalid" });
    },
  );

  it.each([
    ["fullName", undefined, "required"],
    ["fullName", "   ", "required"],
    ["fullName", "A", "too_short"],
    ["fullName", "a".repeat(121), "too_long"],
    ["fullName", 42, "required"],
    ["workEmail", undefined, "required"],
    ["workEmail", "", "required"],
    ["workEmail", "not-an-email", "invalid"],
    ["workEmail", "a@b.com\nbcc:x@y.com", "invalid"],
    ["workEmail", `${"a".repeat(250)}@example.com`, "too_long"],
    ["company", "a".repeat(201), "too_long"],
    ["company", 42, "invalid"],
    ["budgetTimeline", "1m", "invalid"],
    ["inquiryType", "sales", "invalid"],
    ["inquiryType", 42, "invalid"],
    ["service", "seo", "invalid"],
    ["service", 42, "invalid"],
    ["problem", undefined, "required"],
    ["problem", "Too short", "too_short"],
    ["problem", `   ${"a".repeat(19)}   `, "too_short"],
    ["problem", "a".repeat(4001), "too_long"],
    ["consent", false, "required"],
    ["consent", "true", "required"],
    ["consent", undefined, "required"],
    ["turnstileToken", undefined, "required"],
    ["turnstileToken", "", "required"],
    ["turnstileToken", "a".repeat(2049), "invalid"],
    ["idempotencyKey", undefined, "invalid"],
    ["idempotencyKey", "123", "invalid"],
    ["website_url", 42, "invalid"],
  ])("rejects %s = %j as %s", (field, value, code) => {
    expect(errors({ [field]: value })).toEqual({ [field]: code });
  });

  it("accepts the exact limits", () => {
    expect(errors({ fullName: "ab", problem: "a".repeat(20) })).toEqual({});
    expect(
      errors({
        fullName: "a".repeat(120),
        company: "a".repeat(200),
        problem: "a".repeat(4000),
        workEmail: `${"a".repeat(242)}@example.com`,
      }),
    ).toEqual({});
  });

  it("counts characters like Postgres, so an emoji is one", () => {
    expect(errors({ fullName: "😀" })).toEqual({ fullName: "too_short" });
    expect(errors({ fullName: "😀".repeat(120) })).toEqual({});
  });

  it("removes characters Postgres text cannot store", () => {
    expect(parsed({ fullName: "Ada\0 \uD800Example" }).fullName).toBe("Ada \uFFFDExample");
  });

  it("reports every broken field at once", () => {
    expect(Object.keys(errors({ fullName: "", workEmail: "x", problem: "" })).sort()).toEqual([
      "fullName",
      "problem",
      "workEmail",
    ]);
  });

  it.each([null, "text", 42, []])("rejects a body that is not an object: %j", (body) => {
    expect(parseInquiry(body).ok).toBe(false);
  });

  it("keeps the honeypot value for the server to judge", () => {
    expect(parsed({ website_url: "http://spam.example" }).website_url).toBe("http://spam.example");
  });

  it("never rejects a lead because of its tracking data", () => {
    expect(parsed({ attribution: "garbage" }).attribution).toBeUndefined();
    const { attribution } = parsed({
      attribution: {
        utmSource: "a".repeat(300),
        utmMedium: 42,
        utmCampaign: " spring ",
        referrer: "",
        landingPath: "/?email=ada@example.com#top",
      },
    });
    expect(attribution?.utmSource).toHaveLength(200);
    expect(attribution?.utmMedium).toBeUndefined();
    expect(attribution?.utmCampaign).toBe("spring");
    expect(attribution?.referrer).toBeUndefined();
    expect(attribution?.landingPath).toBe("/");
  });
});
