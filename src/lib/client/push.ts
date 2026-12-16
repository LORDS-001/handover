/**
 * Phone notifications in the browser: registers the service worker (public/sw.js), asks for
 * permission, subscribes with the server's VAPID key and tells /api/push/subscribe.
 */
import { api } from "./api";

export type PushState = "unsupported" | "ios-install" | "blocked" | "off" | "on";

/** Who the subscription is for: the signed-in seller, or a buyer following one order. */
export type PushTarget = { kind: "seller" } | { kind: "order"; orderId: string; key: string; locale: string };

export function pushSupported(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

/** iPhones only allow web push from a site added to the home screen. */
export function needsHomeScreen(): boolean {
  if (typeof window === "undefined") return false;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

export function urlBase64ToUint8Array(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (existing) return existing;
  await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  return navigator.serviceWorker.ready;
}

async function existingSubscription(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration("/");
  return reg ? reg.pushManager.getSubscription() : null;
}

const STORE = "handover.push";

/** Which owners this browser turned on, so the toggle can show "on" without asking the server. */
function remembered(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function remember(owner: string, on: boolean) {
  const set = new Set(remembered());
  if (on) set.add(owner);
  else set.delete(owner);
  try {
    localStorage.setItem(STORE, JSON.stringify([...set]));
  } catch {
    // Private mode: the toggle just won't remember.
  }
}

const ownerOf = (t: PushTarget) => (t.kind === "seller" ? "seller" : `order:${t.orderId}`);

/** Current state for this browser and target, without prompting. */
export async function pushState(target: PushTarget): Promise<PushState> {
  if (!pushSupported()) return needsHomeScreen() ? "ios-install" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  if (Notification.permission !== "granted") return "off";
  const sub = await existingSubscription().catch(() => null);
  return sub && remembered().includes(ownerOf(target)) ? "on" : "off";
}

function bodyFor(target: PushTarget, sub: PushSubscription, on: boolean) {
  const json = sub.toJSON();
  return {
    subscription: { endpoint: sub.endpoint, keys: { p256dh: json.keys?.p256dh ?? "", auth: json.keys?.auth ?? "" } },
    on,
    ...(target.kind === "order" ? { orderId: target.orderId, key: target.key, locale: target.locale } : {}),
  };
}

/** Asks permission (if needed), subscribes and registers with the server. Returns the new state. */
export async function enablePush(target: PushTarget): Promise<PushState> {
  if (!pushSupported()) return needsHomeScreen() ? "ios-install" : "unsupported";
  const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
  if (permission === "denied") return "blocked";
  if (permission !== "granted") return "off";
  const reg = await registration();
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    const { publicKey } = await api<{ publicKey: string }>("/api/push/key");
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
  }
  await api("/api/push/subscribe", bodyFor(target, sub, true));
  remember(ownerOf(target), true);
  return "on";
}

/**
 * Stops alerts for this target. The browser subscription itself stays, because the same phone
 * may still follow other orders or be the seller's.
 */
export async function disablePush(target: PushTarget): Promise<PushState> {
  const sub = await existingSubscription().catch(() => null);
  if (sub) await api("/api/push/subscribe", bodyFor(target, sub, false));
  remember(ownerOf(target), false);
  return "off";
}
