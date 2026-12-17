import { z } from "zod";

export const MAX_JSON_BYTES = 64 * 1024; // default body cap for small JSON routes
export const MAX_TEXT_CHARS = 200_000; // pasted term sheet text

export type ParseResult<T> = { ok: true; data: T } | { ok: false; response: Response };

function fail(status: number, error: string, extra?: Record<string, unknown>): { ok: false; response: Response } {
  return { ok: false, response: Response.json({ error, ...extra }, { status, headers: { "Cache-Control": "no-store" } }) };
}

/** Read a request body as text, refusing anything over maxBytes (even without Content-Length). */
export async function readBodyLimited(req: Request, maxBytes = MAX_JSON_BYTES): Promise<ParseResult<string>> {
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return fail(413, "Request body too large.");
  if (!req.body) return { ok: true, data: "" };
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      return fail(413, "Request body too large.");
    }
    chunks.push(value);
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    buf.set(c, off);
    off += c.byteLength;
  }
  return { ok: true, data: new TextDecoder().decode(buf) };
}

/** Parse + validate a JSON body with zod. Returns a ready 4xx Response on failure. */
export async function parseJson<S extends z.ZodTypeAny>(
  req: Request,
  schema: S,
  opts: { maxBytes?: number } = {},
): Promise<ParseResult<z.infer<S>>> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) return fail(415, "Content-Type must be application/json.");
  const body = await readBodyLimited(req, opts.maxBytes);
  if (!body.ok) return body;
  let json: unknown;
  try {
    json = body.data === "" ? {} : JSON.parse(body.data);
  } catch {
    return fail(400, "Body is not valid JSON.");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return fail(400, "Invalid request.", {
      issues: parsed.error.issues.slice(0, 10).map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  }
  return { ok: true, data: parsed.data };
}

/** Only allow same-origin browser calls to state-changing routes (CSRF defence). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser clients (curl, cron) have no Origin
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const idSchema = z.string().uuid();
export const textSchema = z.string().min(1).max(MAX_TEXT_CHARS);

/** Strip control characters and cap length. Use before logging or storing free text. */
export function cleanText(input: string, max = 500): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").slice(0, max);
}

/** Allow only same-site relative redirect targets ("/path"). Blocks open redirects. */
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}
