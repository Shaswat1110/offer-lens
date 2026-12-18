"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

/** Names of the loop videos that exist in public/video (found at build time by app/page.tsx). */
const VideoNames = createContext<readonly string[]>([]);
export const VideoProvider = VideoNames.Provider;

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setReduced(q.matches);
    on();
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return reduced;
}

/**
 * A muted, looped, inline video slot. Looks for /video/<name>.mp4 (and .webm).
 * - The `poster` (any drawn React content) is always rendered underneath.
 * - The file is only requested when the slot is near the viewport and the file is known to exist.
 * - Under reduced motion the video is never loaded or played.
 * - If the file fails to load, the poster stays and nothing else happens.
 */
export function LoopVideo({ name, poster, className = "", label }: { name: string; poster: ReactNode; className?: string; label?: string }) {
  const exists = useContext(VideoNames).includes(name);
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const active = exists && !reduced && !failed;

  useEffect(() => {
    const el = box.current;
    if (!el || !active) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setNear(true);
        const v = video.current;
        if (!v) return;
        if (e.isIntersecting) void v.play().catch(() => {});
        else v.pause();
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [active, near]);

  return (
    <div ref={box} className={`relative overflow-hidden ${className}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {poster}
      {active && near && (
        <video
          ref={video}
          muted
          loop
          playsInline
          autoPlay
          preload="metadata"
          aria-hidden
          tabIndex={-1}
          onCanPlay={() => setReady(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 size-full object-cover transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
        >
          <source src={`/video/${name}.webm`} type="video/webm" onError={() => {}} />
          <source src={`/video/${name}.mp4`} type="video/mp4" onError={() => setFailed(true)} />
        </video>
      )}
    </div>
  );
}
