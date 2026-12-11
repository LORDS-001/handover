import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Marks UI whose action is simulated until the backend is wired (PRD §19: be
 * explicit about what's real and what's mocked).
 */
export function PreviewBadge({ label = "Preview", className }: { label?: string; className?: string }) {
  return (
    <span
      title="This action is simulated in the frontend preview. Nothing is sent or paid."
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-dashed border-border px-2 text-[11px] font-medium text-text-2",
        className,
      )}
    >
      <FlaskConical size={12} strokeWidth={2} aria-hidden />
      {label}
    </span>
  );
}
