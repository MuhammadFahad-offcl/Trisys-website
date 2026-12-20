"use client";

import { useRef, useState, type FormEvent, type RefObject } from "react";
import { flushSync } from "react-dom";

import { trackEvent } from "@/lib/analytics";
import { focusInView } from "@/lib/focus";
import {
  loadSchema,
  readDraft,
  sendInquiry,
  validateDraft,
  type InquiryDraft,
  type VisibleErrors,
} from "@/lib/inquiry-client";
import { VISIBLE_FIELDS } from "@/lib/inquiry-fields";
import type { InquiryErrorCode } from "@/types/api";

import { useTurnstile } from "./useTurnstile";

/** A failed download is tried again on submit, so nothing is lost here. */
const prefetchSchema = () => void loadSchema().catch(() => undefined);

/** Behaviour of the inquiry form (ARD §6.2). The inputs themselves are uncontrolled. */
export function useInquiryForm({
  widgetRef,
  turnstileSiteKey,
  onAccepted,
}: {
  widgetRef: RefObject<HTMLElement | null>;
  turnstileSiteKey: string | undefined;
  onAccepted: () => void;
}) {
  const getToken = useTurnstile(widgetRef, turnstileSiteKey, prefetchSchema);
  const [errors, setErrors] = useState<VisibleErrors>({});
  const [failure, setFailure] = useState<InquiryErrorCode>();
  const [sending, setSending] = useState(false);
  /** Set at once, unlike state, so the second click of a double click sees it. */
  const busy = useRef(false);
  /** The inquiry the API may already have, and the key it was sent with. */
  const unconfirmed = useRef<{ content: string; key: string } | null>(null);

  /** Shows the problem, then moves focus to where the visitor can act on it. */
  const fail = (form: HTMLFormElement, code: InquiryErrorCode, invalid: VisibleErrors = {}) => {
    busy.current = false;
    // Rendered before focus moves, so a screen reader reads the field with its error.
    flushSync(() => {
      setSending(false);
      setFailure(code);
      setErrors(invalid);
    });
    const field = VISIBLE_FIELDS.find((name) => invalid[name]);
    const target = field
      ? form.elements.namedItem(field)
      : form.querySelector("button[type=submit]");
    if (target instanceof HTMLElement) focusInView(target);
  };

  /** The same inquiry keeps its key, so a retry is never stored twice. An edited one is new. */
  const keyFor = (draft: InquiryDraft): string => {
    const content = JSON.stringify(draft);
    if (unconfirmed.current?.content !== content) {
      unconfirmed.current = { content, key: crypto.randomUUID() };
    }
    return unconfirmed.current.key;
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const draft = readDraft(form);
    busy.current = true;
    const invalid = await validateDraft(draft);
    if (Object.keys(invalid).length > 0) return fail(form, "validation_failed", invalid);

    setSending(true);
    setFailure(undefined);
    setErrors({});

    const turnstileToken = await getToken();
    if (!turnstileToken) return fail(form, "spam_check_failed");
    const result = await sendInquiry(draft, { turnstileToken, idempotencyKey: keyFor(draft) });
    if (result.status === "accepted") {
      trackEvent("Inquiry submitted");
      return onAccepted();
    }
    if (result.status === "unknown") return fail(form, "server_error");
    unconfirmed.current = null;
    fail(form, result.code, result.errors);
  };

  /** Once a field has an error, re-check it while the visitor corrects it. */
  const recheck = async (event: FormEvent<HTMLFormElement>) => {
    const { name } = event.target as HTMLInputElement;
    const form = event.currentTarget;
    const field = VISIBLE_FIELDS.find((candidate) => candidate === name);
    if (!field || !errors[field]) return;
    const current = (await validateDraft(readDraft(form)))[field];
    setErrors((previous) => ({ ...previous, [field]: current }));
  };

  return { errors, failure, sending, submit, recheck };
}
