import { Sparkles } from "lucide-react";

export const TypingIndicator = ({ label }: { label: string }) => (
  <div className="assistant-message flex items-center gap-2.5">
    <span
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-accent/25 bg-accent/10 text-accent"
    >
      <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
    </span>
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-line bg-white/[0.035] px-3.5 py-3"
    >
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="assistant-dot" />
      <span aria-hidden="true" className="assistant-dot" />
      <span aria-hidden="true" className="assistant-dot" />
    </div>
  </div>
);
