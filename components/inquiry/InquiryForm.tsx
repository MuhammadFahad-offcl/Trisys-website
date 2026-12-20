"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { useHydrated } from "@/hooks/useHydrated";
import { useInquiryForm } from "@/hooks/useInquiryForm";
import { cn } from "@/lib/cn";
import { focusInView } from "@/lib/focus";
import { focusRing, primaryButtonClasses } from "@/lib/styles";
import type { InquiryErrorCode } from "@/types/api";

import { InquiryFields, type BudgetOption, type InquiryFormCopy } from "./InquiryFields";

export interface InquiryFormProps {
  copy: InquiryFormCopy;
  failureMessages: Record<InquiryErrorCode, string>;
  email: string;
  budgetOptions: readonly BudgetOption[];
  turnstileSiteKey: string | undefined;
  privacyLink: ReactNode;
  /** Replaces the form once the inquiry has been accepted. */
  confirmation: ReactNode;
}

/** Inquiry form (design l. 903–969, ARD §6.2). Copy arrives as props, see ARCHITECTURE.md. */
export function InquiryForm({ confirmation, ...props }: InquiryFormProps) {
  const [accepted, setAccepted] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const confirmationRef = useRef<HTMLDivElement>(null);

  // The button that had focus is gone with the form.
  useEffect(() => {
    if (accepted && confirmationRef.current) focusInView(confirmationRef.current);
  }, [accepted]);

  return (
    <>
      {accepted ? (
        <div
          ref={confirmationRef}
          id="inquiry-confirmation"
          tabIndex={-1}
          className="focus:outline-none"
        >
          {confirmation}
        </div>
      ) : (
        <OpenForm {...props} onAnnounce={setAnnouncement} onAccepted={() => setAccepted(true)} />
      )}
      {/* Outlives the form: only changes to a region that stays mounted are announced. */}
      <p role="status" aria-live="polite" className="sr-only">
        {accepted ? props.copy.success : announcement}
      </p>
    </>
  );
}

function OpenForm({
  copy,
  failureMessages,
  email,
  budgetOptions,
  turnstileSiteKey,
  privacyLink,
  onAnnounce,
  onAccepted,
}: Omit<InquiryFormProps, "confirmation"> & {
  onAnnounce: (message: string) => void;
  onAccepted: () => void;
}) {
  const widgetRef = useRef<HTMLDivElement>(null);
  const hydrated = useHydrated();
  const { errors, failure, sending, submit, recheck } = useInquiryForm({
    widgetRef,
    turnstileSiteKey,
    onAccepted,
  });

  const announcement = sending ? copy.sending : failure ? failureMessages[failure] : "";
  useEffect(() => onAnnounce(announcement), [announcement, onAnnounce]);

  return (
    <form
      noValidate
      // Not used while JavaScript runs. Should the browser submit the form itself, POST
      // keeps the visitor's details out of the address bar and server logs.
      method="post"
      onSubmit={(event) => void submit(event)}
      onInput={(event) => void recheck(event)}
      className="relative flex flex-col gap-6"
    >
      <InquiryFields
        copy={copy}
        budgetOptions={budgetOptions}
        errors={errors}
        privacyLink={privacyLink}
      />

      {failure ? (
        <p
          data-form-failure=""
          className="rounded-xs border border-error bg-error/10 px-4 py-3 font-body text-body-sm text-error"
        >
          <TextWithEmailLink text={failureMessages[failure]} email={email} />
        </p>
      ) : null}

      <div className="pt-2">
        {/* Takes no space unless Cloudflare asks the visitor to interact. */}
        <div ref={widgetRef} data-turnstile="" className="data-interactive:mb-4" />
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <button
            type="submit"
            // Also disabled in the server HTML: nothing can send the form before React runs.
            disabled={!hydrated || sending}
            className={primaryButtonClasses({ size: "submit", className: "cursor-pointer" })}
          >
            {sending ? copy.sending : copy.submit}
          </button>
          <span className="font-body text-body-sm text-on-surface-muted">{copy.note}</span>
        </div>
      </div>
    </form>
  );
}

/** Turns the email address inside a message into a mailto link. */
function TextWithEmailLink({ text, email }: { text: string; email: string }) {
  const [before, after] = text.split(email);
  if (after === undefined) return text;
  return (
    <>
      {before}
      <a href={`mailto:${email}`} className={cn("font-semibold underline", focusRing.navy)}>
        {email}
      </a>
      {after}
    </>
  );
}
