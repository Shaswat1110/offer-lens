"use client";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

/** Draft only: ?theme=green switches the accent. Default is indigo. */
export function ThemeFromUrl() {
  const theme = useSearchParams().get("theme");
  useEffect(() => {
    const el = document.documentElement;
    if (theme === "green") el.dataset.theme = "green";
    else delete el.dataset.theme;
    return () => { delete el.dataset.theme; };
  }, [theme]);
  return null;
}
