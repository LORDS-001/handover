import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { EmailAuth } from "@/components/auth/email-auth";
import { getConfig } from "@/lib/config";

export const metadata: Metadata = { title: "Log in · Handover" };

async function LoginForm() {
  await connection();
  return <EmailAuth mode="login" demo={getConfig().DEMO_SIGNIN === "1" && getConfig().ESCROW_MODE !== "fiber"} />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<EmailAuth mode="login" />}>
      <LoginForm />
    </Suspense>
  );
}
