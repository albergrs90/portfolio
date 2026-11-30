import { useCallback, useRef, useState } from "react";
import {
  clearCachedMessages,
  clearSession,
  createMessage,
  detectLocale,
  fetchAssistantHistory,
  loadCachedMessages,
  loadSession,
  MAX_MESSAGE_LENGTH,
  persistCachedMessages,
  resetAssistantConversation,
  saveSession,
  sendAssistantMessage,
  type AssistantErrorReason,
  type AssistantMessage,
  type AssistantSession,
} from "../lib/assistant";
import type { AssistantLocale } from "../components/assistant/i18n";
import { trackEvent } from "../utils/analytics";

export type AssistantStatus = "idle" | "loading" | "sending";

const MAX_MESSAGES = 50;

export const useAssistantChat = () => {
  // El idioma de la interfaz se detecta del navegador; el asistente responde
  // siempre en el idioma del último mensaje del visitante.
  const [locale] = useState<AssistantLocale>(() => detectLocale());
  const [session, setSession] = useState<AssistantSession | null>(() =>
    loadSession(),
  );
  const [messages, setMessages] = useState<AssistantMessage[]>(() =>
    loadCachedMessages(),
  );
  const [status, setStatus] = useState<AssistantStatus>("idle");
  const [error, setError] = useState<AssistantErrorReason | null>(null);

  const historyLoadedRef = useRef(false);
  const sendingRef = useRef(false);

  const commitMessages = useCallback(
    (updater: (previous: AssistantMessage[]) => AssistantMessage[]) => {
      setMessages((previous) => {
        const next = updater(previous).slice(-MAX_MESSAGES);
        persistCachedMessages(next);
        return next;
      });
    },
    [],
  );

  /** Recupera el historial de Supabase la primera vez que se abre el chat. */
  const ensureHistory = useCallback(async () => {
    if (!session || historyLoadedRef.current) return;

    historyLoadedRef.current = true;
    setStatus((previous) => (previous === "idle" ? "loading" : previous));

    const result = await fetchAssistantHistory(session);

    if (result.ok) {
      commitMessages(() => result.messages);
      setError(null);
    } else if (result.reason === "invalid-session") {
      historyLoadedRef.current = false;
      clearSession();
      clearCachedMessages();
      setSession(null);
      setMessages([]);
    } else {
      historyLoadedRef.current = false;
      setError(result.reason);
    }

    setStatus((previous) => (previous === "loading" ? "idle" : previous));
  }, [session, commitMessages]);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || sendingRef.current) return;

      if (text.length > MAX_MESSAGE_LENGTH) {
        setError("validation");
        return;
      }

      sendingRef.current = true;
      setError(null);
      commitMessages((previous) => [
        ...previous,
        createMessage("user", text),
      ]);
      setStatus("sending");
      trackEvent("assistant_message_sent", { locale });

      const result = await sendAssistantMessage({ message: text, locale, session });

      if (result.ok) {
        const nextSession = result.token
          ? { id: result.conversationId, token: result.token }
          : session;

        if (nextSession) {
          saveSession(nextSession);
          setSession(nextSession);
        }

        historyLoadedRef.current = true;
        commitMessages((previous) => [
          ...previous,
          createMessage("assistant", result.reply),
        ]);
        trackEvent("assistant_message_answered", { locale: result.locale });
      } else {
        if (result.reason === "invalid-session") {
          clearSession();
          setSession(null);
          historyLoadedRef.current = false;
        }
        setError(result.reason);
        trackEvent("assistant_error", { reason: result.reason });
      }

      sendingRef.current = false;
      setStatus("idle");
    },
    [locale, session, commitMessages],
  );

  const reset = useCallback(() => {
    const current = session;

    clearSession();
    clearCachedMessages();
    setSession(null);
    setMessages([]);
    setError(null);
    historyLoadedRef.current = false;

    if (current) void resetAssistantConversation(current);
    trackEvent("assistant_reset");
  }, [session]);

  const dismissError = useCallback(() => setError(null), []);

  return {
    locale,
    messages,
    status,
    error,
    ensureHistory,
    send,
    reset,
    dismissError,
  };
};
