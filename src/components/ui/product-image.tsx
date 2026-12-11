import { Home, Shirt, Smartphone, Sparkles, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

const ART: Record<string, { Icon: LucideIcon; tint: string; ink: string }> = {
  fashion: { Icon: Shirt, tint: "from-accent-soft to-surface-2", ink: "text-accent-ink" },
  gadgets: { Icon: Smartphone, tint: "from-surface-2 to-border", ink: "text-text-2" },
  food: { Icon: UtensilsCrossed, tint: "from-warning-soft to-surface-2", ink: "text-warning" },
  beauty: { Icon: Sparkles, tint: "from-danger-soft to-surface-2", ink: "text-danger" },
  home: { Icon: Home, tint: "from-success-soft to-surface-2", ink: "text-success" },
};

/**
 * Product photo, or a category-tinted placeholder until sellers upload photos.
 * Fills its parent; the parent sets size, ratio and radius.
 */
export function ProductImage({
  src,
  category,
  alt = "",
  iconSize = 32,
  className,
}: {
  src?: string | null;
  category: string;
  alt?: string;
  iconSize?: number;
  className?: string;
}) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- seller uploads; move to next/image once storage exists
    return <img src={src} alt={alt} className={cn("size-full object-cover", className)} loading="lazy" />;
  }
  const { Icon, tint, ink } = ART[category] ?? ART.fashion;
  return (
    <div
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      className={cn("grid size-full place-items-center bg-gradient-to-br", tint, className)}
    >
      <Icon size={iconSize} strokeWidth={1.25} className={cn("opacity-60", ink)} aria-hidden />
    </div>
  );
}
