"use client";

import { BellRing } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { disablePush, enablePush, pushState, type PushState, type PushTarget } from "@/lib/client/push";
import { useI18n } from "@/lib/i18n/client";
import { buyerKeyFor } from "@/lib/orders/feedback";

/**
 * Lets the buyer get a phone notification when their money is released or refunded.
 * No account: the key derived from their code proves this is the phone that paid.
 */
export function BuyerPushOptIn({ orderId, code }: { orderId: string; code: `0x${string}` }) {
  const { m, locale } = useI18n();
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    void pushState({ kind: "order", orderId, key: "", locale }).then((s) => live && setState(s));
    return () => {
      live = false;
    };
  }, [orderId, locale]);

  if (state === null) return null;

  const run = async (on: boolean) => {
    setBusy(true);
    setFailed(false);
    try {
      const target: PushTarget = { kind: "order", orderId, key: await buyerKeyFor(code), locale };
      setState(on ? await enablePush(target) : await disablePush(target));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const note =
    state === "blocked" ? m.push.blocked : state === "ios-install" ? m.push.iosHint : state === "unsupported" ? m.push.unsupported : null;

  return (
    <div className="flex w-full max-w-sm flex-col gap-2 border-t border-border pt-5 text-center">
      {state === "on" ? (
        <p className="flex items-center gap-2 text-small text-text">
          <BellRing size={16} className="shrink-0 text-success" aria-hidden />
          <span className="flex-1">{m.push.on}</span>
          <button type="button" disabled={busy} onClick={() => run(false)} className="text-small text-text-2 underline-offset-2 hover:text-text hover:underline">
            {m.push.turnOff}
          </button>
        </p>
      ) : note ? (
        <p className="flex items-start gap-2 text-small text-text-2">
          <BellRing size={16} className="mt-0.5 shrink-0" aria-hidden />
          {note}
        </p>
      ) : (
        <>
          <Button variant="secondary" block loading={busy} onClick={() => run(true)} icon={<BellRing size={18} strokeWidth={1.75} aria-hidden />}>
            {m.push.optIn}
          </Button>
          <p className="text-caption text-text-2">{m.push.optInHint}</p>
        </>
      )}
      {failed && (
        <p role="alert" className="text-small text-danger">
          {m.push.failed}
        </p>
      )}
    </div>
  );
}
