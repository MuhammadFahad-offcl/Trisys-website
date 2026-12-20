"use client";

import { ErrorMessage, type ErrorPageProps } from "@/components/layout/ErrorMessage";

/** Shown in place of a page that failed. Header and footer stay. */
export default function PageError(props: ErrorPageProps) {
  return <ErrorMessage {...props} />;
}
