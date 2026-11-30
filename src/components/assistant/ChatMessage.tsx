import { Sparkles } from "lucide-react";
import type { AssistantMessage } from "../../lib/assistant";
import { SafeMarkdown } from "./SafeMarkdown";

export const ChatMessage = ({ message }: { message: AssistantMessage }) => {
  const isUser = message.role === "user";

  return (
    <div
      className={`assistant-message flex gap-2.5 ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      {!isUser && (
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-accent/25 bg-accent/10 text-accent"
        >
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.8} />
        </span>
      )}

      <div
        className={
          isUser
            ? "max-w-[85%] rounded-2xl rounded-br-md bg-ink px-3.5 py-2.5 text-sm leading-relaxed text-canvas"
            : "max-w-[85%] rounded-2xl rounded-bl-md border border-line bg-white/[0.035] px-3.5 py-2.5 text-sm leading-relaxed text-ink"
        }
      >
        {isUser ? (
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        ) : (
          <SafeMarkdown content={message.content} />
        )}
      </div>
    </div>
  );
};
