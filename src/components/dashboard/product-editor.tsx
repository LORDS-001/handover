"use client";

import { ImagePlus, Loader2, Star, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ProductCard } from "@/components/ui/product-card";
import { useToast } from "@/components/ui/toast";
import { UseLocation } from "@/components/ui/use-location";
import { CATEGORIES } from "@/lib/catalog";
import { api, ApiCallError, errorMessage } from "@/lib/client/api";
import { uploadPhoto } from "@/lib/client/upload";
import { cn } from "@/lib/cn";
import { formatRusd, nairaToRusdUnits } from "@/lib/money";

export interface EditableProduct {
  id: string;
  title: string;
  description: string;
  category: string;
  priceNaira: number;
  stock: number;
  status: "draft" | "active" | "archived";
  images: string[];
  lockedNow: number;
  address: string;
  unlisted: boolean;
}

const MAX_PHOTOS = 4;
const MAX_BYTES = 8 * 1024 * 1024;

/** A photo on the form: uploaded (url) or still uploading (local preview only). */
type Photo = { key: string; url?: string; preview: string };

/**
 * PRD S3: add or edit a listing. Photos first (what sells on social), then
 * the essentials, with a live preview of the card buyers will see.
 */
export function ProductEditor({
  initial,
  defaultCategory = "fashion",
  defaultAddress = "",
  seller,
  nairaPerRusd,
  rusdDecimals,
  demo = false,
}: {
  initial?: EditableProduct;
  /** The shop's own category, for new products. */
  defaultCategory?: string;
  /** The address on the seller's last listing, for new products. */
  defaultAddress?: string;
  seller: { name: string; slug: string; verified: boolean; completedOrders: number };
  nairaPerRusd: number;
  rusdDecimals: number;
  /** The shared demo shop: products work by link only. */
  demo?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const objectUrls = useRef<string[]>([]);

  const [photos, setPhotos] = useState<Photo[]>((initial?.images ?? []).map((url) => ({ key: url, url, preview: url })));
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [category, setCategory] = useState(initial?.category ?? defaultCategory);
  const [price, setPrice] = useState(initial ? String(initial.priceNaira) : "");
  const [stock, setStock] = useState(initial ? String(initial.stock) : "1");
  const [address, setAddress] = useState(initial ? initial.address : defaultAddress);
  const [listed, setListed] = useState(!demo && !initial?.unlisted);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<"draft" | "active" | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const uploading = photos.some((p) => !p.url);
  /** Clear a field's error as soon as the seller edits it. */
  const clearError = (field: string) => setErrors((e) => (e[field] ? { ...e, [field]: "" } : e));

  useEffect(() => () => objectUrls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const priceNaira = Number(price) || 0;
  const rusd = priceNaira > 0 ? formatRusd(nairaToRusdUnits(priceNaira, nairaPerRusd, rusdDecimals), rusdDecimals) : null;

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const room = MAX_PHOTOS - photos.length;
    let rejected = 0;
    for (const f of Array.from(files).slice(0, room)) {
      if (!f.type.startsWith("image/") || f.size > MAX_BYTES) {
        rejected++;
        continue;
      }
      const preview = URL.createObjectURL(f);
      objectUrls.current.push(preview);
      const key = preview;
      setPhotos((p) => [...p, { key, preview }]);
      uploadPhoto(f, "product")
        .then((url) => setPhotos((p) => p.map((x) => (x.key === key ? { ...x, url } : x))))
        .catch((err) => {
          setPhotos((p) => p.filter((x) => x.key !== key));
          toast(errorMessage(err), "error");
        });
    }
    if (files.length > room) toast(`Up to ${MAX_PHOTOS} photos. Extra ones were skipped.`, "info");
    if (rejected) toast("Some files weren't images under 8 MB, so they were skipped.", "error");
    setErrors((e) => ({ ...e, photos: "" }));
  };

  const save = (status: "draft" | "active") => async (e?: FormEvent) => {
    e?.preventDefault();
    const next: Record<string, string> = {};
    if (title.trim().length < 3) next.title = "Add a short title buyers will recognise";
    if (priceNaira < 100) next.price = "Set a price of at least ₦100";
    if (!Number.isInteger(Number(stock)) || Number(stock) < 0) next.stock = "Stock must be 0 or more";
    if (status === "active" && address.trim().length < 5) next.address = "Add where the buyer collects it, like a street, area and city";
    if (status === "active" && photos.length === 0 && listed) next.photos = "Add at least one photo before publishing";
    if (uploading) next.photos = "Wait for the photos to finish uploading";
    setErrors(next);
    if (Object.keys(next).length) {
      // Bring the first problem into view; the photo error sits far above the Publish button on phones.
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>("#product-form :is([data-field-error], [aria-invalid='true'])");
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
        if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) el.focus({ preventScroll: true });
      });
      return;
    }
    setSaving(status);
    const body = {
      title: title.trim(),
      description: description.trim(),
      category,
      priceNaira,
      stock: Number(stock),
      status,
      images: photos.map((p) => p.url!),
      address: address.trim(),
      unlisted: !listed,
    };
    try {
      if (initial) await api(`/api/products/${initial.id}`, body, { method: "PATCH" });
      else await api("/api/products", body);
      toast(status === "active" ? (initial ? "Changes are live" : "Your item is live. Share the link!") : "Saved as a draft");
      router.push("/dashboard/products");
      router.refresh();
    } catch (err) {
      const field = err instanceof ApiCallError ? err.field : undefined;
      if (field) setErrors({ [field]: errorMessage(err) });
      else toast(errorMessage(err), "error");
      setSaving(null);
    }
  };

  const remove = async () => {
    if (!initial) return;
    setDeleting(true);
    try {
      await api(`/api/products/${initial.id}`, undefined, { method: "DELETE" });
      setConfirmDelete(false);
      toast("Item deleted");
      router.push("/dashboard/products");
      router.refresh();
    } catch (err) {
      toast(errorMessage(err), "error");
      setDeleting(false);
    }
  };

  return (
    <form id="product-form" onSubmit={save("active")} noValidate className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-6">
        <section className="rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-h2 font-bold">Photos</h2>
              <p className="text-small text-text-2">Up to {MAX_PHOTOS}. The first one is the cover. Clear, daylight shots sell fastest.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map(({ key, preview, url }, i) => (
              <div key={key} className="group photo-frame relative aspect-square overflow-hidden rounded-image bg-surface-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- local previews and seller uploads */}
                <img src={preview} alt={`Photo ${i + 1}`} className={cn("size-full object-cover", !url && "opacity-60")} />
                {!url && (
                  <span className="absolute inset-0 grid place-items-center" role="status">
                    <Loader2 size={22} className="animate-spin text-text" aria-hidden />
                    <span className="sr-only">Uploading photo {i + 1}</span>
                  </span>
                )}
                {i === 0 ? (
                  <span className="absolute left-2 top-2 rounded-full bg-surface/90 px-2 py-0.5 text-[11px] font-medium backdrop-blur">Cover</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPhotos((p) => [p[i], ...p.filter((x) => x.key !== key)])}
                    aria-label={`Make photo ${i + 1} the cover`}
                    className="absolute left-2 top-2 grid size-7 place-items-center rounded-full bg-surface/90 text-text-2 backdrop-blur hover:text-text"
                  >
                    <Star size={14} aria-hidden />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPhotos((p) => p.filter((x) => x.key !== key))}
                  aria-label={`Remove photo ${i + 1}`}
                  className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-surface/90 text-text-2 backdrop-blur hover:text-danger"
                >
                  <X size={14} aria-hidden />
                </button>
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  addFiles(e.dataTransfer.files);
                }}
                className={cn(
                  "flex aspect-square flex-col items-center justify-center gap-2 rounded-image border-2 border-dashed text-small font-medium text-text-2 transition-colors hover:border-accent-ink hover:text-accent-ink",
                  errors.photos ? "border-danger" : "border-border",
                )}
              >
                <ImagePlus size={24} strokeWidth={1.5} aria-hidden />
                Add photo
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            aria-label="Add photos"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          {errors.photos && <p data-field-error className="mt-2 text-caption text-danger">{errors.photos}</p>}
        </section>

        <section className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
          <h2 className="text-h2 font-bold">Details</h2>
          <Input label="Title" value={title} onChange={(e) => {
              setTitle(e.target.value);
              clearError("title");
            }} error={errors.title || undefined} placeholder="Vintage denim jacket, size M" maxLength={80} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="desc" className="text-small font-medium">Description</label>
            <textarea
              id="desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              placeholder="Condition, size, what's included."
              className="rounded-control border border-border bg-surface-2 px-3.5 py-2.5 text-body outline-none placeholder:text-text-3 focus:border-accent-ink focus:ring-2 focus:ring-accent/40"
            />
            <p className="num text-right text-caption text-text-3">{description.length}/1000</p>
          </div>
          <fieldset>
            <legend className="mb-2 text-small font-medium">Category</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <label
                  key={c.id}
                  className={cn(
                    "inline-flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-small font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent/40",
                    category === c.id ? "border-ink bg-ink text-on-ink" : "border-border bg-surface-2 text-text-2 hover:text-text",
                  )}
                >
                  <input type="radio" name="category" value={c.id} checked={category === c.id} onChange={() => setCategory(c.id)} className="sr-only" />
                  {c.label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Price (₦)"
              inputMode="numeric"
              value={price ? Number(price).toLocaleString("en-NG") : ""}
              onChange={(e) => {
                setPrice(e.target.value.replace(/\D/g, "").slice(0, 9));
                clearError("price");
              }}
              error={errors.price || undefined}
              hint={rusd ? `Buyer pays ≈ ${rusd}` : "Buyers see naira first."}
              placeholder="25,000"
              className="num"
            />
            <Input
              label="In stock"
              type="number"
              min={0}
              value={stock}
              onChange={(e) => {
                setStock(e.target.value);
                clearError("stock");
              }}
              error={errors.stock || undefined}
              hint={initial?.lockedNow ? `${initial.lockedNow} more held in locked orders` : "Reserved while a buyer pays."}
              className="num"
            />
          </div>
          <Input
            label="Handover address"
            action={
              <UseLocation
                onAddress={(a) => {
                  setAddress(a);
                  clearError("address");
                }}
              />
            }
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              clearError("address");
            }}
            error={errors.address || undefined}
            placeholder="Shop 14, Computer Village, Ikeja, Lagos"
            maxLength={160}
            autoComplete="street-address"
            hint="Where the buyer collects it or meets you. Buyers see it before they pay, so a shop or public place is safest."
          />
          <label className="flex items-start gap-3 text-small">
            <input
              type="checkbox"
              checked={listed}
              disabled={demo}
              onChange={(e) => {
                setListed(e.target.checked);
                clearError("photos");
              }}
              className="mt-0.5 size-4 accent-[var(--accent-ink)]"
            />
            <span>
              <span className="block font-medium">Show on my shop page and in Discover</span>
              <span className="block text-text-2">
                {demo
                  ? "Not in the demo shop: what you add there works by link only, and a photo is optional."
                  : "Untick for a one-off sale: only people with the link can buy it, and a photo is optional."}
              </span>
            </span>
          </label>
        </section>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
        <p className="text-small font-medium text-text-2">How buyers will see it</p>
        <div className="pointer-events-none" inert>
          <ProductCard
            rusdDecimals={rusdDecimals}
            product={{
              id: initial?.id ?? "preview",
              title: title.trim() || "Your item title",
              priceNaira,
              priceRusd: priceNaira > 0 ? nairaToRusdUnits(priceNaira, nairaPerRusd, rusdDecimals).toString() : undefined,
              stock: Number(stock) || 0,
              category,
              imageUrl: photos[0]?.preview ?? null,
              seller,
            }}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Button type="submit" size="lg" block loading={saving === "active"} disabled={saving !== null}>
            {initial?.status === "active" ? "Save changes" : "Publish"}
          </Button>
          <Button type="button" variant="secondary" block loading={saving === "draft"} disabled={saving !== null} onClick={save("draft")}>
            {initial?.status === "active" ? "Move to drafts" : "Save draft"}
          </Button>
          {initial && (
            <Button type="button" variant="ghost" block onClick={() => setConfirmDelete(true)} icon={<Trash2 size={16} aria-hidden />} className="text-danger hover:text-danger">
              Delete item
            </Button>
          )}
        </div>
      </aside>

      {initial && (
        <Dialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          title="Delete this item?"
          description={
            initial.lockedNow > 0
              ? `${initial.lockedNow} buyer${initial.lockedNow === 1 ? " has" : "s have"} money locked for it. Those orders stay open until handover or refund. It comes off your shop page now.`
              : "It comes off your shop page and links to it stop working. Past orders keep their history."
          }
        >
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setConfirmDelete(false)}>
              Keep it
            </Button>
            <Button type="button" variant="ink" loading={deleting} onClick={remove}>
              Delete
            </Button>
          </div>
        </Dialog>
      )}
    </form>
  );
}
