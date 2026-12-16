"use client";

import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "success" | "info" | "error";
interface Toast {
  id: number;
  message: string;
  tone: Tone;
}

const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => {});

const ICON = { success: CircleCheck, info: Info, error: CircleAlert } as const;
const TONE = { success: "text-success", info: "text-accent-ink", error: "text-danger" } as const;

/** design.md §6 Toast: bottom right, 14 radius, surface + shadow-3, icon + message, 4s. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = (id: number) => setToasts((t) => t.filter((x) => x.id !== id));
  const push = useCallback((message: string, tone: Tone = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-[calc(var(--app-gutter)+1rem)] bottom-20 z-[60] flex flex-col items-end gap-2 md:bottom-6 md:left-auto md:right-6"
      >
        {toasts.map((t) => {
          const Icon = ICON[t.tone];
          return (
            <div
              key={t.id}
              role={t.tone === "error" ? "alert" : "status"}
              className="pointer-events-auto flex w-full max-w-sm animate-rise items-center gap-3 rounded-[14px] border border-border bg-surface px-4 py-3 shadow-3"
            >
              <Icon size={20} strokeWidth={1.75} className={cn("shrink-0", TONE[t.tone])} aria-hidden />
              <p className="flex-1 text-body text-text">{t.message}</p>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss"
                className="grid size-7 place-items-center rounded-full text-text-3 hover:bg-surface-2 hover:text-text"
              >
                <X size={16} aria-hidden />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
