"use client";
import { StorageNote } from "@/components/auth/StorageNote";
import Link from "next/link";
import { useEffect, useState } from "react";
import { isPaused } from "@/lib/flow/machine";
import type { FlowState } from "@/lib/flow/types";
import { getOfferStore } from "@/lib/storage";
import { Button, Card, PrimaryLink, Tag } from "./ui";

function status(s: FlowState) {
  if (s.done) return <Tag tone="good">Complete</Tag>;
  if (isPaused(s)) return <Tag tone="warn">Waiting at {s.step === "checkpoint1" ? "Checkpoint 1" : "Checkpoint 2"}</Tag>;
  return <Tag>In progress</Tag>;
}

export function HistoryList() {
  const [items, setItems] = useState<FlowState[] | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    getOfferStore().list().then((l) => live && setItems(l));
    return () => {
      live = false;
    };
  }, []);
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
          <Card className={`lift flex flex-wrap items-center justify-between gap-3 border-l-4 ${s.done ? "border-l-sage" : isPaused(s) ? "border-l-warn-line" : "border-l-line-strong"}`}>
            <div className="min-w-0 space-y-1">
              <Link href={`/chat/${s.id}`} className="block truncate py-2 text-base font-medium text-ink hover:underline focus-visible:outline-2 focus-visible:outline-accent">
                {s.title}
              </Link>
              <div className="flex items-center gap-2 text-xs text-ink-3">
                {status(s)}
                <time dateTime={s.updatedAt}>{new Date(s.updatedAt).toLocaleString()}</time>
              </div>
            </div>
            {confirm === s.id ? (
              <span className="flex gap-3">
                <Button onClick={() => void remove(s.id)}>Confirm delete</Button>
                <Button onClick={() => setConfirm(null)}>Cancel</Button>
              </span>
            ) : (
              <Button onClick={() => setConfirm(s.id)} aria-label={`Delete ${s.title}`}>
                Delete
              </Button>
            )}
          </Card>
        </li>
      ))}
    </ul>
  );
}
