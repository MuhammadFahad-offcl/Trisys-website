import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { MobileNav } from "@/components/layout/MobileNav";
import { BookCallLink } from "@/components/ui/BookCallLink";
import type { NavLink } from "@/config/site";

const links: NavLink[] = [
  { label: "How We Help", href: "/#pillars" },
  { label: "Case Studies", href: "/#outcomes" },
  { label: "Process", href: "/#workflow" },
  { label: "Impact", href: "/#impact" },
];

function setup() {
  const user = userEvent.setup();
  const view = render(
    <div>
      <p>Outside</p>
      <MobileNav
        links={links}
        toggleLabel="Toggle navigation menu"
        navLabel="Mobile"
        cta={
          <BookCallLink
            label="Book a call"
            size="sm"
            link={{ href: "https://cal.com/x", external: true }}
          />
        }
      />
    </div>,
  );
  const toggle = screen.getByRole("button", { name: "Toggle navigation menu" });
  const drawer = document.getElementById(toggle.getAttribute("aria-controls") ?? "");
  if (!drawer) throw new Error("aria-controls must point at the drawer");
  return { user, toggle, drawer, ...view };
}

describe("MobileNav", () => {
  it("starts closed, with aria-expanded=false and the drawer hidden", () => {
    const { toggle, drawer } = setup();
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(drawer).toHaveAttribute("hidden");
    expect(screen.queryByRole("navigation", { name: "Mobile" })).not.toBeInTheDocument();
  });

  it("opens on click, exposes the links and moves focus to the first one", async () => {
    const { user, toggle, drawer } = setup();
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(drawer).not.toHaveAttribute("hidden");
    const nav = screen.getByRole("navigation", { name: "Mobile" });
    expect(nav).toBe(drawer);
    expect(screen.getByRole("link", { name: "How We Help" })).toHaveFocus();
    expect(screen.getAllByRole("link")).toHaveLength(5);
  });

  it("closes on a second click", async () => {
    const { user, toggle, drawer } = setup();
    await user.click(toggle);
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(drawer).toHaveAttribute("hidden");
  });

  it("closes on Escape and returns focus to the toggle", async () => {
    const { user, toggle, drawer } = setup();
    await user.click(toggle);
    await user.keyboard("{Escape}");
    expect(drawer).toHaveAttribute("hidden");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
  });

  it("ignores other keys", async () => {
    const { user, toggle } = setup();
    await user.click(toggle);
    await user.keyboard("{Tab}");
    expect(toggle).toHaveAttribute("aria-expanded", "true");
  });

  it("closes when a nav link is chosen", async () => {
    const { user, toggle, drawer } = setup();
    await user.click(toggle);
    fireEvent.click(screen.getByRole("link", { name: "Process" }));
    expect(drawer).toHaveAttribute("hidden");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("closes when the Book a call link is chosen", async () => {
    const { user, toggle, drawer } = setup();
    await user.click(toggle);
    const book = screen.getByRole("link", { name: /Book a call/ });
    expect(book).toHaveAttribute("href", "https://cal.com/x");
    expect(book).toHaveAttribute("target", "_blank");
    fireEvent.click(book);
    expect(drawer).toHaveAttribute("hidden");
  });

  it("closes on a pointer press outside, but not inside", async () => {
    const { user, toggle, drawer } = setup();
    await user.click(toggle);
    fireEvent.pointerDown(drawer);
    expect(drawer).not.toHaveAttribute("hidden");
    fireEvent.pointerDown(screen.getByText("Outside"));
    expect(drawer).toHaveAttribute("hidden");
  });

  it("removes its document listeners when closed and when unmounted", async () => {
    const remove = vi.spyOn(document, "removeEventListener");
    const { user, toggle, unmount } = setup();
    await user.click(toggle);
    await user.keyboard("{Escape}");
    expect(remove).toHaveBeenCalledWith("keydown", expect.any(Function));
    expect(remove).toHaveBeenCalledWith("pointerdown", expect.any(Function));
    remove.mockClear();
    await user.click(toggle);
    unmount();
    expect(remove).toHaveBeenCalledWith("keydown", expect.any(Function));
    expect(remove).toHaveBeenCalledWith("pointerdown", expect.any(Function));
  });

  it("gives the toggle and links a 44px minimum tap target", async () => {
    const { user, toggle } = setup();
    expect(toggle.className).toContain("size-11");
    await user.click(toggle);
    for (const link of screen.getAllByRole("link")) {
      expect(link.className).toContain("min-h-11");
    }
  });
});
