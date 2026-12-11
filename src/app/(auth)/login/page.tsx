import type { Metadata } from "next";
import { EmailAuth } from "@/components/auth/email-auth";

export const metadata: Metadata = { title: "Log in · Handover" };

export default function LoginPage() {
  return <EmailAuth mode="login" />;
}
