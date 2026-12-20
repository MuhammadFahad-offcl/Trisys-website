import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach } from "vitest";

import { installBrowserFakes } from "../unit/helpers/browser";

beforeEach(() => {
  installBrowserFakes();
});

afterEach(() => {
  cleanup();
  // Page-wide pause state (useMotionPaused) lives on <html>, outside the rendered tree.
  delete document.documentElement.dataset.motion;
});
