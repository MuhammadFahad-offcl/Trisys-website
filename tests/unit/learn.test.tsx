import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { usePathname } from "next/navigation";

import { SiteChrome } from "@/components/layout/SiteChrome";
import { AccountView } from "@/components/learn/AccountView";
import { LandingView } from "@/components/learn/LandingView";
import { LearnApp } from "@/components/learn/LearnApp";
import { LearnProvider } from "@/components/learn/LearnProvider";
import { MicButton } from "@/components/learn/MicButton";
import { StreamedDocument } from "@/components/learn/StreamedDocument";
import { documentFor } from "@/content/learn/documents";
import { gradeOf, titleOf, topicOf } from "@/content/learn/titles";
import {
  personas,
  refinements,
  roles,
  toolById,
  toolForPrompt,
  tools,
  type ToolId,
} from "@/content/learn/tools";

import { setReducedMotion } from "./helpers/browser";

vi.mock("next/navigation", () => ({ usePathname: vi.fn(() => "/") }));

beforeEach(() => {
  // jsdom has no modal dialogs.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  window.scrollTo = vi.fn();
  window.location.hash = "";
});

const heading = (name: string) => screen.findByRole("heading", { level: 1, name });

describe("mock documents", () => {
  it.each([
    ["Create a quiz on fractions for Grade 4", "fractions", "Grade 4"],
    [
      "Explain solving equations with x on both sides",
      "solving equations with x on both sides",
      "your class",
    ],
    ["Quiz me on the water cycle", "the water cycle", "your class"],
    ["Letter to families about parent evening", "parent evening", "your class"],
    ["Slides about healthy eating for grade 3", "healthy eating", "Grade 3"],
    ["volcanoes", "volcanoes", "your class"],
  ])("reads topic and grade from %j", (prompt, topic, grade) => {
    expect(topicOf(prompt)).toBe(topic);
    expect(gradeOf(prompt)).toBe(grade);
  });

  it("shortens very long topics", () => {
    expect(topicOf("long ".repeat(40))).toHaveLength(70);
  });

  it("gives every tool five different versions that mention nothing undefined", () => {
    for (const { id, prompts } of tools) {
      const versions = (["original", ...refinements.map((r) => r.id)] as const).map((variant) =>
        documentFor({ toolId: id, prompt: prompts[0], variant }),
      );
      expect(new Set(versions).size, id).toBe(5);
      expect(versions.join(), id).not.toMatch(/undefined|\$\{/);
      expect(versions[1]!.length, id).toBeLessThan(versions[0]!.length);
    }
  });

  it("sends each tool's own example prompts and every starter to a fitting tool", () => {
    const expected: Partial<Record<ToolId, string>> = {
      quiz: "Quiz on photosynthesis for Grade 7",
      lesson: "Lesson plan on ecosystems for Grade 7",
      newsletter: "Letter to families about parent evening",
      attendance: "Attendance check-in list for Grade 9",
      feedback: "Feedback on a lab report for Grade 8",
      homework: "Help me understand photosynthesis",
      chat: "Good morning",
    };
    for (const [id, prompt] of Object.entries(expected)) expect(toolForPrompt(prompt)).toBe(id);
    for (const role of roles) {
      for (const starter of personas[role].starters)
        expect(toolForPrompt(starter)).not.toBe("chat");
    }
  });

  it("rejects an unknown tool", () => {
    expect(() => toolById("nope" as ToolId)).toThrow("Unknown tool");
    expect(titleOf({ toolId: "quiz", prompt: "Quiz on decimals" })).toBe("Quiz: decimals");
  });
});

describe("streaming and voice", () => {
  it("writes the text bit by bit, then reports once", () => {
    vi.useFakeTimers();
    const done = vi.fn();
    const text = "## Goal\nOne\n- Two\n- Three\n1. Four";
    const { container } = render(<StreamedDocument text={text} animate onDone={done} />);
    act(() => vi.advanceTimersByTime(60));
    expect(container.textContent).not.toContain("Four");
    act(() => vi.advanceTimersByTime(3000));
    expect(container.textContent).toBe("GoalOneTwoThreeFour");
    expect(done).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it("the microphone fills in its sample, and a second tap cancels", () => {
    vi.useFakeTimers();
    const onText = vi.fn();
    render(<MicButton sample="Hello" onText={onText} />);
    const press = (name: RegExp) => act(() => screen.getByRole("button", { name }).click());
    press(/Speak/);
    press(/Stop/);
    act(() => vi.advanceTimersByTime(5000));
    expect(onText).not.toHaveBeenCalled();
    press(/Speak/);
    act(() => vi.advanceTimersByTime(5000));
    expect(onText).toHaveBeenCalledExactlyOnceWith("Hello");
    vi.useRealTimers();
  });
});

describe("the app", () => {
  const start = () => {
    setReducedMotion(true);
    render(<LearnApp />);
    return userEvent.setup();
  };

  it("adapts Home to the role and finds tools by name", async () => {
    const user = start();
    await heading("Hello, Sara");
    await user.click(screen.getByRole("radio", { name: "Student" }));
    await heading("Hello, Omar");
    expect(screen.getByRole("button", { name: /^Study guide: solving equations/ })).toBeVisible();
    await user.type(screen.getByRole("textbox"), "presen");
    await user.click(screen.getByRole("button", { name: "Open Presentations" }));
    expect(await screen.findByRole("dialog", { name: "Presentations" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("sends a question from Home to the chat, where the answer can be saved", async () => {
    const user = start();
    await user.type(screen.getByRole("textbox"), "Quiz on volcanoes{Enter}");
    await heading("Chat");
    expect(await screen.findByText(/^Five questions on volcanoes/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("button", { name: "Saved" })).toBeDisabled();
    await user.type(screen.getByRole("textbox", { name: "Your message" }), "Good morning{Enter}");
    expect(await screen.findByText(/^Here is a way into Good morning/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "New chat" }));
    expect(screen.getByRole("list", { name: "Ideas for a teacher" })).toBeVisible();
    await user.click(screen.getByRole("link", { name: "Library" }));
    expect(await screen.findByRole("button", { name: /^Quiz: volcanoes/ })).toBeVisible();
  });

  it("runs a tool, refines, edits, copies and saves", async () => {
    const user = start();
    await user.click(screen.getByRole("link", { name: "Tools" }));
    await heading("Tools");
    await user.click(await screen.findByRole("button", { name: "Communication" }));
    expect(screen.queryByRole("button", { name: /^Lesson Planner/ })).toBeNull();
    await user.click(screen.getByRole("button", { name: /^Family Newsletter/ }));
    const sheet = within(await screen.findByRole("dialog"));
    await user.selectOptions(sheet.getByLabelText("Tool"), "Lesson Planner");
    await user.click(sheet.getByRole("button", { name: "Lesson plan on ecosystems for Grade 7" }));
    await user.click(sheet.getByRole("button", { name: "Create lesson plan" }));
    const shorter = sheet.getByRole("button", { name: "Shorter" });
    await user.click(shorter);
    expect(shorter).toHaveAttribute("aria-pressed", "true");
    await user.click(shorter);
    expect(shorter).toHaveAttribute("aria-pressed", "false");
    await user.click(sheet.getByRole("button", { name: "Copy" }));
    expect(await navigator.clipboard.readText()).toMatch(/^Lesson plan: ecosystems\n/);
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("blocked"));
    await user.click(sheet.getByRole("button", { name: "Copied" }));
    expect(await sheet.findByText(/Copying is blocked/)).toBeVisible();
    await user.click(sheet.getByRole("button", { name: "Edit" }));
    expect(sheet.getByLabelText("What do you need?")).toHaveValue(
      "Lesson plan on ecosystems for Grade 7",
    );
    await user.click(sheet.getByRole("button", { name: "Create lesson plan" }));
    await user.click(sheet.getByRole("button", { name: "Save to Library" }));
    await user.click(sheet.getByRole("button", { name: "View in Library" }));
    await heading("Library");
  });

  it("searches, filters, resumes and deletes saved work", async () => {
    const user = start();
    await user.click(screen.getByRole("link", { name: "Library" }));
    await user.type(await screen.findByRole("searchbox"), "maths grade 8");
    expect(screen.getByText("1 item")).toBeVisible();
    await user.type(screen.getByRole("searchbox"), " zzz");
    await user.click(screen.getByRole("button", { name: "Show everything" }));
    expect(screen.getByText("7 items")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Quiz" }));
    await user.click(screen.getByRole("button", { name: /^Quiz: photosynthesis/ }));
    await user.click(screen.getByRole("button", { name: "Resume in Rubric & Quiz" }));
    const sheet = within(await screen.findByRole("dialog", { name: "Rubric & Quiz" }));
    await user.click(sheet.getByRole("button", { name: "Simplify" }));
    await user.click(sheet.getByRole("button", { name: "Save to Library" }));
    await user.click(sheet.getByRole("button", { name: "Close" }));
    // Replaced, not added a second time.
    await user.click(screen.getByRole("button", { name: /^Quiz: photosynthesis.*Just now/ }));
    await user.click(screen.getByRole("button", { name: "Delete from Library" }));
    expect(screen.getByText("6 items")).toBeVisible();
  });
});

describe("AccountView", () => {
  it("signs out other devices and this one", async () => {
    render(
      <LearnProvider>
        <AccountView />
      </LearnProvider>,
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Sign out Staff room PC" }));
    expect(screen.getByText("Staff room PC is signed out.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Sign out iPhone 15" }));
    await user.click(screen.getByRole("button", { name: "Sign back in" }));
    expect(screen.getByText("MacBook Air")).toBeVisible();
    expect(screen.queryByText("Staff room PC")).toBeNull();
  });
});

describe("LandingView", () => {
  it("checks the demo form and sends nothing", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    render(<LandingView />);
    const user = userEvent.setup();
    await user.click(screen.getAllByRole("button", { name: "Book a Demo" })[0]!);
    await user.click(screen.getByRole("button", { name: "Request a demo" }));
    expect(screen.getByLabelText("Your name")).toHaveFocus();
    await user.type(screen.getByLabelText("Your name"), "Ada");
    await user.type(screen.getByLabelText("Work email"), "ada@school.example");
    await user.type(screen.getByLabelText("School or district"), "Northfield");
    await user.click(screen.getByRole("button", { name: "Request a demo" }));
    expect(screen.getByText(/did not send or store/)).toBeVisible();
    expect(fetchSpy).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("switches roles with the arrow keys, examples and the menu by tap", async () => {
    setReducedMotion(true);
    render(<LandingView />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("tab", { name: "Teachers" }));
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Admins" })).toHaveFocus();
    expect(screen.getByRole("tabpanel", { name: "Admins" })).toHaveTextContent("Attendance");
    await user.click(screen.getByRole("button", { name: "Tell families" }));
    expect(screen.getByText(/^Please join us for the science fair/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    await user.click(screen.getByRole("link", { name: "Pricing" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("SiteChrome", () => {
  const show = (path: string) => {
    vi.mocked(usePathname).mockReturnValue(path);
    render(
      <SiteChrome before="" header={<header>Site</header>} footer="" mainId="main">
        Page
      </SiteChrome>,
    );
    return screen.queryByRole("banner");
  };

  it.each(["/", "/privacy", "/learning"])("frames %s", (path) => {
    expect(show(path)).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("Page");
  });

  it.each(["/learn", "/learn/landing"])("leaves %s alone", (path) => {
    expect(show(path)).toBeNull();
  });
});
