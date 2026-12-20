import { getContext } from "@netlify/functions";

import { getClientIp, getCountry } from "@/server/visitor";

vi.mock("@netlify/functions", () => ({ getContext: vi.fn() }));

/** The context is platform data, so the tests feed it what its types do not allow. */
const onNetlify = (context: unknown) =>
  vi.mocked(getContext).mockReturnValue(context as ReturnType<typeof getContext>);

const outsideNetlify = () =>
  vi.mocked(getContext).mockImplementation(() => {
    throw new Error("outside a request");
  });

describe("getClientIp", () => {
  it.each(["203.0.113.7", "2001:db8::7"])("returns the address Netlify reports: %s", (ip) => {
    onNetlify({ ip });
    expect(getClientIp()).toBe(ip);
  });

  it.each([[{}], [{ ip: "" }], [{ ip: "unknown" }], [{ ip: "203.0.113.7, 10.0.0.1" }]])(
    "is undefined for %j, so that nobody shares a rate-limit bucket",
    (context) => {
      onNetlify(context);
      expect(getClientIp()).toBeUndefined();
    },
  );

  it("is undefined outside Netlify", () => {
    outsideNetlify();
    expect(getClientIp()).toBeUndefined();
  });
});

describe("getCountry", () => {
  it("returns the ISO country code", () => {
    onNetlify({ geo: { country: { code: "AE", name: "United Arab Emirates" } } });
    expect(getCountry()).toBe("AE");
  });

  it.each([
    [{}],
    [{ geo: {} }],
    [{ geo: null }],
    [{ geo: { country: {} } }],
    [{ geo: { country: { code: "" } } }],
    [{ geo: { country: { code: "ae" } } }],
    [{ geo: { country: { code: "<script>" } } }],
    [{ geo: { country: { code: 42 } } }],
  ])("is undefined for %j", (context) => {
    onNetlify(context);
    expect(getCountry()).toBeUndefined();
  });

  it("is undefined outside Netlify", () => {
    outsideNetlify();
    expect(getCountry()).toBeUndefined();
  });
});
