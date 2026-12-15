import "server-only";
import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { UPLOAD_URL_RE } from "@/lib/uploads";
import { uploadStore } from "../services";

/*
 * Link previews (PRD Y8): when a seller pastes a product or shop link into
 * WhatsApp, Instagram or X, the chat shows this card instead of a bare URL.
 */

export const OG_SIZE = { width: 1200, height: 630 };

const FONT_DIR = path.join(process.cwd(), "src/server/og");
let fonts: { name: string; data: Buffer; weight: 400 | 700; style: "normal" }[] | undefined;
export function loadFonts() {
  fonts ??= [
    { name: "Noto Sans", data: fs.readFileSync(path.join(FONT_DIR, "NotoSans-Regular.ttf")), weight: 400, style: "normal" },
    { name: "Noto Sans", data: fs.readFileSync(path.join(FONT_DIR, "NotoSans-Bold.ttf")), weight: 700, style: "normal" },
  ];
  return fonts;
}

/** A product or avatar photo as a JPEG data URL sized for the card, or null if missing. */
export async function photoDataUrl(url: string | null | undefined, size: { width: number; height: number }): Promise<string | null> {
  if (!url) return null;
  let input: Buffer | null = null;
  const upload = url.match(UPLOAD_URL_RE)?.[1];
  if (upload) input = uploadStore().read(upload);
  else if (/^\/images\/[\w./-]+$/.test(url) && !url.includes("..")) {
    try {
      input = fs.readFileSync(path.join(process.cwd(), "public", url));
    } catch {
      input = null;
    }
  }
  if (!input) return null;
  try {
    const jpg = await sharp(input).resize({ ...size, fit: "cover" }).jpeg({ quality: 80 }).toBuffer();
    return `data:image/jpeg;base64,${jpg.toString("base64")}`;
  } catch {
    return null;
  }
}

export const C = { bg: "#F3F4F7", ink: "#0E1220", text2: "#575E6B", accent: "#3CC68A", gold: "#E6B35A", success: "#126B44", line: "#E3E5EA" };

export function Mark({ size }: { size: number }) {
  return (
    <svg width={(size * 38) / 44} height={size} viewBox="29 26 38 44">
      <path d="M29 31a5 5 0 0 1 10 0v5a15 15 0 0 0 0 24v5a5 5 0 0 1-10 0Z" fill={C.ink} />
      <path d="M57 31a5 5 0 0 1 10 0v34a5 5 0 0 1-10 0v-5a15 15 0 0 0 0-24Z" fill={C.ink} />
      <circle cx="48" cy="48" r="11" fill={C.gold} />
      <path d="M41.5 48.5 46 53l8.5-9.5" fill="none" stroke="#0B1020" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export interface CardInput {
  photo: string | null;
  eyebrow: string;
  title: string;
  /** Big line under the title: a price, or the shop's track record. */
  headline: string;
  footer: string;
}

export function shareCard({ photo, eyebrow, title, headline, footer }: CardInput) {
  const clipped = title.length > 70 ? `${title.slice(0, 68).trimEnd()}…` : title;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: C.bg, fontFamily: "Noto Sans", padding: 40, gap: 40 }}>
        <div
          style={{
            display: "flex",
            width: 550,
            height: 550,
            borderRadius: 32,
            overflow: "hidden",
            background: "#E6E8EE",
            flexShrink: 0,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain img
            <img src={photo} width={550} height={550} alt="" style={{ objectFit: "cover" }} />
          ) : (
            <Mark size={200} />
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingTop: 8, paddingBottom: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Mark size={44} />
            <span style={{ fontSize: 30, fontWeight: 700, color: C.ink, letterSpacing: -0.5 }}>Handover</span>
          </div>
          <span style={{ marginTop: 44, fontSize: 24, color: C.text2, textTransform: "uppercase", letterSpacing: 2 }}>{eyebrow}</span>
          <span style={{ marginTop: 12, fontSize: 46, fontWeight: 700, color: C.ink, lineHeight: 1.15, letterSpacing: -1 }}>{clipped}</span>
          <span style={{ marginTop: 20, fontSize: 64, fontWeight: 700, color: C.ink, letterSpacing: -1.5 }}>{headline}</span>
          <div style={{ display: "flex", flex: 1 }} />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "18px 22px",
              borderRadius: 20,
              background: "#FFFFFF",
              border: `2px solid ${C.line}`,
            }}
          >
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke={C.success} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <span style={{ fontSize: 24, color: C.ink }}>{footer}</span>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: loadFonts() },
  );
}
