"use client";

import { AtSign, MapPin, Store } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PreviewBadge } from "@/components/ui/preview-badge";
import { useToast } from "@/components/ui/toast";

export interface SettingsData {
  name: string;
  slug: string;
  bio: string;
  location: string;
  email: string;
  avatarUrl: string | null;
}

/** Shop profile. [PREVIEW] Saving is simulated. */
export function SettingsForm({ initial }: { initial: SettingsData }) {
  const toast = useToast();
  const [data, setData] = useState(initial);
  const [saving, setSaving] = useState(false);
  const set = (k: keyof SettingsData) => (e: { target: { value: string } }) => setData((d) => ({ ...d, [k]: e.target.value }));
  const dirty = JSON.stringify(data) !== JSON.stringify(initial);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast("Shop details saved");
    }, 700);
  };

  return (
    <form onSubmit={submit} className="flex max-w-2xl flex-col gap-6">
      <section className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-h2 font-bold">Shop profile</h2>
          <PreviewBadge label="Preview: saving is simulated" />
        </div>
        <div className="flex items-center gap-4">
          <Avatar name={data.name || "?"} src={data.avatarUrl} size="lg" />
          <div className="text-small text-text-2">
            <p className="font-medium text-text">Shop photo</p>
            <p>Your initials are used until you add one.</p>
          </div>
        </div>
        <Input label="Shop name" icon={<Store size={17} aria-hidden />} value={data.name} onChange={set("name")} />
        <Input label="Shop link" icon={<AtSign size={17} aria-hidden />} value={data.slug} readOnly hint={`handover.ng/s/${data.slug} · changing it breaks links you've already shared`} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="bio" className="text-small font-medium">About your shop</label>
          <textarea
            id="bio"
            rows={3}
            maxLength={280}
            value={data.bio}
            onChange={set("bio")}
            className="rounded-control border border-border bg-surface-2 px-3.5 py-2.5 text-body outline-none placeholder:text-text-3 focus:border-accent focus:ring-2 focus:ring-accent/40"
            placeholder="What you sell and how you hand over."
          />
        </div>
        <Input label="Location" icon={<MapPin size={17} aria-hidden />} value={data.location} onChange={set("location")} hint="Shown to buyers to plan a meetup." />
      </section>

      <section className="flex flex-col gap-5 rounded-card bg-surface p-5 shadow-1 sm:p-6 dark:border dark:border-border">
        <h2 className="text-h2 font-bold">Account</h2>
        <Input label="Sign-in email" type="email" value={data.email} onChange={set("email")} hint="Sign-in links are sent here. Never shown to buyers." />
      </section>

      <div className="flex gap-2">
        <Button type="submit" loading={saving} disabled={!dirty}>
          Save changes
        </Button>
        <Button type="button" variant="ghost" disabled={!dirty} onClick={() => setData(initial)}>
          Discard
        </Button>
      </div>
    </form>
  );
}
