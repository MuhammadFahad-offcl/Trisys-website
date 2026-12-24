"use client";

import { pill, swipeRow } from "./styles";

/** A swipeable row of filters, one of them active. */
export function FilterPills<Option extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly Option[];
  value: Option;
  onChange: (option: Option) => void;
}) {
  return (
    <div role="group" aria-label={label} className={swipeRow}>
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={(event) => {
            onChange(option);
            event.currentTarget.scrollIntoView({ inline: "center", block: "nearest" });
          }}
          className={pill(option === value)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
