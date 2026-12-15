"use client";

import { ArrowRight, LogIn, MailWarning } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/client/api";

/**
 * The emailed link lands here. Signing in takes a tap, not just opening the page,
 * because email security scanners open links and would otherwise spend them.
 */
export function VerifyLink({ signedIn = false }: { signedIn?: boolean }) {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const signIn = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const { next } = await api<{ next: string }>("/api/auth/verify", { token });
      router.replace(next);
      router.refresh();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  if ((!token || error) && signedIn) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-window bg-surface p-8 text-center shadow-1 dark:border dark:border-border">
        <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-accent-ink">
          <LogIn size={26} strokeWidth={1.75} aria-hidden />
        </span>
        <h1 className="text-h1 font-bold">You&apos;re already signed in</h1>
        <p className="text-body text-text-2">This link no longer works, but you don&apos;t need it: this device is signed in.</p>
        <Link
          href="/dashboard"
          className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-control bg-accent px-5 font-medium text-on-accent hover:bg-accent-hover"
        >
          Go to your dashboard
          <ArrowRight size={18} aria-hidden />
        </Link>
      </div>
    );
  }

  if (!token || error) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-window bg-surface p-8 text-center shadow-1 dark:border dark:border-border">
        <span className="grid size-14 place-items-center rounded-full bg-warning-soft text-warning">
          <MailWarning size={26} strokeWidth={1.75} aria-hidden />
        </span>
        <h1 className="text-h1 font-bold">This link doesn&apos;t work</h1>
        <p className="text-body text-text-2" role="alert">
          {error ?? "The sign-in link is incomplete. Open it straight from the email."}
        </p>
        <Link
          href="/login"
          className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-control bg-accent px-5 font-medium text-on-accent hover:bg-accent-hover"
        >
          Get a new link
          <ArrowRight size={18} aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 rounded-window bg-surface p-8 text-center shadow-1 dark:border dark:border-border">
      <span className="grid size-14 animate-rise place-items-center rounded-full bg-accent-soft text-accent-ink">
        <LogIn size={26} strokeWidth={1.75} aria-hidden />
      </span>
      <h1 className="text-h1 font-bold">Sign in to Handover</h1>
      <p className="text-body text-text-2">Tap below to finish signing in on this device.</p>
      <Button size="lg" block loading={busy} onClick={signIn} icon={<ArrowRight size={18} aria-hidden />}>
        Sign in
      </Button>
    </div>
  );
}
