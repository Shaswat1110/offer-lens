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
  const { signInWithGoogle, signInWithEmail } = useAuth();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<"google" | "email" | null>(null);
  const [status, setStatus] = useState<{ kind: "idle" | "sent" | "error"; msg?: string }>({ kind: "idle" });
  const close = () => dialogRef.current?.close();

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    const onClose = () => {
      setStatus({ kind: "idle" });
      setBusy(null);
    };
    d.addEventListener("close", onClose);
    return () => d.removeEventListener("close", onClose);
  }, [dialogRef]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="signin-title"
      className="sheet w-[min(92vw,420px)]"
      onClick={(e) => {
        if (e.target === dialogRef.current) close();
      }}
    >
      <div className="sheet-card relative overflow-hidden rounded-2xl border border-line bg-surface p-7 shadow-float">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full opacity-60" style={{ background: "radial-gradient(closest-side, #f3c9b1, transparent)" }} />
        <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 grid size-8 place-items-center rounded-lg text-ink-3 transition-colors hover:bg-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
        <h2 id="signin-title" className="relative text-2xl font-semibold tracking-[-0.02em] text-ink">
          Keep your offers <span className="font-serif font-normal italic text-accent-ink">safe.</span>
        </h2>
        <p className="relative mt-2 text-sm leading-relaxed text-ink-2">Sign in to see your saved offers on any device. It is optional. Your work is not lost if you skip it.</p>

        <button
          type="button"
          disabled={busy !== null}
          onClick={async () => {
            setBusy("google");
            const r = await signInWithGoogle(next);
            if (r.error) {
              setStatus({ kind: "error", msg: r.error });
              setBusy(null);
            }
          }}
          className="relative mt-6 flex h-12 w-full items-center justify-center gap-3 rounded-lg border border-line-strong bg-white text-[15px] font-medium text-ink shadow-card transition-[transform,box-shadow,background-color] duration-150 hover:bg-soft hover:shadow-float active:scale-[0.98] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <GoogleIcon />
          {busy === "google" ? "Opening Google..." : "Continue with Google"}
        </button>

        <div className="relative my-5 flex items-center gap-3 text-xs text-ink-3" aria-hidden>
          <span className="h-px flex-1 bg-line" />
          or use your email
          <span className="h-px flex-1 bg-line" />
        </div>

        <form
          className="relative space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy("email");
            const r = await signInWithEmail(email, next);
            setStatus(r.error ? { kind: "error", msg: r.error } : { kind: "sent" });
            setBusy(null);
          }}
        >
          <label htmlFor="signin-email" className="sr-only">Email</label>
          <input
            id="signin-email"
            type="email"
            required
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
            className="h-12 w-full rounded-lg border border-line-strong bg-canvas px-4 text-[15px] text-ink placeholder:text-ink-3 transition-shadow focus-visible:border-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/15"
          />
          <button
            type="submit"
            disabled={busy !== null}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-accent text-[15px] font-medium text-white shadow-card transition-[background-color,transform] duration-150 hover:bg-accent-hover active:scale-[0.98] active:bg-accent-press disabled:bg-line disabled:text-ink-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {busy === "email" && <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
            {busy === "email" ? "Sending..." : "Email me a sign-in link"}
          </button>
        </form>
        <p role="status" aria-live="polite" className={`relative mt-3 min-h-5 text-sm ${status.kind === "error" ? "text-bad" : "text-sage-ink"}`}>
          {status.kind === "sent" ? "Check your inbox for the sign-in link." : status.msg}
        </p>
        <button type="button" onClick={close} className="relative mt-1 text-sm text-ink-3 underline decoration-transparent underline-offset-4 transition-colors hover:text-ink hover:decoration-current focus-visible:outline-2 focus-visible:outline-accent">
          Not now
        </button>
      </div>
    </dialog>
  );
}
