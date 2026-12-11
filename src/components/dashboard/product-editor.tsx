"use client";

import { ImagePlus, Star, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { PreviewBadge } from "@/components/ui/preview-badge";
import { ProductCard } from "@/components/ui/product-card";
import { useToast } from "@/components/ui/toast";
import { CATEGORIES } from "@/lib/catalog";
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
}

const MAX_PHOTOS = 4;
const MAX_BYTES = 8 * 1024 * 1024;

/**
 * PRD S3: add or edit a listing. Photos first (what sells on social), then
 * the essentials, with a live preview of the card buyers will see.
 * [PREVIEW] Photos stay in this browser and saving is simulated.
 */
export function ProductEditor({
  initial,
  seller,
  nairaPerRusd,
  rusdDecimals,
}: {
  initial?: EditableProduct;
  seller: { name: string; slug: string; verified: boolean; completedOrders: number };
  nairaPerRusd: number;
  rusdDecimals: number;
}) {
  const router = useRouter();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const objectUrls = useRef<string[]>([]);

  const [photos, setPhotos] = useState<string[]>(initial?.images ?? []);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [category, setCategory] = useState(initial?.category ?? "fashion");
  const [price, setPrice] = useState(initial ? String(initial.priceNaira) : "");
  const [stock, setStock] = useState(initial ? String(initial.stock) : "1");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<"draft" | "active" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  /** Clear a field's error as soon as the seller edits it. */
  const clearError = (field: string) => setErrors((e) => (e[field] ? { ...e, [field]: "" } : e));

  useEffect(() => () => objectUrls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const priceNaira = Number(price) || 0;
  const rusd = priceNaira > 0 ? formatRusd(nairaToRusdUnits(priceNaira, nairaPerRusd, rusdDecimals), rusdDecimals) : null;

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const room = MAX_PHOTOS - photos.length;
    const accepted: string[] = [];
    let rejected = 0;
    for (const f of Array.from(files).slice(0, room)) {
      if (!f.type.startsWith("image/") || f.size > MAX_BYTES) {
        rejected++;
        continue;
      }
      const url = URL.createObjectURL(f);
      objectUrls.current.push(url);
      accepted.push(url);
    }
    setPhotos((p) => [...p, ...accepted]);
    if (files.length > room) toast(`Up to ${MAX_PHOTOS} photos. Extra ones were skipped.`, "info");
    if (rejected) toast("Some files weren't images under 8 MB, so they were skipped.", "error");
    setErrors((e) => ({ ...e, photos: "" }));
  };

  const save = (status: "draft" | "active") => (e?: FormEvent) => {
    e?.preventDefault();
    const next: Record<string, string> = {};
    if (title.trim().length < 3) next.title = "Add a short title buyers will recognise";
    if (priceNaira < 100) next.price = "Set a price of at least ₦100";
    if (!Number.isInteger(Number(stock)) || Number(stock) < 0) next.stock = "Stock must be 0 or more";
    if (status === "active" && !initial && photos.length === 0) next.photos = "Add at least one photo before publishing";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(status);
    setTimeout(() => {
      toast(status === "active" ? (initial ? "Changes are live" : "Your item is live. Share the link!") : "Saved as a draft");
      router.push("/dashboard/products");
    }, 700);
  };

  return (
    <form onSubmit={save("active")} noValidate className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-6">
        <section className="rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-h2 font-bold">Photos</h2>
              <p className="text-small text-text-2">Up to {MAX_PHOTOS}. The first one is the cover. Clear, daylight shots sell fastest.</p>
            </div>
            <PreviewBadge label="Preview: photos stay on this device" />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {photos.map((src, i) => (
              <div key={src} className="group photo-frame relative aspect-square overflow-hidden rounded-image bg-surface-2">
                {/* eslint-disable-next-line @next/next/no-img-element -- local object URLs */}
                <img src={src} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                {i === 0 ? (
                  <span className="absolute left-2 top-2 rounded-full bg-surface/90 px-2 py-0.5 text-[11px] font-medium backdrop-blur">Cover</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPhotos((p) => [src, ...p.filter((x) => x !== src)])}
                    aria-label={`Make photo ${i + 1} the cover`}
                    className="absolute left-2 top-2 grid size-7 place-items-center rounded-full bg-surface/90 text-text-2 backdrop-blur hover:text-text"
                  >
                    <Star size={14} aria-hidden />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPhotos((p) => p.filter((x) => x !== src))}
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
                  "flex aspect-square flex-col items-center justify-center gap-2 rounded-image border-2 border-dashed text-small font-medium text-text-2 transition-colors hover:border-accent hover:text-accent",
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
          {errors.photos && <p className="mt-2 text-caption text-danger">{errors.photos}</p>}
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
              placeholder="Condition, size, what's included, where you can meet."
              className="rounded-control border border-border bg-surface-2 px-3.5 py-2.5 text-body outline-none placeholder:text-text-3 focus:border-accent focus:ring-2 focus:ring-accent/40"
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
              imageUrl: photos[0] ?? null,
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
        <PreviewBadge label="Preview: saving is simulated" className="self-center" />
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
            <Button
              type="button"
              variant="ink"
              onClick={() => {
                setConfirmDelete(false);
                toast("Item deleted");
                router.push("/dashboard/products");
              }}
            >
              Delete
            </Button>
          </div>
        </Dialog>
      )}
    </form>
  );
}
