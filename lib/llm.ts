// One wrapper over two FREE model APIs: Gemini (primary) and Groq (backup).
// Plain fetch, no SDK. Server only: it reads API keys from environment variables.
// Free tier only: never add billing to these keys. See docs/AI_DISCLOSURE.md.

export type Provider = "gemini" | "groq";
export type ChatMsg = { role: "user" | "assistant"; content: string };

/** Model names checked against official docs on 2026-12-17. Override with env vars. */
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

export type LLMErrorCode = "no_keys" | "all_failed" | "bad_output";

export class LLMError extends Error {
  constructor(
    message: string,
    public code: LLMErrorCode,
    public attempts: AttemptLog[] = [],
  ) {
    super(message);
    this.name = "LLMError";
  }
}

export type AttemptLog = { provider: Provider; model: string; status: number | "network" | "timeout" | "invalid"; detail?: string };

export type LLMRequest = {
  system: string;
  messages: ChatMsg[];
  /** Ask the model for a JSON object. */
  json?: boolean;
  maxTokens?: number; // default 1024
  temperature?: number; // default 0.2
  timeoutMs?: number; // per attempt, default 25000
  retries?: number; // extra tries on the same provider for 429/5xx/network, default 1
  retryDelayMs?: number; // base backoff, default 800. Tests pass 0.
  /** Order of providers. Default: gemini then groq. */
  order?: Provider[];
};

export type LLMUsage = { inputTokens?: number; outputTokens?: number };

export type LLMResult<T> = {
  text: string;
  value: T;
  provider: Provider;
  model: string;
  /** true when the first choice failed and the backup answered */
  fellBack: boolean;
  usage: LLMUsage;
  attempts: AttemptLog[];
};

type Config = { provider: Provider; model: string; key: string };

function configs(order: Provider[] = ["gemini", "groq"]): Config[] {
  const out: Config[] = [];
  for (const provider of order) {
    if (provider === "gemini" && process.env.GEMINI_API_KEY) {
      out.push({ provider, model: process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL, key: process.env.GEMINI_API_KEY });
    }
    if (provider === "groq" && process.env.GROQ_API_KEY) {
      out.push({ provider, model: process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL, key: process.env.GROQ_API_KEY });
    }
  }
  return out;
}

export function hasAnyKey(): boolean {
  return configs().length > 0;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function buildRequest(c: Config, req: LLMRequest, stream: boolean): { url: string; init: RequestInit } {
  const maxTokens = req.maxTokens ?? 1024;
  const temperature = req.temperature ?? 0.2;
  if (c.provider === "gemini") {
    const method = stream ? "streamGenerateContent?alt=sse" : "generateContent";
    const body = {
      systemInstruction: { parts: [{ text: req.system }] },
      contents: req.messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens,
        ...(req.json ? { responseMimeType: "application/json" } : {}),
      },
    };
    return {
      url: `https://generativelanguage.googleapis.com/v1beta/models/${c.model}:${method}`,
      init: { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": c.key }, body: JSON.stringify(body) },
    };
  }
  const body = {
    model: c.model,
    messages: [{ role: "system", content: req.system }, ...req.messages],
    temperature,
    max_completion_tokens: maxTokens,
    stream,
    ...(req.json ? { response_format: { type: "json_object" } } : {}),
    ...(c.model.includes("gpt-oss") ? { reasoning_effort: "low" } : {}),
  };
  return {
    url: "https://api.groq.com/openai/v1/chat/completions",
    init: { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${c.key}` }, body: JSON.stringify(body) },
  };
}

const retryable = (s: AttemptLog["status"]) => s === 429 || s === "network" || s === "timeout" || (typeof s === "number" && s >= 500);

/** Sends one request with timeout and retry/backoff. Returns the Response or null (failure is logged). */
async function send(c: Config, req: LLMRequest, stream: boolean, log: AttemptLog[]): Promise<Response | null> {
  const retries = req.retries ?? 1;
  const base = req.retryDelayMs ?? 800;
  for (let i = 0; i <= retries; i++) {
    const { url, init } = buildRequest(c, req, stream);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), req.timeoutMs ?? 25000);
    let status: AttemptLog["status"];
    let detail: string | undefined;
    try {
      const res = await fetch(url, { ...init, signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok) return res;
      status = res.status;
      detail = (await res.text().catch(() => "")).slice(0, 200);
    } catch (e) {
      clearTimeout(timer);
      status = ctrl.signal.aborted ? "timeout" : "network";
      detail = e instanceof Error ? e.message : String(e);
    }
    log.push({ provider: c.provider, model: c.model, status, detail });
    if (!retryable(status) || i === retries) return null;
    await sleep(base * 2 ** i);
  }
  return null;
}

function parseOnce(c: Config, data: unknown): { text: string; usage: LLMUsage } {
  const d = data as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (c.provider === "gemini") {
    const cand = d?.candidates?.[0];
    const parts: { text?: string; thought?: boolean }[] = cand?.content?.parts ?? [];
    const text = parts.filter((p) => !p.thought && typeof p.text === "string").map((p) => p.text).join("");
    return {
      text,
      usage: { inputTokens: d?.usageMetadata?.promptTokenCount, outputTokens: d?.usageMetadata?.candidatesTokenCount },
    };
  }
  return {
    text: d?.choices?.[0]?.message?.content ?? "",
    usage: { inputTokens: d?.usage?.prompt_tokens, outputTokens: d?.usage?.completion_tokens },
  };
}

/**
 * Calls the first available model, falls back to the next on failure.
 * `validate` turns text into a typed value; if it throws, the next model is tried.
 */
export async function callLLM<T = string>(
  req: LLMRequest,
  validate: (text: string) => T = (t) => t as unknown as T,
): Promise<LLMResult<T>> {
  const list = configs(req.order);
  if (list.length === 0) {
    throw new LLMError("No AI key is configured. Set GEMINI_API_KEY (free) and optionally GROQ_API_KEY in .env.local.", "no_keys");
  }
  const log: AttemptLog[] = [];
  for (let idx = 0; idx < list.length; idx++) {
    const c = list[idx];
    const res = await send(c, req, false, log);
    if (!res) continue;
    try {
      const { text, usage } = parseOnce(c, await res.json());
      if (!text.trim()) throw new Error("empty answer");
      const value = validate(text);
      return { text, value, provider: c.provider, model: c.model, fellBack: idx > 0, usage, attempts: log };
    } catch (e) {
      log.push({ provider: c.provider, model: c.model, status: "invalid", detail: e instanceof Error ? e.message.slice(0, 200) : "invalid output" });
    }
  }
  const allInvalid = log.length > 0 && log.every((l) => l.status === "invalid");
  throw new LLMError(
    allInvalid ? "The AI answered, but the output was not valid." : "All AI models failed or are rate limited. Try again in a minute.",
    allInvalid ? "bad_output" : "all_failed",
    log,
  );
}

/** Pulls the first JSON object out of a model answer (handles ```json fences). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = (fenced ? fenced[1] : text).trim();
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no JSON object in answer");
  return JSON.parse(body.slice(start, end + 1));
}

/** Minimal zod-like shape so this file does not depend on a zod version. */
type SafeParser<T> = { safeParse(v: unknown): { success: true; data: T } | { success: false; error: { message: string } } };

export function callLLMJson<T>(schema: SafeParser<T>, req: LLMRequest): Promise<LLMResult<T>> {
  return callLLM<T>({ ...req, json: true }, (text) => {
    const r = schema.safeParse(extractJson(text));
    if (!r.success) throw new Error(`schema: ${r.error.message}`.slice(0, 300));
    return r.data;
  });
}

// ---------- streaming ----------

export type LLMStream = {
  stream: AsyncGenerator<string, void, void>;
  provider: Provider;
  model: string;
  fellBack: boolean;
};

async function* sse(c: Config, res: Response): AsyncGenerator<string, void, void> {
  const reader = res.body?.getReader();
  if (!reader) return;
  const dec = new TextDecoder();
  let buf = "";
  const handle = (line: string): string => {
    if (!line.startsWith("data:")) return "";
    const raw = line.slice(5).trim();
    if (!raw || raw === "[DONE]") return "";
    try {
      const d = JSON.parse(raw);
      if (c.provider === "gemini") {
        const parts: { text?: string; thought?: boolean }[] = d?.candidates?.[0]?.content?.parts ?? [];
        return parts.filter((p) => !p.thought && typeof p.text === "string").map((p) => p.text).join("");
      }
      return d?.choices?.[0]?.delta?.content ?? "";
    } catch {
      return "";
    }
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split(/\r?\n/);
    buf = lines.pop() ?? "";
    for (const l of lines) {
      const t = handle(l);
      if (t) yield t;
    }
  }
  const t = handle(buf);
  if (t) yield t;
}

/** Streams text. Fallback happens before the first byte; once streaming starts it is not switched. */
export async function streamLLM(req: LLMRequest): Promise<LLMStream> {
  const list = configs(req.order);
  if (list.length === 0) {
    throw new LLMError("No AI key is configured. Set GEMINI_API_KEY (free) and optionally GROQ_API_KEY in .env.local.", "no_keys");
  }
  const log: AttemptLog[] = [];
  for (let idx = 0; idx < list.length; idx++) {
    const c = list[idx];
    const res = await send(c, req, true, log);
    if (res) return { stream: sse(c, res), provider: c.provider, model: c.model, fellBack: idx > 0 };
  }
  throw new LLMError("All AI models failed or are rate limited. Try again in a minute.", "all_failed", log);
}
