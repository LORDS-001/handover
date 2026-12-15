import "server-only";
import { ImageResponse } from "next/og";
import { C, loadFonts, Mark } from "./card";

/*
 * A seller's track record as a phone-sized picture (1080x1920) for WhatsApp Status and
 * Instagram Stories. Every satisfied seller who posts it shows their own buyers how Handover works.
 */

export const RECORD_CARD_SIZE = { width: 1080, height: 1920 };

export interface RecordCardInput {
  name: string;
  location: string | null;
  verified: boolean;
  avatar: string | null;
  completed: number;
  completionRate: number | null;
  ratingAverage: number | null;
  ratingCount: number;
  volume: string;
  link: string;
}

/** The card's font has no ★, so the rating star is drawn. */
function StarIcon() {
  return (
    <svg width="72" height="72" viewBox="0 0 24 24" fill={C.gold}>
      <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
    </svg>
  );
}

function Stat({ value, label, star }: { value: string; label: string; star?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "34px 36px", borderRadius: 36, background: "#FFFFFF", border: `3px solid ${C.line}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        {star && <StarIcon />}
        <span style={{ fontSize: 84, fontWeight: 700, color: C.ink, letterSpacing: -2, lineHeight: 1 }}>{value}</span>
      </div>
      <span style={{ marginTop: 14, fontSize: 32, color: C.text2 }}>{label}</span>
    </div>
  );
}

export function recordCard(input: RecordCardInput) {
  const isNew = input.completed === 0;
  const initial = input.name.trim().charAt(0).toUpperCase() || "H";
  const name = input.name.length > 28 ? `${input.name.slice(0, 27).trimEnd()}…` : input.name;
  const stats: { value: string; label: string; star?: boolean }[] = isNew
    ? []
    : [
        { value: input.completed.toLocaleString("en-NG"), label: input.completed === 1 ? "safe handover" : "safe handovers" },
        { value: input.completionRate === null ? "New" : `${Math.round(input.completionRate * 100)}%`, label: "handed over" },
        input.ratingAverage !== null
          ? { value: input.ratingAverage.toFixed(1), label: `from ${input.ratingCount} ${input.ratingCount === 1 ? "buyer" : "buyers"}`, star: true }
          : { value: input.volume, label: "sold safely" },
      ];

  return new ImageResponse(
    (
      <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: C.bg, fontFamily: "Noto Sans", padding: "110px 80px 96px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Mark size={64} />
          <span style={{ fontSize: 44, fontWeight: 700, color: C.ink, letterSpacing: -1 }}>Handover</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 110 }}>
          <div
            style={{
              display: "flex",
              width: 260,
              height: 260,
              borderRadius: 130,
              overflow: "hidden",
              background: C.ink,
              alignItems: "center",
              justifyContent: "center",
              border: `8px solid #FFFFFF`,
            }}
          >
            {input.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain img
              <img src={input.avatar} width={260} height={260} alt="" style={{ objectFit: "cover" }} />
            ) : (
              <span style={{ fontSize: 120, fontWeight: 700, color: "#FFFFFF" }}>{initial}</span>
            )}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 44 }}>
            <span style={{ fontSize: 76, fontWeight: 700, color: C.ink, letterSpacing: -2, textAlign: "center" }}>{name}</span>
            {input.verified && (
              <svg width="58" height="58" viewBox="0 0 24 24" fill={C.success}>
                <path d="M12 2l2.4 1.8 3-.2 1 2.8 2.6 1.6-.8 2.9.8 2.9-2.6 1.6-1 2.8-3-.2L12 22l-2.4-1.8-3 .2-1-2.8L3 16l.8-2.9L3 10.2l2.6-1.6 1-2.8 3 .2z" />
                <path d="M8 12.5l2.7 2.7L16 9.8" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
          {input.location && <span style={{ marginTop: 10, fontSize: 36, color: C.text2 }}>{input.location}</span>}
        </div>

        {isNew ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 90, gap: 24 }}>
            <span style={{ fontSize: 64, fontWeight: 700, color: C.ink, letterSpacing: -1.5 }}>Now selling on Handover</span>
            <span style={{ fontSize: 40, color: C.text2, textAlign: "center", lineHeight: 1.35 }}>
              Pay me safely: your money stays locked until you have your item.
            </span>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 90, gap: 28 }}>
            <div style={{ display: "flex", gap: 28 }}>
              <Stat {...stats[0]} />
              <Stat {...stats[1]} />
            </div>
            <div style={{ display: "flex" }}>
              <Stat {...stats[2]} />
            </div>
          </div>
        )}

        <div style={{ display: "flex", flex: 1 }} />

        <div style={{ display: "flex", flexDirection: "column", gap: 26, padding: "44px 48px", borderRadius: 40, background: C.ink }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke={C.accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <span style={{ fontSize: 42, fontWeight: 700, color: "#FFFFFF" }}>Every order paid with protection</span>
          </div>
          <span style={{ fontSize: 34, color: "#C9CDD6", lineHeight: 1.4 }}>
            Your money locks when you pay and only reaches me when you get your item. If it doesn&apos;t happen, it comes back to you.
          </span>
          <span style={{ fontSize: 36, fontWeight: 700, color: C.accent }}>{input.link}</span>
        </div>
      </div>
    ),
    { ...RECORD_CARD_SIZE, fonts: loadFonts(), headers: { "cache-control": "public, max-age=300" } },
  );
}
