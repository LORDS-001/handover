import type { Metadata } from "next";
import { EmailAuth } from "@/components/auth/email-auth";

export const metadata: Metadata = { title: "Start selling · Handover" };

export default function SignupPage() {
  return <EmailAuth mode="signup" />;
}
