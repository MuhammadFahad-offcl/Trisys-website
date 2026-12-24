import type { Locator, Page } from "@playwright/test";

/** Helpers for the inquiry form, shared by the mocked and the full-flow suite. */

export const VISITOR = {
  fullName: "Ada Example",
  workEmail: "ada@prospect.example",
  problem: "We copy orders between two systems by hand every day.",
};

export const inquiryForm = (page: Page): Locator => page.locator("#contact form");

export async function fillInquiry(
  form: Locator,
  { fullName, workEmail, problem }: Partial<typeof VISITOR> = {},
): Promise<void> {
  await form.getByLabel("Full Name").fill(fullName ?? VISITOR.fullName);
  await form.getByLabel("Email").fill(workEmail ?? VISITOR.workEmail);
  await form.getByLabel(/^What is slowing you down/).fill(problem ?? VISITOR.problem);
  await form.getByRole("checkbox").check();
}
