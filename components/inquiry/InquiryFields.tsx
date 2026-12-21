import type { ReactNode } from "react";

import type { inquiryFormCopy } from "@/content/site";
import { cn } from "@/lib/cn";
import type { VisibleErrors } from "@/lib/inquiry-client";
import { HONEYPOT_FIELD, type VisibleField } from "@/lib/inquiry-fields";
import { focusRing } from "@/lib/styles";

import {
  controlClasses,
  controlProps,
  FieldErrorText,
  fieldId,
  FormField,
  RequiredMark,
} from "./FormField";

export type InquiryFormCopy = typeof inquiryFormCopy;

export interface SelectOption {
  value: string;
  label: string;
}

/** The form's inputs (design l. 904–949), plus consent and honeypot (ARD §6.2). */
export function InquiryFields({
  copy,
  inquiryTypeOptions,
  serviceOptions,
  budgetOptions,
  errors,
  privacyLink,
}: {
  copy: InquiryFormCopy;
  inquiryTypeOptions: readonly SelectOption[];
  serviceOptions: readonly SelectOption[];
  budgetOptions: readonly SelectOption[];
  errors: VisibleErrors;
  privacyLink: ReactNode;
}) {
  const message = (field: VisibleField): string | undefined => {
    const code = errors[field];
    if (code === undefined) return undefined;
    const messages: Partial<Record<typeof code, string>> = copy.errors[field];
    return messages[code] ?? copy.errorFallback;
  };
  const wrapper = (field: Exclude<VisibleField, "consent">) => ({
    field,
    label: copy.fields[field].label,
    error: message(field),
  });
  const control = (field: VisibleField) => controlProps(field, message(field));

  return (
    <>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <FormField {...wrapper("fullName")}>
          <input
            {...control("fullName")}
            type="text"
            autoComplete="name"
            aria-required="true"
            placeholder={copy.fields.fullName.placeholder}
            className={controlClasses}
          />
        </FormField>
        <FormField {...wrapper("workEmail")}>
          <input
            {...control("workEmail")}
            type="email"
            autoComplete="email"
            aria-required="true"
            placeholder={copy.fields.workEmail.placeholder}
            className={controlClasses}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <FormField {...wrapper("company")} optionalLabel={copy.optional}>
          <input
            {...control("company")}
            type="text"
            autoComplete="organization"
            placeholder={copy.fields.company.placeholder}
            className={controlClasses}
          />
        </FormField>
        <FormField {...wrapper("inquiryType")}>
          {/* No empty choice, like intelliov.com: "General question" is the default. */}
          <select {...control("inquiryType")} defaultValue="general" className={controlClasses}>
            {inquiryTypeOptions.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <FormField {...wrapper("service")} optionalLabel={copy.optional}>
          <select {...control("service")} className={controlClasses}>
            <option value="">{copy.fields.service.placeholder}</option>
            {serviceOptions.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField {...wrapper("budgetTimeline")} optionalLabel={copy.optional}>
          <select {...control("budgetTimeline")} className={controlClasses}>
            <option value="">{copy.fields.budgetTimeline.placeholder}</option>
            {budgetOptions.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField {...wrapper("problem")}>
        <textarea
          {...control("problem")}
          rows={4}
          aria-required="true"
          placeholder={copy.fields.problem.placeholder}
          className={controlClasses}
        />
      </FormField>

      <div className="flex flex-col gap-2">
        <div className="flex items-start gap-3">
          <input
            {...control("consent")}
            type="checkbox"
            aria-required="true"
            className={cn("inquiry-checkbox", focusRing.navy)}
          />
          <p className="pt-0.5 font-body text-body-sm text-on-surface-muted">
            {/* The padding makes the tap area 44 px tall without moving the text. */}
            <label htmlFor={fieldId("consent")} className="cursor-pointer py-3">
              {copy.consent}
              <RequiredMark />
            </label>{" "}
            {copy.consentPolicyPrefix} {privacyLink}
          </p>
        </div>
        <FieldErrorText field="consent" error={message("consent")} />
      </div>

      {/* Off screen rather than display:none, which bots skip. The data attributes keep
          password managers from filling it in, which would discard a real inquiry. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor="inquiry-website-url">{copy.honeypot}</label>
        <input
          id="inquiry-website-url"
          name={HONEYPOT_FIELD}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          data-1p-ignore=""
          data-bwignore=""
          data-lpignore="true"
        />
      </div>
    </>
  );
}
