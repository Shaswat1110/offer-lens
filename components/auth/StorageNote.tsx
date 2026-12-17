"use client";

import { useAuth } from "./AuthProvider";

/** Says where offers are kept: on this device for guests, in the account when signed in. */
export function StorageNote({ variant = "intro" }: { variant?: "intro" | "empty" }) {
  const { user } = useAuth();
  const where = user ? "your account (and cached on this device)" : "this browser";
  return variant === "intro" ? (
    <>Every offer you analyzed is saved in {where}. Open one to pick up where you stopped.</>
  ) : (
    <>No saved offers yet. Offers you analyze are saved in {where}.</>
  );
}
