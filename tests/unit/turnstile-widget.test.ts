import { createTurnstileWidget, TOKEN_TIMEOUT_MS } from "@/lib/turnstile-widget";

import { fakeTurnstile } from "./helpers/turnstile";

const SITE_KEY = "test-site-key";
const script = () => document.head.querySelector<HTMLScriptElement>('script[src*="turnstile"]');

function setup(width = 500) {
  const turnstile = fakeTurnstile();
  const container = document.createElement("div");
  Object.defineProperty(container, "clientWidth", { value: width });
  return { ...turnstile, container, widget: createTurnstileWidget(container, SITE_KEY) };
}

afterEach(() => {
  vi.useRealTimers();
  delete window.turnstile;
  script()?.remove();
});

describe("createTurnstileWidget", () => {
  it("loads Cloudflare's script once and renders an invisible-by-default widget", async () => {
    const { api, container, widget, options, pass } = setup();
    widget.prepare();
    widget.prepare();
    expect(document.head.querySelectorAll('script[src*="turnstile"]')).toHaveLength(1);
    window.turnstile = api;
    script()?.dispatchEvent(new Event("load"));
    await vi.waitFor(() => expect(api.render).toHaveBeenCalledOnce());
    expect(api.render.mock.calls[0]?.[0]).toBe(container);
    expect(options()).toMatchObject({
      sitekey: SITE_KEY,
      appearance: "interaction-only",
      size: "flexible",
    });
    await pass("token-1");
    expect(await widget.getToken()).toBe("token-1");
  });

  it("uses the compact size where the standard widget would overflow", async () => {
    const { api, widget, options } = setup(276);
    window.turnstile = api;
    widget.prepare();
    await vi.waitFor(() => expect(options().size).toBe("compact"));
  });

  it("gives every token out once and then asks for a new one", async () => {
    const { api, widget, pass } = setup();
    window.turnstile = api;
    const first = widget.getToken();
    await vi.waitFor(() => expect(api.render).toHaveBeenCalled());
    await pass("token-1");
    expect(await first).toBe("token-1");
    const second = widget.getToken();
    expect(api.reset).toHaveBeenCalledExactlyOnceWith("widget-1");
    await pass("token-2");
    expect(await second).toBe("token-2");
  });

  it("does not hand out an expired token", async () => {
    const { api, widget, options, pass } = setup();
    window.turnstile = api;
    widget.prepare();
    await vi.waitFor(() => expect(api.render).toHaveBeenCalled());
    await pass("old");
    options()["expired-callback"]();
    const pending = widget.getToken();
    // Cloudflare refreshes by itself, so a reset here would only restart the check.
    expect(api.reset).not.toHaveBeenCalled();
    await pass("fresh");
    expect(await pending).toBe("fresh");
  });

  it("reports a failed check and starts over on the next attempt", async () => {
    const { api, widget, fail, pass } = setup();
    window.turnstile = api;
    const failed = widget.getToken();
    await vi.waitFor(() => expect(api.render).toHaveBeenCalled());
    await fail();
    expect(await failed).toBeUndefined();
    const retry = widget.getToken();
    expect(api.reset).toHaveBeenCalledOnce();
    await pass("token-2");
    expect(await retry).toBe("token-2");
  });

  it("reports a blocked script and tries to load it again", async () => {
    const { api, widget, pass } = setup();
    const blocked = widget.getToken();
    script()?.dispatchEvent(new Event("error"));
    expect(await blocked).toBeUndefined();
    expect(script()).toBeNull();

    const retry = widget.getToken();
    window.turnstile = api;
    script()?.dispatchEvent(new Event("load"));
    await vi.waitFor(() => expect(api.render).toHaveBeenCalled());
    await pass("token-1");
    expect(await retry).toBe("token-1");
  });

  it("treats a script that loads without its API as blocked", async () => {
    const { widget } = setup();
    const pending = widget.getToken();
    script()?.dispatchEvent(new Event("load"));
    expect(await pending).toBeUndefined();
  });

  it("gives up waiting after a while, and keeps a token that arrives late", async () => {
    vi.useFakeTimers();
    const { api, widget, pass } = setup();
    window.turnstile = api;
    const pending = widget.getToken();
    await vi.advanceTimersByTimeAsync(TOKEN_TIMEOUT_MS);
    expect(await pending).toBeUndefined();
    await pass("late");
    expect(await widget.getToken()).toBe("late");
  });

  it("marks the container while the visitor has to interact", async () => {
    const { api, widget, options, container } = setup();
    window.turnstile = api;
    widget.prepare();
    await vi.waitFor(() => expect(api.render).toHaveBeenCalled());
    options()["before-interactive-callback"]();
    expect(container).toHaveAttribute("data-interactive");
    options()["after-interactive-callback"]();
    expect(container).not.toHaveAttribute("data-interactive");
  });

  it("removes the widget and releases whoever is waiting when destroyed", async () => {
    const { api, widget } = setup();
    window.turnstile = api;
    const pending = widget.getToken();
    await vi.waitFor(() => expect(api.render).toHaveBeenCalled());
    widget.destroy();
    expect(await pending).toBeUndefined();
    expect(api.remove).toHaveBeenCalledWith("widget-1");
  });

  it("never contacts Cloudflare without a site key", async () => {
    const widget = createTurnstileWidget(document.createElement("div"), undefined);
    widget.prepare();
    expect(await widget.getToken()).toBeUndefined();
    expect(script()).toBeNull();
  });
});
