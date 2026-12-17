import { Suspense } from "react";
import { ThemeFromUrl } from "./theme-from-url";

export default function DraftLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}><ThemeFromUrl /></Suspense>
      {children}
    </>
  );
}
