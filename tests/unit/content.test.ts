import { listPlaceholders, PLACEHOLDER } from "@/content/placeholder";
import { footerCopy } from "@/content/site";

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
