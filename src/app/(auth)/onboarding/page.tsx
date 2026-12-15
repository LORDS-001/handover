import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Onboarding } from "@/components/auth/onboarding";
import { authService, sessionEmail, siteHost } from "@/server/auth";

export const metadata: Metadata = { title: "Set up your shop · Handover" };

async function OnboardingForm() {
  const email = await sessionEmail();
  if (!email) redirect("/login");
  const auth = authService();
  if (auth.sellerByEmail(email)) redirect("/dashboard");
  return <Onboarding ownerName={auth.signupName(email)} host={siteHost()} />;
}

export default function OnboardingPage() {
  return (
    <Suspense fallback={null}>
      <OnboardingForm />
    </Suspense>
  );
}
