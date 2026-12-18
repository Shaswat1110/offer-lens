"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LogoMark } from "@/components/chat/AppHeader";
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
    "flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--ol-navy,#0F1E2E)] text-[15px] font-medium text-[var(--ol-cream,#FCFAF5)] shadow-[0_1px_2px_rgb(15_30_46/0.2),0_6px_14px_-4px_rgb(15_30_46/0.35)] transition-[background-color,transform,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:bg-[var(--ol-navy-hover,#1A3149)] active:scale-[0.98] disabled:translate-y-0 disabled:bg-line disabled:text-ink-3 disabled:shadow-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)]";
  const field =
    "h-12 w-full rounded-full border border-line-strong bg-surface px-5 text-[15px] text-ink placeholder:text-ink-3 transition-shadow focus-visible:border-[var(--ol-navy,#0F1E2E)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--ol-gold,#C9A24A)]/30";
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
      <div className="sheet-card relative overflow-hidden rounded-[28px] border border-white/60 bg-surface/90 shadow-[inset_0_1px_0_rgb(255_255_255/0.7)] backdrop-blur-xl px-7 pb-7 pt-9 text-center shadow-[0_2px_4px_rgb(15_30_46/0.05),0_10px_24px_rgb(15_30_46/0.08),0_28px_56px_-16px_rgb(15_30_46/0.2)]">
        <div aria-hidden className="pointer-events-none absolute -right-14 -top-14 size-40 rounded-full opacity-60" style={{ background: "radial-gradient(closest-side, var(--ol-gold-soft, #F6ECD0), transparent)" }} />
        <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 grid size-9 place-items-center rounded-full text-ink-3 transition-colors hover:bg-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)]">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>

        <span className="relative mx-auto mb-4 grid size-14 place-items-center rounded-full border border-line bg-[var(--ol-cream,#FCFAF5)] shadow-[0_6px_16px_-6px_rgb(15_30_46/0.2)]"><LogoMark className="size-8" /></span>
        {step === "start" ? (
          <>
            <h2 id="signin-title" className="relative font-serif text-2xl font-normal tracking-[-0.02em] text-ink">
              Keep your offers <span className="italic text-[var(--ol-gold-ink,#7D5F17)]">safe.</span>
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
              className="relative mt-5 flex h-12 w-full items-center justify-center gap-3 rounded-full border border-line-strong bg-white text-[15px] font-medium text-ink transition-[transform,box-shadow,background-color] duration-150 ease-out hover:-translate-y-0.5 hover:bg-soft hover:shadow-[0_8px_20px_-6px_rgb(15_30_46/0.18)] active:scale-[0.98] disabled:opacity-60 motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)]"
            >
              <GoogleIcon />
              {busy === "google" ? "Opening Google..." : "Continue with Google"}
            </button>
            <div className="relative my-4 flex items-center gap-3 text-xs text-ink-3" aria-hidden>
              <span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" />
            </div>
            <form
              className="relative space-y-3"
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
            <h2 id="signin-title" className="relative font-serif text-2xl font-normal tracking-[-0.02em] text-ink">Check your email</h2>
            <p className="relative mt-1.5 text-sm leading-relaxed text-ink-2">We sent a 6-digit code to <strong className="font-semibold text-ink">{email}</strong>.</p>
            <form
              className="relative mt-5 space-y-3"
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
            <div className="relative mt-4 flex items-center justify-center gap-5 text-sm">
              <button type="button" onClick={() => { setStep("start"); setCode(""); setError(null); }} className="text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink">Use a different email</button>
              <button type="button" disabled={busy !== null} onClick={() => void send()} className="text-ink-2 underline decoration-line-strong underline-offset-4 hover:text-ink disabled:opacity-50">Send again</button>
            </div>
          </>
        )}

        <p role="status" aria-live="polite" className="relative mt-3 min-h-5 text-center text-sm text-bad">{error}</p>
        <button
          type="button"
          onClick={close}
          className="relative mt-1 flex h-11 w-full items-center justify-center rounded-full border border-line text-sm font-medium text-ink-2 transition-[background-color,transform] hover:bg-soft hover:text-ink active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)]"
        >
          Maybe later
        </button>
      </div>
    </dialog>
  );
}
