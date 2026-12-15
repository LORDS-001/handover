"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Input } from "@/components/ui/input";
import { parseCode, paymentHashFor } from "@/lib/secret";

type Result = { hex: string; hash: string; match: boolean | null };

/**
 * Anyone holding a buyer's code can check it against a payment ID, here in the browser (Web Crypto)
 * or with the terminal command shown. Nothing is sent to the server.
 */
export function VerifyCode() {
  const [code, setCode] = useState("");
  const [paymentId, setPaymentId] = useState("");
  const [error, setError] = useState<string>();
  const [result, setResult] = useState<Result>();

  const check = async () => {
    setResult(undefined);
    const hex = parseCode(code);
    if (!hex) return setError("That isn't a Handover code. Paste the 52-character code from the order page, or the long code from its QR.");
    setError(undefined);
    const hash = await paymentHashFor(hex);
    const id = paymentId.trim().toLowerCase();
    setResult({ hex, hash, match: id ? hash === (id.startsWith("0x") ? id : `0x${id}`) : null });
  };

  const bare = result?.hex.slice(2) ?? "";
  return (
    <div className="flex flex-col gap-4">
      <Input
        label="Buyer's code"
        value={code}
        onChange={(e) => {
          setCode(e.target.value);
          setError(undefined);
          setResult(undefined);
        }}
        error={error}
        placeholder="ABCD-EFGH-…"
        autoComplete="off"
        spellCheck={false}
        className="mono"
      />
      <Input
        label="Payment ID (optional)"
        hint="Copy it from a row above or from the receipt."
        value={paymentId}
        onChange={(e) => {
          setPaymentId(e.target.value);
          setResult(undefined);
        }}
        placeholder="0x…"
        autoComplete="off"
        spellCheck={false}
        className="mono"
      />
      <Button type="button" onClick={check} className="self-start">
        Check in this browser
      </Button>

      {result && (
        <div className="flex flex-col gap-3 rounded-card bg-surface-2 p-4 text-small">
          {result.match !== null && (
            <p className={`flex items-center gap-2 font-medium ${result.match ? "text-success" : "text-danger"}`}>
              {result.match ? <CheckCircle2 size={18} aria-hidden /> : <XCircle size={18} aria-hidden />}
              {result.match ? "It matches. This code is the one that unlocks this payment." : "No match. This code doesn't unlock that payment."}
            </p>
          )}
          <div className="flex flex-col gap-1">
            <span className="text-text-2">SHA-256 of the code (the payment ID it unlocks)</span>
            <span className="mono break-all text-caption">{result.hash}</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-text-2">Or check it yourself in a terminal:</span>
            <code className="mono block overflow-x-auto whitespace-pre rounded-control bg-surface p-3 text-caption">
              {`printf '%s' ${bare} | xxd -r -p | sha256sum`}
            </code>
            <CopyButton value={`printf '%s' ${bare} | xxd -r -p | sha256sum`} label="Copy command" copiedMessage="Command copied" variant="ghost" />
          </div>
        </div>
      )}
    </div>
  );
}
