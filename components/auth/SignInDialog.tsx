"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { GoogleIcon } from "./GoogleIcon";
import { useAuth } from "./AuthProvider";

type Ctx = { open: (next?: string) => void };
const DialogContext = createContext<Ctx>({ open: () => {} });
export const useSignInDialog = () => useContext(DialogContext);

/** One sign-in dialog for the whole app. Sign-in stays optional: closing it loses nothing. */
export function SignInDialogProvider({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [next, setNext] = useState("/");
  const open = useCallback((n?: string) => {
    setNext(n ?? (typeof window === "undefined" ? "/" : window.location.pathname));
    ref.current?.showModal();
  }, []);
  const value = useMemo(() => ({ open }), [open]);
  return (
    <DialogContext.Provider value={value}>
      {children}
      <SignInSheet dialogRef={ref} next={next} />
    </DialogContext.Provider>
  );
}

function SignInSheet({ dialogRef, next }: { dialogRef: React.RefObject<HTMLDialogElement | null>; next: string }) {
  const { signInWithGoogle, signInWithEmail, verifyEmailCode } = useAuth();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"start" | "code">("start");
  const [busy, setBusy] = useState<"google" | "send" | "verify" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const close = () => dialogRef.current?.close();

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    const onClose = () => {
      setError(null);
      setBusy(null);
      setStep("start");
      setCode("");
    };
    d.addEventListener("close", onClose);
    return () => d.removeEventListener("close", onClose);
  }, [dialogRef]);

  async function send() {
    setBusy("send");
    setError(null);
    const r = await signInWithEmail(email, next);
    setBusy(null);
    if (r.error) setError(r.error);
    else setStep("code");
  }

  const primary =
    "btn-fx flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent text-[15px] font-medium text-white shadow-card transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.98] active:bg-accent-press disabled:bg-line disabled:text-ink-3 disabled:shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
  const field =
    "h-11 w-full rounded-lg border border-line-strong bg-surface px-3.5 text-[15px] text-ink placeholder:text-ink-3 transition-shadow focus-visible:border-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/15";
  const spinner = <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="signin-title"
      className="sheet w-[min(92vw,360px)]"
      onClick={(e) => {
        if (e.target === dialogRef.current) close();
      }}
    >
      <div className="sheet-card relative overflow-hidden rounded-2xl border border-line bg-surface p-6 shadow-float">
        <div aria-hidden className="pointer-events-none absolute -right-14 -top-14 size-40 rounded-full opacity-60" style={{ background: "radial-gradient(closest-side, #f3c9b1, transparent)" }} />
        <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 grid size-8 place-items-center rounded-lg text-ink-3 transition-colors hover:bg-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>

        {step === "start" ? (
          <>
            <h2 id="signin-title" className="relative text-xl font-semibold tracking-[-0.02em] text-ink">
              Keep your offers <span className="font-serif font-normal italic text-accent-ink">safe.</span>
            </h2>
            <p className="relative mt-1.5 text-sm leading-relaxed text-ink-2">Optional. Your work is not lost if you skip it.</p>
            <button
              type="button"
              disabled={busy !== null}
              onClick={async () => {
                setBusy("google");
                const r = await signInWithGoogle(next);
                if (r.error) {
                  setError(r.error);
                  setBusy(null);
                }
              }}
              className="relative mt-5 flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-line-strong bg-white text-[15px] font-medium text-ink shadow-card transition-[transform,box-shadow,background-color] duration-150 hover:bg-soft hover:shadow-float active:scale-[0.98] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <GoogleIcon />
              {busy === "google" ? "Opening Google..." : "Continue with Google"}
            </button>
            <div className="relative my-4 flex items-center gap-3 text-xs text-ink-3" aria-hidden>
              <span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" />
            </div>
            <form
              className="relative space-y-2.5"
              onSubmit={(e) => {
                e.preventDefault();
                void send();
              }}
            >
              <label htmlFor="signin-email" className="sr-only">Email</label>
              <input id="signin-email" type="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" autoComplete="email" className={field} />
              <button type="submit" disabled={busy !== null || !email.trim()} className={primary}>
                {busy === "send" && spinner}
                {busy === "send" ? "Sending code..." : "Email me a code"}
              </button>
            </form>
          </>
        ) : (
          <>
            <h2 id="signin-title" className="relative text-xl font-semibold tracking-[-0.02em] text-ink">Check your email</h2>
            <p className="relative mt-1.5 text-sm leading-relaxed text-ink-2">We sent a 6-digit code to <strong className="font-semibold text-ink">{email}</strong>.</p>
            <form
              className="relative mt-5 space-y-2.5"
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy("verify");
                setError(null);
                const r = await verifyEmailCode(email, code);
                setBusy(null);
                if (r.error) setError(r.error);
                else close();
              }}
            >
              <label htmlFor="signin-code" className="sr-only">6-digit code</label>
              <input
                id="signin-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                autoFocus
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className={`${field} text-center text-2xl font-semibold tabular-nums tracking-[0.4em]`}
              />
              <button type="submit" disabled={busy !== null || code.length < 6} className={primary}>
                {busy === "verify" && spinner}
                {busy === "verify" ? "Checking..." : "Sign in"}
              </button>
            </form>
            <div className="relative mt-3 flex items-center justify-between text-sm">
              <button type="button" onClick={() => { setStep("start"); setCode(""); setError(null); }} className="text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink">Use a different email</button>
              <button type="button" disabled={busy !== null} onClick={() => void send()} className="text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink disabled:opacity-50">Send again</button>
            </div>
          </>
        )}

        <p role="status" aria-live="polite" className="relative mt-3 min-h-5 text-sm text-bad">{error}</p>
        <button
          type="button"
          onClick={close}
          className="relative mt-1 flex h-10 w-full items-center justify-center rounded-lg border border-line text-sm font-medium text-ink-2 transition-[background-color,transform] hover:bg-soft hover:text-ink active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Maybe later
        </button>
      </div>
    </dialog>
  );
}
