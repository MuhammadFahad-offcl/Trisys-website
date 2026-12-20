import { render, screen } from "@testing-library/react";

import { ErrorMessage } from "@/components/layout/ErrorMessage";
import { errorCopy } from "@/content/errors";
import { brand } from "@/content/site";

const retry = vi.fn();

it("offers another try, the home page and the team's email address", () => {
  render(<ErrorMessage error={new Error("x")} retry={retry} />);
  screen.getByRole("button", { name: "Try again" }).click();
  expect(retry).toHaveBeenCalledOnce();
  expect(screen.getByRole("link", { name: "Go to the home page" })).toHaveAttribute("href", "/");
  expect(screen.getByRole("link", { name: brand.email })).toHaveAttribute(
    "href",
    `mailto:${brand.email}`,
  );
  // The address is written twice in the content, to keep the site's copy out of this bundle.
  expect(errorCopy.email).toBe(brand.email);
});

it("shows the reference number of a server error, but never the error", () => {
  const error = Object.assign(new Error("password=hunter2 at /srv/db.ts"), { digest: "1234567" });
  const { container } = render(<ErrorMessage error={error} retry={retry} />);
  expect(container).toHaveTextContent("Reference: 1234567");
  expect(container).not.toHaveTextContent(/hunter2|db\.ts/);
});

it.each([["text"], [undefined], [{ digest: "1" }], [new Error("no digest")]])(
  "copes with %o being thrown",
  (error) => {
    render(<ErrorMessage error={error} retry={retry} />);
    expect(screen.getByRole("alert")).toHaveTextContent(errorCopy.heading);
    expect(screen.queryByText(/Reference/)).not.toBeInTheDocument();
  },
);
