/** Sends one photo to the server, which resizes it and strips location data. */
export async function uploadPhoto(file: File, kind: "product" | "avatar" | "cover"): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  form.append("kind", kind);
  let res: Response;
  try {
    res = await fetch("/api/uploads", { method: "POST", body: form });
  } catch {
    throw new Error("You seem to be offline. Check your connection and try again.");
  }
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: { message: string } };
  if (!res.ok || !data.url) throw new Error(data.error?.message ?? "That photo didn't upload. Try again.");
  return data.url;
}
