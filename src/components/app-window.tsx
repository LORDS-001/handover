"use client";

import { useEffect } from "react";

const SIZED = "handover.app-window";

/**
 * The first time the installed app opens on a computer, size its window like a phone, since the
 * app always uses the phone layout. Only once, so a window the seller resizes stays that size.
 * Browsers that don't allow it (and phones, where the app is already full screen) ignore it.
 */
export function AppWindow() {
  useEffect(() => {
    try {
      const installed = window.matchMedia("(display-mode: standalone)").matches;
      const computer = window.matchMedia("(pointer: fine)").matches && window.screen.availWidth >= 900;
      if (!installed || !computer || localStorage.getItem(SIZED)) return;
      localStorage.setItem(SIZED, "1");
      const width = 440;
      const height = Math.min(920, window.screen.availHeight - 40);
      window.resizeTo(width, height);
      window.moveTo(Math.round((window.screen.availWidth - width) / 2), Math.round((window.screen.availHeight - height) / 2));
    } catch {
      // Not allowed here; the phone-width column still makes it look right.
    }
  }, []);
  return null;
}
