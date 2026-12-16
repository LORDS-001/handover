"use client";

import { ArrowRight, Check, PackagePlus, Store } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UseLocation } from "@/components/ui/use-location";
import { CATEGORIES } from "@/lib/catalog";
import { api, ApiCallError, errorMessage } from "@/lib/client/api";
import { cn } from "@/lib/cn";

const toSlug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);

type SlugCheck = { slug: string; available: boolean; reason: string | null };

/** PRD S2: create the shop in under a minute. Name, link, what you sell. */
export function Onboarding({ ownerName, host }: { ownerName?: string | null; host: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [category, setCategory] = useState("fashion");
  const [location, setLocation] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [check, setCheck] = useState<SlugCheck>();
  const [slugError, setSlugError] = useState<string>();

  const effectiveSlug = slugEdited ? slug : toSlug(name);

  // Ask the server whether the link is free, a moment after typing stops.
  useEffect(() => {
    if (effectiveSlug.length < 3) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      api<Omit<SlugCheck, "slug">>(`/api/shops/available?slug=${encodeURIComponent(effectiveSlug)}`, undefined, { signal: ctrl.signal })
        .then((r) => setCheck({ slug: effectiveSlug, ...r }))
        .catch(() => {});
    }, 300);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [effectiveSlug]);

  const current = check?.slug === effectiveSlug ? check : undefined;
  const tooShort = effectiveSlug.length > 0 && effectiveSlug.length < 3;
  const slugMessage = slugError ?? (tooShort ? "Use at least 3 letters or numbers" : current && !current.available ? current.reason : undefined);
  const taken = !!slugMessage;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(undefined);
    if (name.trim().length < 2) return setError("Give your shop a name");
    if (!effectiveSlug || taken) return;
    setSaving(true);
    try {
      await api("/api/shops", {
        shopName: name.trim(),
        slug: effectiveSlug,
        category,
        location: location.trim() || undefined,
        phone: phone.trim() || undefined,
        ownerName: ownerName || undefined,
      });
      setDone(true);
    } catch (err) {
      if (err instanceof ApiCallError && (err.code === "slug_taken" || err.code === "invalid_slug")) setSlugError(err.message);
      else if (err instanceof ApiCallError && err.code === "has_shop") router.replace("/dashboard");
      else if (err instanceof ApiCallError && err.code === "unauthorized") router.replace("/login");
      else setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (done) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-window bg-surface p-8 text-center shadow-1 dark:border dark:border-border">
        <span className="grid size-14 animate-rise place-items-center rounded-full bg-success-soft text-success">
          <Check size={28} strokeWidth={2} aria-hidden />
        </span>
        <h1 className="text-h1 font-bold">{name.trim()} is open</h1>
        <p className="text-body text-text-2">
          Your shop lives at <span className="mono font-medium text-text">{host}/s/{effectiveSlug}</span>. Add your first item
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
          if (!slugEdited) setSlugError(undefined);
        }}
        error={error}
        autoFocus
      />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="slug" className="text-small font-medium">Shop link</label>
        <div
          className={cn(
            "flex h-11 items-center overflow-hidden rounded-control border bg-surface-2 text-body focus-within:border-accent-ink focus-within:ring-2 focus-within:ring-accent/40",
            taken ? "border-danger" : "border-border",
          )}
        >
          <span className="shrink-0 pl-3.5 text-text-3">{host}/s/</span>
          <input
            id="slug"
            value={effectiveSlug}
            onChange={(e) => {
              setSlugEdited(true);
              setSlug(toSlug(e.target.value));
              setSlugError(undefined);
            }}
            placeholder="your-shop"
            aria-describedby="slug-help"
            aria-invalid={taken || undefined}
            className="h-full min-w-0 flex-1 bg-transparent pr-3.5 outline-none placeholder:text-text-3"
          />
        </div>
        <p id="slug-help" className={cn("text-caption", taken ? "text-danger" : "text-text-2")}>
          {slugMessage ?? (current?.available ? "Looks good. This is the link you'll share." : "Letters, numbers and dashes.")}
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

      <Input label="Where are you based? (optional)" action={<UseLocation detail="area" onAddress={setLocation} />} placeholder="Yaba, Lagos" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={80} hint="Helps buyers plan a meetup." />

      <Input
        label="WhatsApp number (optional)"
        placeholder="0803 123 4567"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        hint="Buyers get a WhatsApp button to arrange the handover with you."
      />

      {formError && (
        <p role="alert" className="rounded-control bg-danger-soft px-3.5 py-2.5 text-small text-danger">
          {formError}
        </p>
      )}

      <Button type="submit" size="lg" block loading={saving} disabled={taken}>
        Open my shop
      </Button>
    </form>
  );
}
