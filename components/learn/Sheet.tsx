"use client";

import { X } from "lucide-react";
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

import { cn } from "@/lib/cn";

import { iconButton } from "./styles";

/**
 * A panel that slides up from the bottom. Render it only while it is open. The native
 * <dialog> keeps focus inside, closes on Escape or Android's back gesture, and returns focus.
 */
export function Sheet({
  title,
  onClose,
  footer,
  tall = false,
  children,
}: {
  title: string;
  onClose: () => void;
  footer?: ReactNode;
  /** Keeps its full height, for content that changes while the sheet is open. */
  tall?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // The dialog itself has no padding, so a click on it is a click on the backdrop.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        "learn-sheet fixed inset-x-0 top-auto bottom-0 mx-auto max-h-[92dvh] w-full max-w-[430px]",
        "overflow-hidden rounded-t-3xl bg-white text-slate-900",
        tall && "h-[92dvh]",
      )}
    >
      <div className="flex h-full max-h-[92dvh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 py-2 pr-3 pl-5">
          <h2 id={titleId} className="min-w-0 truncate font-display text-lg font-semibold">
            {title}
          </h2>
          <button type="button" aria-label="Close" onClick={onClose} className={iconButton()}>
            <X aria-hidden="true" size={22} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          {children}
        </div>
        {footer ? (
          <div className="border-t border-slate-200 bg-white px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        ) : null}
      </div>
    </dialog>
  );
}
