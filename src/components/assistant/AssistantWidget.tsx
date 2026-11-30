import { useEffect } from "react";
import { useConsent } from "../../hooks/useConsent";
import { useAssistantChat } from "../../hooks/useAssistantChat";
import { trackEvent } from "../../utils/analytics";
import { useAssistantPanel } from "./AssistantPanelContext";
import { ChatWindow } from "./ChatWindow";
import "./assistant.css";

/**
 * Ventana del asistente. Se monta de forma perezosa desde App.tsx y comparte
 * con el botón del Hero el estado de apertura mediante AssistantPanelContext.
 * Mientras el aviso de cookies está visible se desplaza hacia arriba para no
 * taparlo.
 */
export const AssistantWidget = () => {
  const { open, closeAssistant } = useAssistantPanel();
  const consent = useConsent();
  const chat = useAssistantChat();
  const { ensureHistory } = chat;
  const offsetForConsent = consent === null;

  useEffect(() => {
    if (open) void ensureHistory();
  }, [open, ensureHistory]);

  useEffect(() => {
    if (open) trackEvent("assistant_open", { locale: chat.locale });
  }, [open, chat.locale]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAssistant();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, closeAssistant]);

  if (!open) return null;

  return (
    <ChatWindow
      locale={chat.locale}
      messages={chat.messages}
      status={chat.status}
      error={chat.error}
      offsetForConsent={offsetForConsent}
      onClose={closeAssistant}
      onReset={chat.reset}
      onSend={chat.send}
      onDismissError={chat.dismissError}
    />
  );
};
