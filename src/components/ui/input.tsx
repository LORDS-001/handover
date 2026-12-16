import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  icon?: ReactNode;
  /** A small control on the label's line, such as "Use my location". */
  action?: ReactNode;
}

/** design.md §6 Inputs: 44px, 12 radius, surface-2, accent focus ring, danger error state. */
export function Input({ label, hint, error, icon, action, className, id, ...rest }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const helpId = `${inputId}-help`;
  const help = error ?? hint;

  return (
    <div className="flex flex-col gap-1.5">
      {label && !action && (
        <label htmlFor={inputId} className="text-small font-medium text-text">
          {label}
        </label>
      )}
      {label && action && (
        <div className="flex min-h-5 items-center justify-between gap-3">
          <label htmlFor={inputId} className="text-small font-medium text-text">
            {label}
          </label>
          {action}
        </div>
      )}
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-3">{icon}</span>
        )}
        <input
          {...rest}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={help ? helpId : undefined}
          className={cn(
            "h-11 w-full rounded-control border bg-surface-2 px-3.5 text-body text-text placeholder:text-text-3",
            "transition-[border-color,box-shadow] duration-150 ease-calm outline-none",
            "focus:border-accent-ink focus:ring-2 focus:ring-accent/40",
            error ? "border-danger focus:border-danger focus:ring-danger/30" : "border-border",
            icon ? "pl-10" : undefined,
            className,
          )}
        />
      </div>
      {help && (
        <p id={helpId} className={cn("text-caption", error ? "text-danger" : "text-text-2")}>
          {help}
        </p>
      )}
    </div>
  );
}
