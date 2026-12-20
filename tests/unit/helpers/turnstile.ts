import { act } from "@testing-library/react";

import type { TurnstileOptions } from "@/lib/turnstile-widget";

/** Cloudflare's API with the outcome under test control. */
export function fakeTurnstile() {
  let options: TurnstileOptions | undefined;
  const widget = () => {
    if (!options) throw new Error("The widget has not been rendered");
    return options;
  };
  return {
    api: {
      render: vi.fn((_container: HTMLElement, given: TurnstileOptions) => {
        options = given;
        return "widget-1";
      }),
      reset: vi.fn(),
      remove: vi.fn(),
    },
    options: widget,
    pass: (token: string) => act(async () => widget().callback(token)),
    fail: () => act(async () => void widget()["error-callback"]()),
  };
}
