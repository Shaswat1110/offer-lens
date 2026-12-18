"use client";
import { StorageNote } from "@/components/auth/StorageNote";
import Link from "next/link";
import { useEffect, useState } from "react";
import { isPaused } from "@/lib/flow/machine";
import type { FlowState } from "@/lib/flow/types";
import { useAuth } from "@/components/auth/AuthProvider";
import { getOfferStore } from "@/lib/offer-store";
import { OFFERS_CHANGED } from "@/lib/storage";
import { Button, PrimaryLink, Tag } from "./ui";

function status(s: FlowState) {
  if (s.done) return <Tag tone="good">Complete</Tag>;
  if (isPaused(s)) return <Tag tone="warn">Waiting at {s.step === "checkpoint1" ? "Checkpoint 1" : "Checkpoint 2"}</Tag>;
  return <Tag>In progress</Tag>;
}

export function HistoryList() {
  // Signing in or out changes whose offers are shown.
  const userId = useAuth().user?.id;
  const [items, setItems] = useState<FlowState[] | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const load = () => void getOfferStore().list().then((l) => live && setItems(l.filter((s) => s.messages.length > 0)));
    load();
    window.addEventListener(OFFERS_CHANGED, load);
    return () => {
      live = false;
      window.removeEventListener(OFFERS_CHANGED, load);
    };
  }, [userId]);
  const remove = async (id: string) => {
    await getOfferStore().remove(id);
    setItems((l) => l?.filter((s) => s.id !== id) ?? l);
    setConfirm(null);
  };
  if (!items) return <p className="text-sm text-ink-3">Loading...</p>;
  if (!items.length)
    return (
      <div className="space-y-3 text-center">
        <p className="text-sm text-ink-2"><StorageNote variant="empty" /></p>
        <PrimaryLink href="/">Analyze an offer</PrimaryLink>
      </div>
    );
  return (
    <ul className="space-y-3">
      {items.map((s) => (
        <li key={s.id}>
          <div className="ol-card ol-card-lift flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="min-w-0 space-y-1">
              <Link href={`/chat/${s.id}`} className="block truncate py-2 text-base font-medium text-ink hover:underline focus-visible:outline-2 focus-visible:outline-[var(--ol-navy,#0F1E2E)]">
                {s.title}
              </Link>
              <div className="flex items-center gap-2 text-xs text-ink-3">
                {status(s)}
                <time dateTime={s.updatedAt}>{new Date(s.updatedAt).toLocaleString()}</time>
              </div>
            </div>
            {confirm === s.id ? (
              <span className="flex gap-2">
                <Button className="ol-ghost" onClick={() => void remove(s.id)}>Confirm delete</Button>
                <Button className="ol-ghost" onClick={() => setConfirm(null)}>Cancel</Button>
              </span>
            ) : (
              <Button className="ol-ghost" onClick={() => setConfirm(s.id)} aria-label={`Delete ${s.title}`}>
                Delete
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
