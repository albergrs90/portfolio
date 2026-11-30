import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import type {
  AssistantErrorReason,
  AssistantMessage,
} from "../../lib/assistant";
import type { AssistantLocale } from "./i18n";
import { ASSISTANT_COPY } from "./i18n";
import { ChatComposer } from "./ChatComposer";
import { ChatMessage } from "./ChatMessage";
import { ConfirmDialog } from "./ConfirmDialog";
import { TypingIndicator } from "./TypingIndicator";
import type { AssistantStatus } from "../../hooks/useAssistantChat";

interface ChatWindowProps {
  locale: AssistantLocale;
  messages: AssistantMessage[];
  status: AssistantStatus;
  error: AssistantErrorReason | null;
  offsetForConsent: boolean;
  onClose: () => void;
  onReset: () => void;
  onSend: (message: string) => void;
  onDismissError: () => void;
}

export const ChatWindow = ({
  locale,
  messages,
  status,
  error,
  offsetForConsent,
  onClose,
  onReset,
  onSend,
  onDismissError,
}: ChatWindowProps) => {
  const copy = ASSISTANT_COPY[locale];
  const scrollRef = useRef<HTMLDivElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    element.scrollTo({
      top: element.scrollHeight,
      behavior: reduced ? "auto" : "smooth",
    });
  }, [messages.length, status, error]);

  const position = offsetForConsent
    ? "bottom-44 h-[min(56dvh,520px)] sm:bottom-48 sm:h-[min(62dvh,520px)]"
    : "bottom-4 h-[min(78dvh,620px)] sm:bottom-6";

  return (
    <section
      id="assistant-dialog"
      role="dialog"
      aria-modal="false"
      aria-labelledby="assistant-dialog-title"
      className={`assistant-window fixed left-3 right-3 z-[70] flex flex-col overflow-hidden rounded-2xl border border-line-strong bg-raised/95 shadow-2xl backdrop-blur-xl sm:left-auto sm:right-6 sm:w-[400px] ${position}`}
    >
      <header className="flex items-center gap-2 border-b border-line px-3 py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent/25 bg-accent/10 text-accent"
          >
            <Sparkles className="h-4 w-4" strokeWidth={1.8} />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-raised bg-emerald-400" />
          </span>
          <div className="min-w-0">
            <h2
              id="assistant-dialog-title"
              className="truncate text-[13px] font-medium text-ink"
            >
              {copy.title}
            </h2>
            <p className="truncate text-[11px] text-muted">{copy.subtitle}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            aria-label={copy.newConversation}
            title={copy.newConversation}
            className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-white/[0.05] hover:text-ink"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            title={copy.close}
            className="flex h-7 w-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-white/[0.05] hover:text-ink"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div
        ref={scrollRef}
        className="assistant-scroll flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-3.5"
      >
        {messages.length === 0 && status !== "loading" && (
          <div className="rounded-xl border border-line bg-white/[0.02] p-4">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-accent/25 bg-accent/10 text-accent"
            >
              <Sparkles className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <h3 className="mt-3 text-sm font-medium text-ink">
              {copy.greeting}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              {copy.intro}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {copy.suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => onSend(suggestion)}
                  disabled={status === "sending"}
                  className="rounded-full border border-line-strong px-2.5 py-1 text-left text-[11px] leading-relaxed text-muted transition-colors hover:border-white/25 hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.length === 0 && status === "loading" && (
          <p className="py-8 text-center text-xs text-muted">{copy.loading}</p>
        )}

        {messages.map((message) => (
          <ChatMessage key={message.id} message={message} />
        ))}

        {status === "sending" && <TypingIndicator label={copy.typing} />}

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-400/20 bg-red-400/[0.06] px-2.5 py-2 text-[11px] leading-relaxed text-red-200"
          >
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 h-3.5 w-3.5 shrink-0"
            />
            <p className="flex-1">{copy.errors[error]}</p>
            <button
              type="button"
              onClick={onDismissError}
              aria-label={copy.dismissError}
              title={copy.dismissError}
              className="mt-0.5 text-red-200/70 transition-colors hover:text-red-100"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <ChatComposer
        locale={locale}
        disabled={status === "sending"}
        onSend={onSend}
      />

      <p className="border-t border-line px-3 py-2 text-[10px] leading-relaxed text-muted">
        {copy.disclaimer}{" "}
        <Link
          to="/privacidad"
          onClick={onClose}
          className="underline underline-offset-2 transition-colors hover:text-ink"
        >
          {copy.privacyLink}
        </Link>
        .
      </p>

      {confirmReset && (
        <ConfirmDialog
          title={copy.newConversationTitle}
          description={copy.newConversationConfirm}
          cancelLabel={copy.newConversationCancel}
          confirmLabel={copy.newConversationAccept}
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            setConfirmReset(false);
            onReset();
          }}
        />
      )}
    </section>
  );
};
