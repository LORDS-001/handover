import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyLink } from "@/components/auth/verify-link";

export const metadata: Metadata = { title: "Sign in · Handover", referrer: "no-referrer" };

export default function VerifyPage() {
  return (
    <Suspense fallback={null}>
      <VerifyLink />
    </Suspense>
  );
}
