"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * design.md §6 Modal: 24 radius, 32 padding, blurred backdrop.
 * Native <dialog> with showModal() makes the rest of the page inert and traps focus.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="dialog-title"
      className={cn(
        "m-auto w-[calc(100%-2rem)] max-w-md rounded-window border border-border bg-surface p-6 text-text shadow-3 sm:p-8",
        "backdrop:bg-[rgba(10,12,17,0.5)] backdrop:backdrop-blur-[8px] open:animate-rise",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="dialog-title" className="text-h2 font-bold">
            {title}
          </h2>
          {description && <p className="mt-1 text-body text-text-2">{description}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mr-2 -mt-1 grid size-9 shrink-0 place-items-center rounded-full text-text-2 hover:bg-surface-2 hover:text-text"
        >
          <X size={18} aria-hidden />
        </button>
      </div>
      <div className="mt-6">{children}</div>
    </dialog>
  );
}
