"use client";
import { useEffect, useState, type ReactNode } from "react";

/** Sticky header: clear frosted glass at the top, stronger liquid glass once the page scrolls. */
export function GlassHeader({ children, overlay }: { children: ReactNode; overlay?: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div data-scrolled={scrolled} className={`glass-header sticky top-0 z-40 ${overlay ? "-mb-[65px]" : ""}`}>
      {children}
    </div>
  );
}
