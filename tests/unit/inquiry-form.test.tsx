import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";

import { InquiryPanel } from "@/components/inquiry/InquiryPanel";
import { KeepQueryOnAnchors } from "@/components/ui/KeepQueryOnAnchors";
import { SmartLink } from "@/components/ui/SmartLink";
import { SmoothSectionLinks } from "@/components/ui/SmoothSectionLinks";
import { listPlaceholders } from "@/content/placeholder";
import { inquiryApiCopy, inquiryFormCopy as copy } from "@/content/site";
import { readAttribution } from "@/lib/inquiry-client";
import type { InquiryErrorCode } from "@/types/api";

import { enterViewport, observedCount, placeBelowViewport } from "./helpers/browser";
import { fakeTurnstile } from "./helpers/turnstile";

const VALID = {
  fullName: "Ada Example",
  workEmail: "ada@prospect.example",
  problem: "We copy orders between two systems by hand.",
};
const booking = { href: "https://cal.example/trisys", external: true };

const nameField = () => screen.getByLabelText(/^Full Name/);
const emailField = () => screen.getByLabelText(/^Email/);
const companyField = () => screen.getByLabelText(/^Business/);
const budgetField = () => screen.getByLabelText(/^Budget/);
const problemField = () => screen.getByLabelText(/^What is slowing you down/);
const consentField = () => screen.getByRole("checkbox");
const submitButton = () => screen.getByRole("button", { name: /^Send/ });
const status = () => screen.getByRole("status");
const failureBox = () => document.querySelector<HTMLElement>("[data-form-failure]");

const type = (field: HTMLElement, value: string) => fireEvent.input(field, { target: { value } });

function fill(values: Partial<typeof VALID> = {}, consent = true) {
  const { fullName, workEmail, problem } = { ...VALID, ...values };
  type(nameField(), fullName);
  type(emailField(), workEmail);
  type(problemField(), problem);
  if (consent) fireEvent.click(consentField());
}

type Answer = () => Promise<Response>;
const accept: Answer = async () => Response.json({ ok: true });
const refuse =
  (httpStatus: number, code: InquiryErrorCode, fieldErrors?: Record<string, string>): Answer =>
  async () =>
    Response.json(
      { ok: false, error: { code, message: "unused", fieldErrors } },
      { status: httpStatus },
    );

/** Renders the form with a passing spam check; `answers` are the API's replies in order. */
function setup(...answers: Answer[]) {
  const turnstile = fakeTurnstile();
  window.turnstile = turnstile.api;
  let tokens = 0;
  const pass = () => setTimeout(() => turnstile.options().callback(`token-${++tokens}`));
  const { render: renderWidget } = turnstile.api;
  const rendered = renderWidget.getMockImplementation();
  renderWidget.mockImplementation((...args) => {
    pass();
    return rendered?.(...args) ?? "";
  });
  turnstile.api.reset.mockImplementation(pass);

  const request = vi.fn<typeof fetch>();
  for (const answer of answers) request.mockImplementationOnce(answer);
  vi.stubGlobal("fetch", request);
  render(<InquiryPanel turnstileSiteKey="test-site-key" booking={booking} />);
  const sent = () => request.mock.calls.map(([, init]) => JSON.parse(String(init?.body)));
  return { turnstile, request, sent };
}

afterEach(() => {
  delete window.turnstile;
  window.history.replaceState(null, "", "/");
});

describe("validation", () => {
  it.each([
    ["no name", nameField, { fullName: " " }, copy.errors.fullName.required],
    ["a 1-letter name", nameField, { fullName: "A" }, copy.errors.fullName.too_short],
    ["a long name", nameField, { fullName: "a".repeat(121) }, copy.errors.fullName.too_long],
    ["no email", emailField, { workEmail: "" }, copy.errors.workEmail.required],
    ["a malformed email", emailField, { workEmail: "ada@" }, copy.errors.workEmail.invalid],
    [
      "a long email",
      emailField,
      { workEmail: `${"a".repeat(250)}@b.co` },
      copy.errors.workEmail.too_long,
    ],
    ["no problem", problemField, { problem: "" }, copy.errors.problem.required],
    ["a short problem", problemField, { problem: "Too short" }, copy.errors.problem.too_short],
    ["a long problem", problemField, { problem: "a".repeat(4001) }, copy.errors.problem.too_long],
  ])("%s: shows the error at the field and focuses it", async (_case, field, values, error) => {
    const { request } = setup();
    fill(values);
    fireEvent.click(submitButton());
    await waitFor(() => expect(field()).toHaveAccessibleDescription(error));
    expect(field()).toBeInvalid();
    expect(field()).toHaveFocus();
    // Announced in an effect, so it can come just after the field error.
    await waitFor(() => expect(status()).toHaveTextContent(inquiryApiCopy.validation_failed));
    expect(request).not.toHaveBeenCalled();
  });

  it("requires consent", async () => {
    const { request } = setup();
    fill({}, false);
    fireEvent.click(submitButton());
    await waitFor(() =>
      expect(consentField()).toHaveAccessibleDescription(copy.errors.consent.required),
    );
    expect(consentField()).toHaveFocus();
    expect(request).not.toHaveBeenCalled();
  });

  it("limits the optional company field", async () => {
    setup();
    fill();
    type(companyField(), "a".repeat(201));
    fireEvent.click(submitButton());
    await waitFor(() =>
      expect(companyField()).toHaveAccessibleDescription(copy.errors.company.too_long),
    );
  });

  it("reports all fields at once and focuses the first", async () => {
    setup();
    fireEvent.click(submitButton());
    await waitFor(() => expect(nameField()).toHaveFocus());
    for (const field of [nameField(), emailField(), problemField(), consentField()]) {
      expect(field).toBeInvalid();
      expect(field).toHaveAttribute("aria-required", "true");
    }
    for (const field of [companyField(), budgetField()]) expect(field).toBeValid();
  });

  it("re-checks a field with an error while it is corrected, and only that field", async () => {
    setup();
    fireEvent.click(submitButton());
    await waitFor(() => expect(nameField()).toBeInvalid());
    type(nameField(), "A");
    await waitFor(() =>
      expect(nameField()).toHaveAccessibleDescription(copy.errors.fullName.too_short),
    );
    type(nameField(), "Ada");
    await waitFor(() => expect(nameField()).toBeValid());
    expect(emailField()).toHaveAccessibleDescription(copy.errors.workEmail.required);
  });

  it("does not complain while a visitor is still filling in the form", () => {
    setup();
    type(nameField(), "A");
    expect(nameField()).toBeValid();
  });
});

describe("sending", () => {
  it("sends the inquiry with token, key and attribution, then shows the confirmation", async () => {
    window.history.replaceState(null, "", "/?utm_source=outreach&utm_medium=email");
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    const { sent } = setup(() => held.then(accept));
    fill();
    fireEvent.change(budgetField(), { target: { value: "unsure" } });
    fireEvent.click(submitButton());
    await waitFor(() => expect(submitButton()).toHaveTextContent(copy.sending));
    expect(submitButton()).toBeDisabled();
    await waitFor(() => expect(status()).toHaveTextContent(copy.sending));
    release();

    const success = await screen.findByText(copy.success, { selector: "#inquiry-confirmation p" });
    expect(success.closest("#inquiry-confirmation")).toHaveFocus();
    expect(status()).toHaveTextContent(copy.success);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Book a call now/ })).toHaveAttribute(
      "href",
      booking.href,
    );
    expect(sent()).toEqual([
      {
        ...VALID,
        company: "",
        inquiryType: "general",
        service: "",
        budgetTimeline: "unsure",
        consent: true,
        website_url: "",
        turnstileToken: "token-1",
        idempotencyKey: expect.stringMatching(/^[0-9a-f-]{36}$/),
        attribution: { utmSource: "outreach", utmMedium: "email", referrer: "", landingPath: "/" },
      },
    ]);
  });

  it("sends once for a double click", async () => {
    const { request } = setup(accept);
    fill();
    const form = submitButton().closest("form") as HTMLFormElement;
    act(() => {
      form.requestSubmit();
      form.requestSubmit();
    });
    await screen.findByRole("link", { name: /^Book a call now/ });
    expect(request).toHaveBeenCalledOnce();
  });

  it.each<[string, InquiryErrorCode, Answer]>([
    ["the spam check rejects", "spam_check_failed", refuse(403, "spam_check_failed")],
    ["the limit is reached", "rate_limited", refuse(429, "rate_limited")],
    ["Turnstile is down", "server_error", refuse(503, "server_error")],
    ["nothing could be delivered", "server_error", refuse(500, "server_error")],
    ["there is no connection", "server_error", async () => Promise.reject(new TypeError())],
    ["the host answers with HTML", "server_error", async () => new Response("<h1>504</h1>")],
    [
      "the error is in a hidden field",
      "invalid_request",
      refuse(400, "validation_failed", { idempotencyKey: "invalid" }),
    ],
  ])("when %s: explains it, links the email and keeps the text", async (_case, code, answer) => {
    setup(answer);
    fill();
    fireEvent.click(submitButton());
    await waitFor(() => expect(failureBox()).toHaveTextContent(inquiryApiCopy[code]));
    await waitFor(() => expect(status()).toHaveTextContent(inquiryApiCopy[code]));
    expect(within(failureBox() as HTMLElement).getByRole("link")).toHaveAttribute(
      "href",
      "mailto:hello@trisys.solutions",
    );
    expect(submitButton()).toBeEnabled();
    expect(submitButton()).toHaveFocus();
    expect(problemField()).toHaveValue(VALID.problem);
  });

  it("shows field errors found by the server", async () => {
    setup(refuse(400, "validation_failed", { workEmail: "invalid", company: "required" }));
    fill();
    fireEvent.click(submitButton());
    await waitFor(() =>
      expect(emailField()).toHaveAccessibleDescription(copy.errors.workEmail.invalid),
    );
    expect(companyField()).toHaveAccessibleDescription(copy.errorFallback);
    expect(emailField()).toHaveFocus();
  });

  it("retries an unconfirmed inquiry with the same key and a fresh token", async () => {
    const { sent } = setup(refuse(500, "server_error"), accept);
    fill();
    fireEvent.click(submitButton());
    await waitFor(() => expect(failureBox()).toBeInTheDocument());
    fireEvent.click(submitButton());
    await screen.findByRole("link", { name: /^Book a call now/ });
    const [first, second] = sent();
    expect(second.idempotencyKey).toBe(first.idempotencyKey);
    expect(second.turnstileToken).not.toBe(first.turnstileToken);
  });

  it.each<[string, Answer, () => void]>([
    ["edited", refuse(500, "server_error"), () => type(nameField(), "Ada B. Example")],
    ["refused", refuse(403, "spam_check_failed"), () => undefined],
  ])("uses a new key once the inquiry was %s", async (_case, answer, change) => {
    const { sent } = setup(answer, accept);
    fill();
    fireEvent.click(submitButton());
    await waitFor(() => expect(failureBox()).toBeInTheDocument());
    change();
    fireEvent.click(submitButton());
    await screen.findByRole("link", { name: /^Book a call now/ });
    const [first, second] = sent();
    expect(second.idempotencyKey).not.toBe(first.idempotencyKey);
  });

  it("sends nothing when the spam check cannot run", async () => {
    const { turnstile, request } = setup();
    turnstile.api.render.mockImplementation(() => {
      throw new Error("blocked");
    });
    fill();
    fireEvent.click(submitButton());
    await waitFor(() => expect(failureBox()).toHaveTextContent(inquiryApiCopy.spam_check_failed));
    expect(request).not.toHaveBeenCalled();
  });
});

describe("markup", () => {
  it("removes the widget before its element leaves the page", async () => {
    const { turnstile } = setup(accept);
    const container = document.querySelector("[data-turnstile]");
    let attached: boolean | undefined;
    turnstile.api.remove.mockImplementation(() => (attached = container?.isConnected));
    fill();
    fireEvent.click(submitButton());
    await screen.findByRole("link", { name: /^Book a call now/ });
    await waitFor(() => expect(attached).toBe(true));
  });

  it("starts the spam check only when the form comes near the screen", async () => {
    const { turnstile } = setup();
    const container = document.querySelector("[data-turnstile]") as HTMLElement;
    placeBelowViewport(container);
    expect(turnstile.api.render).not.toHaveBeenCalled();
    enterViewport(container);
    await waitFor(() => expect(turnstile.api.render).toHaveBeenCalledOnce());
    cleanup();
    expect(turnstile.api.remove).toHaveBeenCalledOnce();
    expect(observedCount()).toBe(0);
  });

  it("hides the honeypot from people and assistive technology", async () => {
    setup();
    const honeypot = document.querySelector('input[name="website_url"]');
    expect(honeypot?.closest('[aria-hidden="true"]')).not.toBeNull();
    const user = userEvent.setup();
    for (let i = 0; i < 12; i += 1) {
      await user.tab();
      expect(honeypot).not.toHaveFocus();
    }
  });

  it("keeps the button disabled in the server HTML and never puts data in the URL", () => {
    const html = renderToString(<InquiryPanel turnstileSiteKey="test-site-key" />);
    expect(html).toMatch(/<button type="submit" disabled=""/);
    expect(html).toContain('method="post"');
    expect(html).toContain("<noscript>");
  });

  it("leaves the booking link out when there is no booking URL", async () => {
    vi.stubGlobal("fetch", vi.fn(accept));
    const { api, options } = fakeTurnstile();
    window.turnstile = api;
    render(
      <InquiryPanel
        turnstileSiteKey="test-site-key"
        booking={{ href: "/#contact", external: false }}
      />,
    );
    fill();
    fireEvent.click(submitButton());
    await waitFor(() => expect(api.render).toHaveBeenCalled());
    await act(async () => options().callback("token"));
    await waitFor(() => expect(status()).toHaveTextContent(copy.success));
    expect(screen.queryByRole("link", { name: /Book a call/ })).not.toBeInTheDocument();
  });

  it("flags the reply promise as a placeholder (ARD §9)", () => {
    const values = listPlaceholders().map((entry) => entry.value);
    expect(values).toContain("We will reply within 1 business day.");
  });

  it("offers the three lists of choices, with General question preselected", () => {
    setup(accept);
    const options = (name: string) =>
      [...(document.querySelector(`select[name="${name}"]`) as HTMLSelectElement).options].map(
        (option) => option.textContent,
      );
    expect(options("inquiryType")).toEqual([
      "General question",
      "Project quotation",
      "Book a consultation",
    ]);
    expect(document.querySelector<HTMLSelectElement>('select[name="inquiryType"]')?.value).toBe(
      "general",
    );
    expect(options("budgetTimeline")).toEqual([
      "Choose a range",
      "Under $1,500",
      "$1,500–$5,000",
      "$5,000–$15,000",
      "$15,000+",
      "Not sure yet — free audit",
    ]);
    expect(options("service")[0]).toBe("Select a service");
    expect(options("service")).toHaveLength(5);
  });
});

describe("attribution", () => {
  const at = (url: string) => new URL(url) as unknown as Location;

  it("reads campaign tags and an external referrer", () => {
    expect(
      readAttribution(
        at("https://trisys.solutions/?utm_source=a&utm_campaign=b&utm_content=c#contact"),
        "https://news.example/",
      ),
    ).toEqual({
      utmSource: "a",
      utmMedium: undefined,
      utmCampaign: "b",
      utmContent: "c",
      referrer: "https://news.example/",
      landingPath: "/",
    });
  });

  it("does not report our own pages as the referrer", () => {
    const { referrer } = readAttribution(
      at("https://trisys.solutions/"),
      "https://trisys.solutions/privacy",
    );
    expect(referrer).toBeUndefined();
  });

  it("only a click on a section link switches smooth scrolling on", () => {
    const smooth = () => document.documentElement.hasAttribute("data-smooth-scroll");
    const { unmount } = render(
      <>
        <SmoothSectionLinks />
        <SmartLink href="/#contact">Contact</SmartLink>
        <SmartLink href="/privacy">Privacy</SmartLink>
      </>,
    );
    const click = (name: string) => {
      const link = screen.getByText(name);
      link.addEventListener("click", (event) => event.preventDefault());
      fireEvent.click(link);
    };
    expect(smooth()).toBe(false);
    click("Contact");
    expect(smooth()).toBe(true);
    fireEvent.keyDown(document.body, { key: "Tab" });
    expect(smooth()).toBe(false);
    click("Contact");
    click("Privacy");
    expect(smooth()).toBe(false);
    click("Contact");
    unmount();
    expect(smooth()).toBe(false);
  });

  it("section links keep the campaign tags, other links are untouched", () => {
    window.history.replaceState(null, "", "/?utm_source=outreach");
    render(
      <>
        <KeepQueryOnAnchors />
        <SmartLink href="/#contact">Contact</SmartLink>
        <SmartLink href="/privacy">Privacy</SmartLink>
      </>,
    );
    for (const link of screen.getAllByRole("link")) {
      link.addEventListener("click", (event) => event.preventDefault());
      fireEvent.click(link);
    }
    expect(screen.getByText<HTMLAnchorElement>("Contact").href).toMatch(
      /\/\?utm_source=outreach#contact$/,
    );
    expect(screen.getByText("Privacy")).toHaveAttribute("href", "/privacy");
  });
});
