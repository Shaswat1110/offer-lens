"use client";
import { HeroChart } from "@/components/chat/HeroChart";
import { useInView } from "@/components/chat/useInView";

/** The live payout chart. The lines are drawn by Recharts; this adds a left-to-right wipe when the card is reached. */
export function ProofChart() {
  const [ref, seen] = useInView<HTMLDivElement>("0px 0px -10% 0px");
  return (
    <div ref={ref} className={`chart-wipe ${seen ? "on" : ""}`}>
      <HeroChart />
    </div>
  );
}
