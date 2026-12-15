import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyLink } from "@/components/auth/verify-link";
import { sessionEmail } from "@/server/auth";

export const metadata: Metadata = { title: "Sign in · Handover", referrer: "no-referrer" };

async function Verify() {
  // Already signed in: a spent link then offers the dashboard instead of a dead end.
  return <VerifyLink signedIn={!!(await sessionEmail())} />;
}

export default function VerifyPage() {
  return (
    <Suspense fallback={null}>
      <Verify />
    </Suspense>
  );
}
