import { cn } from "@/lib/cn";
import { formatNaira, formatRusd } from "@/lib/money";

/**
 * Naira price large, stablecoin value smaller beneath (design.md §3).
 * Numbers are the heroes: tabular, high contrast.
 */
export function Amount({
  naira,
  rusdUnits,
  rusdDecimals,
  size = "md",
  className,
}: {
  naira: number;
  rusdUnits?: string;
  rusdDecimals?: number;
  size?: "sm" | "md" | "display";
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col", className)}>
      <span
        className={cn(
          "num font-bold text-text",
          size === "display" && "text-display",
          size === "md" && "text-h1",
          size === "sm" && "text-body",
        )}
      >
        {formatNaira(naira)}
      </span>
      {rusdUnits !== undefined && rusdDecimals !== undefined && (
        <span className={cn("num text-text-2", size === "display" ? "text-body" : "text-caption")}>
          ≈ {formatRusd(rusdUnits, rusdDecimals)}
        </span>
      )}
    </div>
  );
}
