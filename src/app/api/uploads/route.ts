import { getDb } from "@/lib/db";
import { isDemoSeller } from "@/lib/demo";
import { RateLimiter } from "@/lib/rate-limit";
import { MAX_UPLOAD_BYTES, type UploadKind } from "@/lib/uploads";
import { ApiError, handler, requireSeller } from "@/server/api";
import { clientKey } from "@/server/auth";
import { uploadStore } from "@/server/services";

/** A seller uploads one photo (multipart field "file"; "kind" is product, avatar or cover). */
export const POST = handler(async (req) => {
  const seller = await requireSeller();
  if (isDemoSeller(seller.id) && !new RateLimiter(getDb()).take("demo-upload", clientKey(req), 30, 3_600_000)) {
    throw new ApiError(429, "rate_limited", "That's a lot of photos for the demo shop. Try again in a little while.");
  }
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > MAX_UPLOAD_BYTES + 64 * 1024) throw new ApiError(413, "too_large", "Photos must be under 8 MB");
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new ApiError(400, "invalid_request", "Send the photo as a form upload");
  }
  const file = form.get("file");
  const k = form.get("kind");
  const kind: UploadKind = k === "avatar" || k === "cover" ? k : "product";
  if (!(file instanceof File)) throw new ApiError(400, "invalid_request", "No photo in the upload");
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(413, "too_large", "Photos must be under 8 MB");
  const { url } = await uploadStore().save(seller.id, kind, Buffer.from(await file.arrayBuffer()));
  return Response.json({ url }, { status: 201 });
});
