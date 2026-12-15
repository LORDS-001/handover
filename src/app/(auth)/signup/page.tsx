import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { EmailAuth } from "@/components/auth/email-auth";
import { getConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Start selling · Handover" };

async function SignupForm() {
  await connection();
  return <EmailAuth mode="signup" demo={getConfig().DEMO_SIGNIN === "1"} />;
}

export default function SignupPage() {
  return (
    <Suspense fallback={<EmailAuth mode="signup" />}>
      <SignupForm />
    </Suspense>
  );
}
