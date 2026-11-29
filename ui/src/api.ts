// Calls to wormhole's JSON API (src/wormhole/web.py). Every /api path used here must exist
// in web.routes() (tests/test_web.py checks the paths in ui/src).

export class ApiError extends Error {
  /** The speaker asks for a PIN (Apple TV pairing). */
  needsPin: boolean;

  constructor(message: string, needsPin = false) {
    super(message);
    this.needsPin = needsPin;
  }
}

type Method = "GET" | "POST" | "PUT" | "DELETE";

// Errors come back as {ok: false, error, needs_pin?} and are thrown as ApiError.
// A Blob (a cover photo) is sent as it is, anything else as JSON.
export async function call<T = unknown>(method: Method, path: string, body?: unknown): Promise<T> {
  const raw = body instanceof Blob;
  const res = await fetch(path, {
    method,
    headers: raw ? { "Content-Type": body.type }
      : body !== undefined ? { "Content-Type": "application/json" } : {},
    body: raw ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  if (!res.ok || data.ok === false) {
    throw new ApiError(data.error || `HTTP ${res.status}`, !!data.needs_pin);
  }
  return data as T;
}

export const get = <T = unknown>(path: string) => call<T>("GET", path);

export const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
