import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import type { VisibleField } from "@/lib/inquiry-fields";
import { focusRing } from "@/lib/styles";

export const fieldId = (field: VisibleField) => `inquiry-${field}`;
const errorId = (field: VisibleField) => `${fieldId(field)}-error`;

/** Attributes every control shares: name, id and the link to its error text. */
export const controlProps = (field: VisibleField, error: string | undefined) => ({
  id: fieldId(field),
  name: field,
  "aria-invalid": error !== undefined,
  "aria-describedby": error === undefined ? undefined : errorId(field),
});

/**
 * Text inputs, select and textarea (design l. 910, borders per owner Q12). The scroll
 * margin keeps the label, too, below the sticky header when focus jumps to a field.
 */
export const controlClasses = cn(
  "w-full scroll-mt-36 rounded-xs border border-input-border bg-mist px-4 py-3 font-body text-body-md text-deep-navy",
  "placeholder:text-placeholder focus:border-deep-navy aria-invalid:border-error",
  focusRing.navy,
);

export function FieldErrorText({
  field,
  error,
}: {
  field: VisibleField;
  error: string | undefined;
}) {
  return error === undefined ? null : (
    <p id={errorId(field)} className="font-body text-body-sm text-error">
      {error}
    </p>
  );
}

/** Screen readers get aria-required instead. */
export function RequiredMark() {
  return (
    <span className="text-forest-green" aria-hidden="true">
      {" "}
      *
    </span>
  );
}

export function FormField({
  field,
  label,
  optionalLabel,
  error,
  children,
}: {
  field: VisibleField;
  label: string;
  /** Text such as "(optional)". Without it the field is marked as required. */
  optionalLabel?: string;
  error: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={fieldId(field)} className="font-label text-label-md text-deep-navy">
        {label}
        {optionalLabel ? (
          <span className="font-body text-body-sm text-on-surface-muted"> {optionalLabel}</span>
        ) : (
          <RequiredMark />
        )}
      </label>
      {children}
      <FieldErrorText field={field} error={error} />
    </div>
  );
}
