"use client";

import { ErrorMessage, type ErrorPageProps } from "@/components/layout/ErrorMessage";
import { errorCopy } from "@/content/errors";

import "./globals.css";

/**
 * Last resort: the layout itself failed, so this replaces the whole document. It has no web
 * fonts, because they are set up by the layout.
 */
export default function GlobalError(props: ErrorPageProps) {
  return (
    <html lang="en">
      <body className="bg-canvas font-body text-on-canvas antialiased">
        <title>{`${errorCopy.heading} | TRISYS`}</title>
        <main>
          <ErrorMessage {...props} />
        </main>
      </body>
    </html>
  );
}
