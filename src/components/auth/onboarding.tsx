"use client";

import { ArrowRight, Check, PackagePlus, Store } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PreviewBadge } from "@/components/ui/preview-badge";
import { CATEGORIES } from "@/lib/catalog";
import { cn } from "@/lib/cn";

const toSlug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);

/** Slugs already taken in the demo data, so the availability check has something to say. */
const TAKEN = new Set(["tola-thrift", "lekki-gadgets", "mama-ada-kitchen", "glow-by-kemi", "ikoyi-home-co"]);

/**
 * PRD S2: create the shop in under a minute. Name, link, what you sell.
 * [PREVIEW] Saving is simulated.
 */
export function Onboarding() {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [category, setCategory] = useState("fashion");
  const [location, setLocation] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string>();

  const effectiveSlug = slugEdited ? slug : toSlug(name);
  const taken = TAKEN.has(effectiveSlug);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Give your shop a name");
    if (!effectiveSlug || taken) return;
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      setDone(true);
    }, 900);
  };

  if (done) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-window bg-surface p-8 text-center shadow-1 dark:border dark:border-border">
        <span className="grid size-14 animate-rise place-items-center rounded-full bg-success-soft text-success">
          <Check size={28} strokeWidth={2} aria-hidden />
        </span>
        <h1 className="text-h1 font-bold">{name.trim()} is open</h1>
        <p className="text-body text-text-2">
          Your shop lives at <span className="mono font-medium text-text">handover.ng/s/{effectiveSlug}</span>. Add your first item
          and share the link in your DMs and status.
        </p>
        <div className="mt-2 flex w-full flex-col gap-2">
          <Link
            href="/dashboard/products/new"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-control bg-accent px-5 font-medium text-on-accent hover:bg-accent-hover"
          >
            <PackagePlus size={18} aria-hidden />
            Add your first item
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-control px-4 font-medium text-text-2 hover:bg-surface-2 hover:text-text"
          >
            Go to dashboard
            <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        <PreviewBadge label="Preview: the demo dashboard opens Tola Thrift" />
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5 rounded-window bg-surface p-6 shadow-1 sm:p-8 dark:border dark:border-border">
      <div>
        <p className="text-caption font-medium uppercase tracking-[0.08em] text-text-3">Step 1 of 2</p>
        <h1 className="mt-1 text-h1 font-bold">Set up your shop</h1>
        <p className="mt-1 text-body text-text-2">You can change all of this later.</p>
      </div>

      <Input
        label="Shop name"
        placeholder="Tola Thrift"
        icon={<Store size={17} aria-hidden />}
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          setError(undefined);
        }}
        error={error}
        autoFocus
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="slug" className="text-small font-medium">Shop link</label>
        <div
          className={cn(
            "flex h-11 items-center overflow-hidden rounded-control border bg-surface-2 text-body focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/40",
            taken ? "border-danger" : "border-border",
          )}
        >
          <span className="shrink-0 pl-3.5 text-text-3">handover.ng/s/</span>
          <input
            id="slug"
            value={effectiveSlug}
            onChange={(e) => {
              setSlugEdited(true);
              setSlug(toSlug(e.target.value));
            }}
            placeholder="your-shop"
            aria-describedby="slug-help"
            aria-invalid={taken || undefined}
            className="h-full min-w-0 flex-1 bg-transparent pr-3.5 outline-none placeholder:text-text-3"
          />
        </div>
        <p id="slug-help" className={cn("text-caption", taken ? "text-danger" : "text-text-2")}>
          {taken ? "That link is taken. Try adding your city." : effectiveSlug ? "Looks good. This is the link you'll share." : "Letters, numbers and dashes."}
        </p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-small font-medium">What do you mostly sell?</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <label
              key={c.id}
              className={cn(
                "inline-flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-small font-medium transition-colors",
                "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40",
                category === c.id ? "border-ink bg-ink text-on-ink" : "border-border bg-surface-2 text-text-2 hover:text-text",
              )}
            >
              <input type="radio" name="category" value={c.id} checked={category === c.id} onChange={() => setCategory(c.id)} className="sr-only" />
              {c.label}
            </label>
          ))}
        </div>
      </fieldset>

      <Input label="Where are you based? (optional)" placeholder="Yaba, Lagos" value={location} onChange={(e) => setLocation(e.target.value)} hint="Helps buyers plan a meetup." />

      <Button type="submit" size="lg" block loading={saving} disabled={taken}>
        Open my shop
      </Button>
    </form>
  );
}
