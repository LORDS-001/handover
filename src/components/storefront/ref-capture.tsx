"use client";

import { useEffect } from "react";
import { captureRef } from "@/lib/client/ref-source";

/** Remembers which share link brought the buyer here (see lib/client/ref-source). */
export function RefCapture() {
  useEffect(() => captureRef(window.location.search), []);
  return null;
}
