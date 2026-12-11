"use client";

import { ArrowRight, Mail, MailCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PreviewBadge } from "@/components/ui/preview-badge";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * PRD S1: sellers sign in with an emailed link (no passwords to forget).
 * [PREVIEW] No email is sent; "Open the link" stands in for clicking it.
 */
export function EmailAuth({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const signup = mode === "signup";
  const next = signup ? "/onboarding" : "/dashboard";

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!EMAIL.test(email.trim())) return setError("Enter an email address like you@example.com");
    setSending(true);
    setTimeout(() => {
      setSending(false);
      setSent(true);
    }, 800);
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-window bg-surface p-8 text-center shadow-1 dark:border dark:border-border">
        <span className="grid size-14 animate-rise place-items-center rounded-full bg-accent-soft text-accent">
          <MailCheck size={26} strokeWidth={1.75} aria-hidden />
        </span>
        <h1 className="text-h1 font-bold">Check your email</h1>
        <p className="text-body text-text-2">
          We sent a sign-in link to <span className="font-medium text-text">{email.trim()}</span>. It works once and expires in
          15 minutes.
        </p>
        <div className="mt-2 flex w-full flex-col gap-2">
          <Button size="lg" block onClick={() => router.push(next)} icon={<ArrowRight size={18} aria-hidden />}>
            Open the link
          </Button>
          <PreviewBadge label="Preview: no email is sent" className="self-center" />
        </div>
        <button type="button" onClick={() => setSent(false)} className="text-small text-text-2 underline-offset-4 hover:text-text hover:underline">
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5 rounded-window bg-surface p-6 shadow-1 sm:p-8 dark:border dark:border-border">
      <div>
        <h1 className="text-h1 font-bold">{signup ? "Start selling with Handover" : "Welcome back"}</h1>
        <p className="mt-1 text-body text-text-2">
          {signup
            ? "Free to start. Buyers pay with protection, so they say yes faster."
            : "We'll email you a link to sign in. No password needed."}
        </p>
      </div>
      {signup && (
        <Input label="Your name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tola Adeyemi" />
      )}
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        icon={<Mail size={17} aria-hidden />}
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          setError(undefined);
        }}
        error={error}
        placeholder="you@example.com"
        autoFocus
      />
      <Button type="submit" size="lg" block loading={sending}>
        {signup ? "Create my shop" : "Email me a sign-in link"}
      </Button>
      <p className="text-center text-small text-text-2">
        {signup ? "Already selling? " : "New to Handover? "}
        <Link href={signup ? "/login" : "/signup"} className="font-medium text-accent hover:underline">
          {signup ? "Log in" : "Start selling"}
        </Link>
      </p>
    </form>
  );
}
