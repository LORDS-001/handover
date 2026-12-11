"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button, type ButtonProps } from "./button";
import { useToast } from "./toast";

export function CopyButton({
  value,
  label = "Copy",
  copiedMessage = "Copied",
  ...rest
}: { value: string; label?: string; copiedMessage?: string } & Omit<ButtonProps, "onClick" | "children">) {
  const toast = useToast();
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setDone(true);
      toast(copiedMessage);
      setTimeout(() => setDone(false), 1500);
    } catch {
      toast("Couldn't copy. Select the text and copy it manually.", "error");
    }
  };
  return (
    <Button
      variant="secondary"
      {...rest}
      onClick={copy}
      icon={done ? <Check size={18} strokeWidth={2} aria-hidden /> : <Copy size={18} strokeWidth={1.75} aria-hidden />}
    >
      {label}
    </Button>
  );
}
