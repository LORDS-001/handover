import type { MetadataRoute } from "next";

/**
 * Lets sellers add Handover to their home screen and open it like an app, straight into the
 * dashboard, with long-press shortcuts to the two things they do at a handover.
 * The service worker (public/sw.js) only shows phone alerts; it caches nothing, because every
 * page needs the network anyway (payments are live).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Handover",
    short_name: "Handover",
    description: "Sell on social media and get paid at the handover. The buyer's payment is locked until they show you their code.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0B1020",
    theme_color: "#0B1020",
    categories: ["shopping", "business"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Scan code",
        short_name: "Scan",
        description: "Scan the buyer's code at the handover",
        url: "/dashboard/scan",
        icons: [{ src: "/icons/shortcut-scan.png", sizes: "96x96", type: "image/png" }],
      },
      {
        name: "Quick sale link",
        short_name: "Quick sale",
        description: "Make a payment link for a one-off sale",
        url: "/dashboard/quick",
        icons: [{ src: "/icons/shortcut-quick.png", sizes: "96x96", type: "image/png" }],
      },
    ],
  };
}
