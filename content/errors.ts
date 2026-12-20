/**
 * Copy of the error pages (app/error.tsx, app/global-error.tsx). Not in `content/site.ts`,
 * because these pages are client code and would pull all copy of the site into the browser.
 */
export const errorCopy = {
  eyebrow: "Error",
  heading: "Something went wrong",
  body: "This page could not be shown. Please try again. If that does not help, write to us at",
  email: "hello@trisys.solutions",
  retry: "Try again",
  home: "Go to the home page",
  reference: "Reference:",
} as const;
