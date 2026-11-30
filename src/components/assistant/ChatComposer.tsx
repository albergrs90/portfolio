import { useEffect, useRef, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { MAX_MESSAGE_LENGTH } from "../../lib/assistant";
import type { AssistantLocale } from "./i18n";
import { ASSISTANT_COPY } from "./i18n";

interface ChatComposerProps {
  locale: AssistantLocale;
  disabled: boolean;
  onSend: (message: string) => void;
}

export const ChatComposer = ({
  locale,
  disabled,
  onSend,
}: ChatComposerProps) => {
  const copy = ASSISTANT_COPY[locale];
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "0px";
    element.style.height = `${Math.min(element.scrollHeight, 120)}px`;
  }, [value]);

  const submit = () => {
    const message = value.trim();
    if (!message || disabled) return;
    onSend(message);
    setValue("");
  };

  return (
    <div className="border-t border-line px-3 pb-3 pt-3 sm:px-4">
      <div className="assistant-composer flex items-end gap-2 rounded-2xl border border-line-strong bg-canvas/70 p-2.5 transition-colors focus-within:border-accent/60 focus-within:bg-canvas">
        <textarea
          ref={textareaRef}
          value={value}
          rows={1}
          maxLength={MAX_MESSAGE_LENGTH}
          autoFocus
          disabled={disabled}
          aria-label={copy.placeholder}
          placeholder={copy.placeholder}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit();
            }
          }}
          className="block max-h-[120px] min-h-[40px] flex-1 resize-none rounded-xl bg-transparent px-2 py-1.5 text-sm leading-relaxed text-ink placeholder:text-muted/90 focus:outline-none focus-visible:outline-none disabled:opacity-60"
        />
        <button
          type="button"
          onClick={submit}
          disabled={disabled || !value.trim()}
          aria-label={copy.send}
          title={copy.send}
          className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ink text-canvas transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {disabled ? (
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          ) : (
            <Send aria-hidden="true" className="h-4 w-4" strokeWidth={1.9} />
          )}
        </button>
      </div>
      <p className="mt-2 hidden px-1 font-mono text-[9px] uppercase tracking-[0.12em] text-muted/70 sm:block">
        {copy.composerHint}
      </p>
    </div>
  );
};
