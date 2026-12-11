import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ink" | "ghost";
type Size = "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "bg-surface-2 text-text border border-border hover:bg-border/60",
  ink: "bg-ink text-on-ink hover:opacity-90",
  ghost: "bg-transparent text-text-2 hover:bg-surface-2 hover:text-text",
};

const SIZES: Record<Size, string> = {
  md: "h-11 px-4 text-body gap-2",
  lg: "h-12 px-5 text-[15px] gap-2.5",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
  block?: boolean;
}

/**
 * design.md §6 Buttons: 44px, 12 radius, 150ms ease, pressed scales to 0.98.
 * Loading keeps the width and shows an inline spinner.
 */
export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  block,
  className,
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "relative inline-flex select-none items-center justify-center rounded-control font-medium",
        "transition-[background-color,color,opacity,transform] duration-150 ease-calm active:scale-[0.98]",
        "disabled:pointer-events-none disabled:opacity-40",
        VARIANTS[variant],
        SIZES[size],
        block && "w-full",
        className,
      )}
    >
      <span className={cn("inline-flex items-center gap-[inherit]", loading && "opacity-0")}>
        {icon}
        {children}
      </span>
      {loading && (
        <Loader2 aria-hidden size={18} strokeWidth={2} className="absolute animate-spin" />
      )}
    </button>
  );
}
