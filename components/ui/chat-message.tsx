export function ChatMessage({ from, children, index = 0 }: { from: "user" | "assistant"; children: React.ReactNode; index?: number }) {
  const mine = from === "user";
  return (
    <div className={`rise flex ${mine ? "justify-end" : "justify-start"}`} style={{ ["--i" as string]: index }}>
      <div
        className={`max-w-[88%] text-[15px] leading-relaxed ${
          mine ? "rounded-2xl rounded-br-md bg-ink px-4 py-2.5 text-white" : "text-ink-2"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
