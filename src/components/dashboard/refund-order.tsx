"use client";

import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { api, errorMessage } from "@/lib/client/api";

/** The seller can't fulfil a paid order: send the buyer's money back now instead of at the end of the hold. */
export function RefundOrder({ orderId, amount }: { orderId: string; amount: string }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <Button
        variant="ghost"
        block
        icon={<RotateCcw size={17} aria-hidden />}
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        Can&apos;t fulfil? Refund now
      </Button>
      <Dialog
        open={open}
        onClose={() => !busy && setOpen(false)}
        title={`Refund ${amount} to the buyer?`}
        description="Use this if the item is gone or you can't make the handover. The buyer gets their money back straight away and the item goes back in stock. You can't undo it."
      >
        <div className="flex flex-col gap-3">
          {error && (
            <p className="text-small text-danger" role="alert">
              {error}
            </p>
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" disabled={busy} onClick={() => setOpen(false)}>
              Keep the order
            </Button>
            <Button
              variant="ink"
              loading={busy}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  await api(`/api/orders/${orderId}/refund`, {});
                  setOpen(false);
                  toast("Refunded. The buyer has their money back.");
                  router.refresh();
                } catch (e) {
                  setError(errorMessage(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              Refund the buyer
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
