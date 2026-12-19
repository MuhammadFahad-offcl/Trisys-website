import { render, screen } from "@testing-library/react";

import HomePage from "@/app/page";

describe("smoke", () => {
  it("renders the placeholder home page heading", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "TRISYS — Systems & Innovation",
    );
  });
});
