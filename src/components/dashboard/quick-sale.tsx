"use client";

import { Check, ImagePlus, Loader2, Lock, MessageCircle, Plus, Share2, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { UseLocation } from "@/components/ui/use-location";
import { api, ApiCallError, errorMessage } from "@/lib/client/api";
import { uploadPhoto } from "@/lib/client/upload";
import { formatNaira, formatRusd, nairaToRusdUnits } from "@/lib/money";

const MAX_BYTES = 8 * 1024 * 1024;

type Made = { id: string; title: string; priceNaira: number };

/**
 * A protected payment link in one screen, for the sale that's happening in a chat right now:
 * what, how much, where to meet. It's a normal product (same lock, code and refund) that stays
 * off the shop page, so a price agreed with one buyer doesn't show to everyone.
 */
export function QuickSale({
  category,
  defaultAddress,
  shopName,
  nairaPerRusd,
  rusdDecimals,
}: {
  category: string;
  defaultAddress: string;
  shopName: string;
  nairaPerRusd: number;
  rusdDecimals: number;
}) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [address, setAddress] = useState(defaultAddress);
  const [stock, setStock] = useState("1");
  const [photo, setPhoto] = useState<{ preview: string; url?: string } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [made, setMade] = useState<Made | null>(null);
  const [origin, setOrigin] = useState("");

  // eslint-disable-next-line react-hooks/set-state-in-effect -- the link needs the browser's own origin
  useEffect(() => setOrigin(window.location.origin), []);
  const preview = photo?.preview;
  // Free the local preview once it's replaced or removed (not when the upload finishes).
  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);

  const priceNaira = Number(price) || 0;
  const rusd = priceNaira > 0 ? formatRusd(nairaToRusdUnits(priceNaira, nairaPerRusd, rusdDecimals), rusdDecimals) : null;
  const clear = (field: string) => setErrors((e) => (e[field] ? { ...e, [field]: "" } : e));

  const addPhoto = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > MAX_BYTES) return toast("Pick an image under 8 MB.", "error");
    const preview = URL.createObjectURL(file);
    setPhoto({ preview });
    uploadPhoto(file, "product")
      .then((url) => setPhoto((p) => (p?.preview === preview ? { ...p, url } : p)))
      .catch((err) => {
        setPhoto(null);
        toast(errorMessage(err), "error");
      });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (title.trim().length < 3) next.title = "Say what you're selling, like \"iPhone 12, 128GB\"";
    if (priceNaira < 100) next.price = "Set a price of at least ₦100";
    if (address.trim().length < 5) next.address = "Add where the buyer collects it, like a street, area and city";
    if (!Number.isInteger(Number(stock)) || Number(stock) < 1) next.stock = "At least 1";
    if (photo && !photo.url) next.photo = "Wait for the photo to finish uploading";
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    setSaving(true);
    try {
      const { id } = await api<{ id: string }>("/api/products", {
        title: title.trim(),
        description: "",
        category,
        priceNaira,
        stock: Number(stock),
        status: "active",
        images: photo?.url ? [photo.url] : [],
        address: address.trim(),
        unlisted: true,
      });
      setMade({ id, title: title.trim(), priceNaira });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const field = err instanceof ApiCallError ? err.field : undefined;
      if (field) setErrors({ [field === "photos" ? "photo" : field]: errorMessage(err) });
      else toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  if (made) {
    const url = `${origin}/p/${made.id}`;
    const message = `${made.title}, ${formatNaira(made.priceNaira)}. Pay here with Handover: your money stays locked until you get the item. ${url}?ref=whatsapp`;
    const share = async () => {
      try {
        await navigator.share({ title: made.title, text: message.replace(` ${url}?ref=whatsapp`, ""), url });
      } catch {
        /* closed the share sheet */
      }
    };
    return (
      <section className="mx-auto flex w-full max-w-lg flex-col gap-4 rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-success-soft text-success">
            <Check size={24} aria-hidden />
          </span>
          <h2 className="text-h2 font-bold">Your link is ready</h2>
          <p className="text-small text-text-2">
            Paste it in the chat. The buyer pays {formatNaira(made.priceNaira)}, the money locks, and you get it when you scan their code at the
            handover.
          </p>
        </div>
        <div className="rounded-stat bg-surface-2 p-3">
          <p className="mb-1 text-caption text-text-2">Link</p>
          <p className="mono break-all text-small">{url}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <CopyButton value={url} label="Copy link" copiedMessage="Link copied" block />
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-control bg-accent px-4 font-medium text-on-accent hover:bg-accent-hover"
          >
            <MessageCircle size={18} aria-hidden />
            WhatsApp
          </a>
        </div>
        {typeof navigator !== "undefined" && "share" in navigator && (
          <Button variant="secondary" block onClick={share} icon={<Share2 size={18} aria-hidden />}>
            Share another way
          </Button>
        )}
        <p className="text-caption text-text-2">
          It isn&apos;t shown on your shop page or in Discover, so this price stays between you and this buyer. You&apos;ll find it under{" "}
          <Link href="/dashboard/products" className="font-medium text-accent-ink hover:underline">
            Products
          </Link>
          .
        </p>
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          <Button
            variant="ghost"
            icon={<Plus size={18} aria-hidden />}
            onClick={() => {
              setMade(null);
              setTitle("");
              setPrice("");
              setStock("1");
              setPhoto(null);
            }}
          >
            Make another link
          </Button>
          <Link href={`/p/${made.id}`} className="inline-flex h-11 items-center rounded-control px-4 font-medium text-text-2 hover:text-text">
            See what the buyer sees
          </Link>
        </div>
      </section>
    );
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      className="mx-auto flex w-full max-w-lg flex-col gap-5 rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border"
    >
      <Input
        label="What are you selling?"
        value={title}
        onChange={(e) => {
          setTitle(e.target.value);
          clear("title");
        }}
        error={errors.title || undefined}
        placeholder="iPhone 12, 128GB, blue"
        maxLength={80}
        autoFocus
      />
      <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-3">
        <Input
          label="Price (₦)"
          inputMode="numeric"
          value={price ? Number(price).toLocaleString("en-NG") : ""}
          onChange={(e) => {
            setPrice(e.target.value.replace(/\D/g, "").slice(0, 9));
            clear("price");
          }}
          error={errors.price || undefined}
          hint={rusd ? `Buyer pays ≈ ${rusd}` : "The price you agreed in the chat."}
          placeholder="250,000"
          className="num"
        />
        <Input
          label="How many"
          type="number"
          min={1}
          value={stock}
          onChange={(e) => {
            setStock(e.target.value);
            clear("stock");
          }}
          error={errors.stock || undefined}
          className="num"
        />
      </div>
      <Input
        label="Handover address"
        action={
          <UseLocation
            onAddress={(a) => {
              setAddress(a);
              clear("address");
            }}
          />
        }
        value={address}
        onChange={(e) => {
          setAddress(e.target.value);
          clear("address");
        }}
        error={errors.address || undefined}
        placeholder="Shop 14, Computer Village, Ikeja, Lagos"
        maxLength={160}
        autoComplete="street-address"
        hint="Where the buyer collects it or meets you. A shop or public place is safest."
      />
      <div className="flex flex-col gap-1.5">
        <span className="text-small font-medium">
          Photo <span className="font-normal text-text-2">(optional)</span>
        </span>
        {photo ? (
          <div className="photo-frame relative size-28 overflow-hidden rounded-image bg-surface-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
            <img src={photo.preview} alt="Your photo" className="size-full object-cover" />
            {!photo.url && (
              <span className="absolute inset-0 grid place-items-center bg-surface/40" role="status">
                <Loader2 size={20} className="animate-spin" aria-hidden />
                <span className="sr-only">Uploading photo</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setPhoto(null)}
              aria-label="Remove photo"
              className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-surface/90 text-text-2 hover:text-danger"
            >
              <X size={14} aria-hidden />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex size-28 flex-col items-center justify-center gap-1.5 rounded-image border-2 border-dashed border-border text-caption font-medium text-text-2 hover:border-accent-ink hover:text-accent-ink"
          >
            <ImagePlus size={22} strokeWidth={1.5} aria-hidden />
            Add photo
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          aria-label="Add a photo"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            addPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {errors.photo && <p className="text-caption text-danger">{errors.photo}</p>}
      </div>
      <Button type="submit" size="lg" block loading={saving} icon={<Lock size={18} strokeWidth={2} aria-hidden />}>
        Make a protected link
      </Button>
      <p className="text-center text-caption text-text-2">
        Same protection as your shop: the buyer&apos;s money locks until the handover, and goes back to them if it doesn&apos;t happen. Sold by{" "}
        {shopName}.
      </p>
    </form>
  );
}
