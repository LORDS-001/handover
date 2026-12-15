"use client";

import { Printer } from "lucide-react";
import { Button } from "./button";

/** Opens the browser's print dialog, which also offers "Save as PDF". */
export function PrintButton({ label = "Print or save as PDF" }: { label?: string }) {
  return (
    <Button variant="secondary" onClick={() => window.print()} icon={<Printer size={18} strokeWidth={1.75} aria-hidden />} className="print:hidden">
      {label}
    </Button>
  );
}
