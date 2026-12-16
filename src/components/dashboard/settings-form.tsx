"use client";

import { AtSign, Camera, ImagePlus, MapPin, Phone, Store } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { UseLocation } from "@/components/ui/use-location";
import { api, ApiCallError, errorMessage } from "@/lib/client/api";
import { uploadPhoto } from "@/lib/client/upload";

export interface SettingsData {
  name: string;
  slug: string;
  bio: string;
  location: string;
  phone: string;
  email: string;
  avatarUrl: string | null;
  coverUrl: string | null;
}

/** Shop profile: name, photo, about, location. */
export function SettingsForm({ initial, host }: { initial: SettingsData; host: string }) {
  const toast = useToast();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const [saved, setSaved] = useState(initial);
  const [data, setData] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);
  const [nameError, setNameError] = useState<string>();
  const [phoneError, setPhoneError] = useState<string>();
  const set = (k: keyof SettingsData) => (e: { target: { value: string } }) => setData((d) => ({ ...d, [k]: e.target.value }));
  const dirty = JSON.stringify(data) !== JSON.stringify(saved);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (data.name.trim().length < 2) return setNameError("Give your shop a name");
    setSaving(true);
    try {
      await api("/api/shop", { name: data.name, bio: data.bio, location: data.location, avatarUrl: data.avatarUrl, coverUrl: data.coverUrl, phone: data.phone }, { method: "PATCH" });
      setSaved(data);
      toast("Shop details saved");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiCallError && err.field === "name") setNameError(err.message);
      else if (err instanceof ApiCallError && err.field === "phone") setPhoneError(err.message);
      else toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const pick = async (file: File | undefined, kind: "avatar" | "cover") => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 8 * 1024 * 1024) return toast("Choose a photo under 8 MB", "error");
    const busy = kind === "avatar" ? setUploading : setCoverUploading;
    busy(true);
    try {
      const url = await uploadPhoto(file, kind);
      setData((d) => ({ ...d, [kind === "avatar" ? "avatarUrl" : "coverUrl"]: url }));
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      busy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex max-w-2xl flex-col gap-6">
      <section className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
        <h2 className="text-h2 font-bold">Shop profile</h2>

        {/* Cover: the banner across the top of the shop page, previewed with the shop photo over it. */}
        <div className="flex flex-col gap-3">
          <div className="relative">
            <div className="h-32 overflow-hidden rounded-[18px] bg-gradient-to-br from-accent-soft via-surface-2 to-warning-soft sm:h-40">
              {data.coverUrl && (
                // eslint-disable-next-line @next/next/no-img-element -- seller upload
                <img src={data.coverUrl} alt="Shop cover" className="size-full object-cover" />
              )}
            </div>
            <Avatar name={data.name || "?"} src={data.avatarUrl} size="lg" className="absolute -bottom-6 left-4 ring-4 ring-surface" />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 pl-24">
            <div className="min-w-[10rem] flex-1 text-small text-text-2">
              <p className="font-medium text-text">Cover photo</p>
              <p>{data.coverUrl ? "Across the top of your shop page." : "A wide photo of your stall, your stock or your brand."}</p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                loading={coverUploading}
                onClick={() => coverRef.current?.click()}
                icon={<ImagePlus size={16} aria-hidden />}
              >
                {data.coverUrl ? "Change" : "Add cover"}
              </Button>
              {data.coverUrl && (
                <Button type="button" variant="ghost" onClick={() => setData((d) => ({ ...d, coverUrl: null }))}>
                  Remove
                </Button>
              )}
            </div>
            <input
              ref={coverRef}
              type="file"
              accept="image/*"
              aria-label="Choose a cover photo"
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => {
                pick(e.target.files?.[0], "cover");
                e.target.value = "";
              }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-border pt-5">
          <div className="min-w-[10rem] flex-1 text-small text-text-2">
            <p className="font-medium text-text">Shop photo</p>
            <p>{data.avatarUrl ? "Buyers see this on your shop and items." : "Your initials are used until you add one."}</p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" loading={uploading} onClick={() => fileRef.current?.click()} icon={<Camera size={16} aria-hidden />}>
              {data.avatarUrl ? "Change" : "Add photo"}
            </Button>
            {data.avatarUrl && (
              <Button type="button" variant="ghost" onClick={() => setData((d) => ({ ...d, avatarUrl: null }))}>
                Remove
              </Button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            aria-label="Choose a shop photo"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              pick(e.target.files?.[0], "avatar");
              e.target.value = "";
            }}
          />
        </div>
        <Input
          label="Shop name"
          icon={<Store size={17} aria-hidden />}
          value={data.name}
          onChange={(e) => {
            set("name")(e);
            setNameError(undefined);
          }}
          error={nameError}
          maxLength={60}
        />
        <Input label="Shop link" icon={<AtSign size={17} aria-hidden />} value={data.slug} readOnly hint={`${host}/s/${data.slug} · changing it breaks links you've already shared`} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="bio" className="text-small font-medium">About your shop</label>
          <textarea
            id="bio"
            rows={3}
            maxLength={280}
            value={data.bio}
            onChange={set("bio")}
            className="rounded-control border border-border bg-surface-2 px-3.5 py-2.5 text-body outline-none placeholder:text-text-3 focus:border-accent-ink focus:ring-2 focus:ring-accent/40"
            placeholder="What you sell and how you hand over."
          />
        </div>
        <Input
          label="Location"
          action={<UseLocation detail="area" onAddress={(location) => setData((d) => ({ ...d, location }))} />}
          icon={<MapPin size={17} aria-hidden />}
          value={data.location} onChange={set("location")} maxLength={80} hint="Shown to buyers to plan a meetup." />
        <Input
          label="WhatsApp number (optional)"
          icon={<Phone size={17} aria-hidden />}
          value={data.phone}
          onChange={(e) => {
            set("phone")(e);
            setPhoneError(undefined);
          }}
          error={phoneError}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="0803 123 4567"
          maxLength={40}
          hint="Buyers see a WhatsApp and Call button on your shop, products and their order."
        />
      </section>

      <section className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
        <h2 className="text-h2 font-bold">Account</h2>
        <Input label="Sign-in email" type="email" value={data.email} readOnly hint="Sign-in links are sent here. Never shown to buyers." />
      </section>

      <div className="flex gap-2">
        <Button type="submit" loading={saving} disabled={!dirty}>
          Save changes
        </Button>
        <Button type="button" variant="ghost" disabled={!dirty} onClick={() => setData(saved)}>
          Discard
        </Button>
      </div>
    </form>
  );
}
