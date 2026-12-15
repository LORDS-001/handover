"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { api, errorMessage } from "@/lib/client/api";

/** Signs in to the shared demo shop (POST /api/auth/demo) and opens the dashboard. */
export function DemoButton({ className, children }: { className?: string; children: ReactNode }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const go = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const { next } = await api<{ next: string }>("/api/auth/demo", {});
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" onClick={go} disabled={busy} aria-busy={busy} className={className}>
        {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
        {children}
      </button>
      {error && (
        <p role="alert" className="basis-full text-center text-small text-danger">
          {error}
        </p>
      )}
    </>
  );
}
