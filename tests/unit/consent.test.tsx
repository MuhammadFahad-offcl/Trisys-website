import { act, fireEvent, render, screen } from "@testing-library/react";

import { Analytics } from "@/components/consent/Analytics";
import { ConsentBanner } from "@/components/consent/ConsentBanner";
import { CookieSettingsButton } from "@/components/consent/CookieSettingsButton";
import { consentCopy } from "@/content/site";
import { resetAnalytics, trackEvent } from "@/lib/analytics";
import { chooseConsent, CONSENT_STORAGE_KEY, resetConsent } from "@/lib/consent";

const config = { provider: "plausible", id: "pa-test" } as const;
const scripts = () =>
  [...document.querySelectorAll<HTMLScriptElement>("script[src*='plausible.io']")].map(
    (script) => script.src,
  );
/** Events waiting for the script, which never loads in this environment. */
const events = () => window.plausible?.q?.map(([name]) => name) ?? [];

const site = (
  <>
    <ConsentBanner copy={consentCopy} privacyLink={<a href="/privacy">Privacy Policy</a>} />
    <Analytics config={config} consentRequired />
    <main tabIndex={-1}>
      <a href="#book" data-cta="book-call">
        <span>Book a call</span>
      </a>
    </main>
    <CookieSettingsButton label="Cookie settings" className="" />
  </>
);
const banner = () => screen.queryByRole("region", { name: "Cookie consent" });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  localStorage.clear();
  resetConsent();
  resetAnalytics();
  delete window.plausible;
  document.head.innerHTML = "";
});

describe("with the consent banner", () => {
  it("asks on a first visit, without taking focus, and loads nothing meanwhile", () => {
    render(site);
    expect(banner()).toBeInTheDocument();
    expect(document.body).toHaveFocus();
    fireEvent.click(screen.getByText("Book a call"));
    trackEvent("Inquiry submitted");
    expect(scripts()).toEqual([]);
    expect(window.plausible).toBeUndefined();
    expect(localStorage).toHaveLength(0);
  });

  it("gives both answers the same weight", () => {
    render(site);
    const [reject, accept] = ["Reject", "Accept"].map((name) =>
      screen.getByRole("button", { name }),
    );
    expect(accept?.className).toBe(reject?.className);
  });

  it("starts analytics after Accept, once, and remembers the answer", () => {
    render(site);
    press("Accept");
    expect(banner()).not.toBeInTheDocument();
    expect(scripts()).toEqual(["https://plausible.io/js/pa-test.js"]);
    expect(localStorage.getItem(CONSENT_STORAGE_KEY)).toBe("granted");
    expect(screen.getByRole("main")).toHaveFocus();

    fireEvent.click(screen.getByText("Book a call"));
    trackEvent("Inquiry submitted");
    expect(events()).toEqual(["Book a call", "Inquiry submitted"]);
  });

  it("stays off after Reject, also on the next page", () => {
    const { unmount } = render(site);
    press("Reject");
    unmount();
    resetConsent();
    render(site);
    expect(banner()).not.toBeInTheDocument();
    expect(scripts()).toEqual([]);
  });

  it("starts by itself for a returning visitor who accepted", () => {
    localStorage.setItem(CONSENT_STORAGE_KEY, "granted");
    render(site);
    expect(banner()).not.toBeInTheDocument();
    expect(scripts()).toHaveLength(1);
  });

  it("reopens from the cookie settings, moving focus there and back", () => {
    localStorage.setItem(CONSENT_STORAGE_KEY, "denied");
    render(site);
    press("Cookie settings");
    expect(banner()).toHaveFocus();
    press("Accept");
    expect(screen.getByRole("button", { name: "Cookie settings" })).toHaveFocus();
    expect(scripts()).toHaveLength(1);
  });

  it("asks again when the stored answer is not one of ours", () => {
    localStorage.setItem(CONSENT_STORAGE_KEY, "maybe");
    render(site);
    expect(banner()).toBeInTheDocument();
  });

  it("keeps the answer for the page when storage is blocked", () => {
    const blocked = () => {
      throw new DOMException("blocked", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    render(site);
    press("Reject");
    expect(banner()).not.toBeInTheDocument();
    expect(scripts()).toEqual([]);
  });
});

describe("without the consent banner (cookieless analytics, the default)", () => {
  it("starts at once and stops listening on unmount", () => {
    const { rerender } = render(
      <>
        <Analytics config={config} consentRequired={false} />
        <a href="#book" data-cta="book-call">
          Book
        </a>
        <a href="#other">Other</a>
      </>,
    );
    expect(scripts()).toHaveLength(1);
    fireEvent.click(screen.getByText("Other"));
    fireEvent.click(screen.getByText("Book"));
    expect(events()).toEqual(["Book a call"]);

    rerender(
      <a href="#book" data-cta="book-call">
        Book
      </a>,
    );
    fireEvent.click(screen.getByText("Book"));
    expect(events()).toHaveLength(1);
  });

  it("ignores the consent store", () => {
    render(<Analytics config={config} consentRequired={false} />);
    act(() => chooseConsent("denied"));
    expect(scripts()).toHaveLength(1);
  });
});
