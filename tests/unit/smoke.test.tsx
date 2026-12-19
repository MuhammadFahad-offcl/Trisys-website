import { render, screen } from "@testing-library/react";

import HomePage from "@/app/page";
import { heroCopy } from "@/content/site";

describe("smoke", () => {
  it("renders the home page with the hero heading as its only h1", () => {
    render(<HomePage />);
    const h1s = screen.getAllByRole("heading", { level: 1 });
    expect(h1s).toHaveLength(1);
    expect(h1s[0]).toHaveTextContent(heroCopy.heading);
  });
});
