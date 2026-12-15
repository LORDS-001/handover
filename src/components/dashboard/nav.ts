import {
  BadgeCheck,
  Compass,
  LayoutGrid,
  Package,
  ScanLine,
  Share2,
  ShoppingBag,
  Store,
  Users,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shows the "awaiting handover" count. */
  badge?: boolean;
}

/** Sidebar sections (design.md §6: Main menu, Sales, Discover). */
export const NAV: { title: string; items: NavItem[] }[] = [
  {
    title: "Main menu",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutGrid },
      { href: "/dashboard/orders", label: "Orders", icon: ShoppingBag, badge: true },
      { href: "/dashboard/products", label: "Products", icon: Package },
      { href: "/dashboard/scan", label: "Scan code", icon: ScanLine },
      { href: "/dashboard/wallet", label: "Wallet", icon: Wallet },
    ],
  },
  {
    title: "Sales",
    items: [
      { href: "/dashboard/quick", label: "Quick sale link", icon: Zap },
      { href: "/dashboard/shop", label: "Shop page", icon: Store },
      { href: "/dashboard/share", label: "Share links", icon: Share2 },
      { href: "/dashboard/reputation", label: "Reputation", icon: BadgeCheck },
    ],
  },
  {
    title: "Discover",
    items: [
      { href: "/discover", label: "Discover", icon: Compass },
      { href: "/dashboard/following", label: "Following", icon: Users },
    ],
  },
];

/** Bottom tab bar on phones (<768px): the five things a seller does most. */
export const TABS: NavItem[] = [
  NAV[0].items[0],
  NAV[0].items[1],
  NAV[0].items[3],
  NAV[0].items[2],
  NAV[0].items[4],
];

export function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}
