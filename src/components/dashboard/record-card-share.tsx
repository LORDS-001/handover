"use client";

import { Download, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { useToast } from "@/components/ui/toast";

/**
 * The seller's track record as a Status/Stories picture. Posting it shows their own buyers
 * how they get paid safely, which is how Handover spreads without ads.
 */
export function RecordCardShare({ slug, name, version }: { slug: string; name: string; version: string }) {
  const toast = useToast();
  const src = `/s/${slug}/card?v=${version}`;
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature checks only work in the browser
    setOrigin(window.location.origin);
    try {
      const probe = new File([new Blob()], "x.png", { type: "image/png" });
      setCanShareFiles(typeof navigator.canShare === "function" && navigator.canShare({ files: [probe] }));
    } catch {
      setCanShareFiles(false);
    }
  }, []);

  const caption = `Shop with me on Handover: your money stays locked until you have your item. ${origin}/s/${slug}`;

  const share = async () => {
    setSharing(true);
    try {
      const blob = await (await fetch(src)).blob();
      const file = new File([blob], `${slug}-handover.png`, { type: "image/png" });
      await navigator.share({ files: [file], text: caption });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) toast("Couldn't open sharing. Download the picture instead.", "error");
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="grid gap-5 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-start">
      {/* eslint-disable-next-line @next/next/no-img-element -- generated on the server, already sized */}
      <img
        src={src}
        alt={`${name}'s track record card`}
        width={1080}
        height={1920}
        className="mx-auto h-auto w-44 rounded-card border border-border shadow-1 sm:w-full"
      />
      <div className="flex flex-col gap-3">
        <p className="text-small text-text-2">
          Post it on your WhatsApp Status or Instagram Story. Buyers see your record and learn that paying you is safe. It updates as you
          complete more orders.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {canShareFiles && (
            <Button loading={sharing} onClick={share} icon={<Share2 size={18} aria-hidden />}>
              Share picture
            </Button>
          )}
          <a
            href={src}
            download={`${slug}-handover.png`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-control border border-border bg-surface-2 px-4 font-medium hover:bg-border/60"
          >
            <Download size={18} aria-hidden />
            Download picture
          </a>
        </div>
        <div className="rounded-stat border border-border p-3">
          <p className="mb-1 text-caption text-text-2">Caption to paste with it</p>
          <p className="text-small">{caption}</p>
        </div>
        <CopyButton value={caption} label="Copy caption" copiedMessage="Caption copied" />
      </div>
    </div>
  );
}
