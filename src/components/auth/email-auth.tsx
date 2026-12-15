"use client";

import { ArrowRight, Mail, MailCheck, Store } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiCallError, errorMessage } from "@/lib/client/api";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** PRD S1: sellers sign in with an emailed link (no passwords to forget). */
export function EmailAuth({ mode, demo = false }: { mode: "login" | "signup"; demo?: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [sending, setSending] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [sent, setSent] = useState<{ devLink?: string }>();
  const signup = mode === "signup";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(undefined);
    if (!EMAIL.test(email.trim())) return setError("Enter an email address like you@example.com");
    setSending(true);
    try {
      const res = await api<{ sent: boolean; devLink?: string }>("/api/auth/link", {
        email: email.trim(),
        name: signup && name.trim() ? name.trim() : undefined,
      });
      setSent({ devLink: res.devLink });
    } catch (err) {
      if (err instanceof ApiCallError && err.code === "invalid_email") setError(err.message);
      else setFormError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const tryDemo = async () => {
    setDemoBusy(true);
    setFormError(undefined);
    try {
      const { next } = await api<{ next: string }>("/api/auth/demo", {});
      router.push(next);
      router.refresh();
    } catch (err) {
      setFormError(errorMessage(err));
      setDemoBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-window bg-surface p-8 text-center shadow-1 dark:border dark:border-border">
        <span className="grid size-14 animate-rise place-items-center rounded-full bg-accent-soft text-accent-ink">
          <MailCheck size={26} strokeWidth={1.75} aria-hidden />
        </span>
        <h1 className="text-h1 font-bold">Check your email</h1>
        <p className="text-body text-text-2" role="status">
          We sent a sign-in link to <span className="font-medium text-text">{email.trim()}</span>. It works once and expires in
          15 minutes. Not there? Check spam or promotions.
        </p>
        {sent.devLink && (
          <div className="flex w-full flex-col gap-2 rounded-control border border-dashed border-border p-3 text-left">
            <p className="text-caption text-text-2">Email isn&apos;t set up on this development server, so here is the link:</p>
            <a href={sent.devLink} className="inline-flex h-11 items-center justify-center gap-2 rounded-control bg-accent px-4 font-medium text-on-accent hover:bg-accent-hover">
              Open the sign-in link
              <ArrowRight size={16} aria-hidden />
            </a>
          </div>
        )}
        <button
          type="button"
          onClick={() => setSent(undefined)}
          className="text-small text-text-2 underline-offset-4 hover:text-text hover:underline"
        >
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
        <Input label="Your name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tola Adeyemi" maxLength={80} />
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
        maxLength={254}
        autoFocus
      />
      {formError && (
        <p role="alert" className="rounded-control bg-danger-soft px-3.5 py-2.5 text-small text-danger">
          {formError}
        </p>
      )}
      <Button type="submit" size="lg" block loading={sending}>
        {signup ? "Email me a link to start" : "Email me a sign-in link"}
      </Button>
      {demo && (
        <div className="flex flex-col gap-1.5">
          <Button type="button" variant="secondary" size="lg" block loading={demoBusy} onClick={tryDemo} icon={<Store size={18} aria-hidden />}>
            Try the demo shop, no email needed
          </Button>
          <p className="text-center text-caption text-text-3">A shared shop for trying things out. Cash-out is turned off.</p>
        </div>
      )}
      <p className="text-center text-small text-text-2">
        {signup ? "Already selling? " : "New to Handover? "}
        <Link href={signup ? "/login" : "/signup"} className="font-medium text-accent-ink hover:underline">
          {signup ? "Log in" : "Start selling"}
        </Link>
      </p>
    </form>
  );
}
