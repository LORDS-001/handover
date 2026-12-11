/** Browser-side calls to /api. Errors carry the server's stable `code` so screens can branch on it. */
export class ApiCallError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    /** For form errors: which field the server rejected. */
    public readonly field?: string,
  ) {
    super(message);
    this.name = "ApiCallError";
  }
}

export async function api<T>(path: string, body?: unknown, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: body === undefined && !init.method ? "GET" : (init.method ?? "POST"),
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      ...init,
    });
  } catch {
    throw new ApiCallError(0, "offline", "You seem to be offline. Check your connection and try again.");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: { code: string; message: string; field?: string } } & T;
  if (!res.ok) {
    throw new ApiCallError(res.status, data.error?.code ?? "internal", data.error?.message ?? "Something went wrong.", data.error?.field);
  }
  return data;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
