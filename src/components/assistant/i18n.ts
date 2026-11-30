import type { AssistantErrorReason } from "../../lib/assistant";

export type AssistantLocale = "es" | "en";

interface AssistantCopy {
  title: string;
  subtitle: string;
  close: string;
  newConversation: string;
  newConversationTitle: string;
  newConversationConfirm: string;
  newConversationCancel: string;
  newConversationAccept: string;
  greeting: string;
  intro: string;
  suggestions: string[];
  placeholder: string;
  send: string;
  typing: string;
  loading: string;
  disclaimer: string;
  privacyLink: string;
  composerHint: string;
  dismissError: string;
  errors: Record<AssistantErrorReason, string>;
}

export const ASSISTANT_COPY: Record<AssistantLocale, AssistantCopy> = {
  es: {
    title: "Asistente del portfolio",
    subtitle: "Asistente virtual de Alberto",
    close: "Cerrar el asistente",
    newConversation: "Nueva conversación",
    newConversationTitle: "¿Empezar una nueva conversación?",
    newConversationConfirm:
      "Se borrará el historial de este chat y volverás al mensaje inicial.",
    newConversationCancel: "Cancelar",
    newConversationAccept: "Empezar de nuevo",
    greeting: "Hola, soy el asistente virtual de este portfolio.",
    intro:
      "Puedo contarte mi experiencia, tecnologías, proyectos y formación, y cómo contactar conmigo. Respondo solo con información verificada de mi CV y mi portfolio.",
    suggestions: [
      "¿Qué experiencia tienes con React?",
      "¿Qué proyectos has desarrollado?",
      "¿Qué tecnologías dominas?",
      "¿Cómo puedo contactar contigo?",
    ],
    placeholder: "Escribe tu pregunta…",
    send: "Enviar mensaje",
    typing: "El asistente está escribiendo",
    loading: "Cargando la conversación…",
    disclaimer:
      "Asistente virtual basado en el CV de Alberto. No compartas datos personales sensibles.",
    privacyLink: "Privacidad",
    composerHint: "Enter para enviar · Shift + Enter para una línea nueva",
    dismissError: "Descartar el aviso",
    errors: {
      config: "El asistente no está disponible en este momento.",
      "rate-limit":
        "Has hecho varias consultas seguidas. Espera un momento y vuelve a intentarlo.",
      "invalid-session":
        "La conversación ha caducado. Empieza una nueva para continuar.",
      validation: "El mensaje no es válido. Acórtalo e inténtalo de nuevo.",
      network:
        "No he podido conectar con el asistente. Revisa tu conexión e inténtalo de nuevo.",
      server: "Algo ha fallado. Inténtalo de nuevo en unos segundos.",
      "not-configured": "El asistente todavía no está configurado.",
      empty: "No he podido generar una respuesta. Reformula la pregunta.",
    },
  },
  en: {
    title: "Portfolio assistant",
    subtitle: "Alberto's virtual assistant",
    close: "Close the assistant",
    newConversation: "New conversation",
    newConversationTitle: "Start a new conversation?",
    newConversationConfirm:
      "This chat's history will be deleted and you'll return to the opening message.",
    newConversationCancel: "Cancel",
    newConversationAccept: "Start over",
    greeting: "Hi, I'm the virtual assistant for this portfolio.",
    intro:
      "I can tell you about my experience, technologies, projects and education, and how to get in touch with me. I only answer with verified information from my CV and portfolio.",
    suggestions: [
      "What experience do you have with React?",
      "What projects have you built?",
      "Which technologies do you use?",
      "How can I contact you?",
    ],
    placeholder: "Type your question…",
    send: "Send message",
    typing: "The assistant is typing",
    loading: "Loading the conversation…",
    disclaimer:
      "Virtual assistant based on Alberto's CV. Please don't share sensitive personal data.",
    privacyLink: "Privacy",
    composerHint: "Enter to send · Shift + Enter for a new line",
    dismissError: "Dismiss notice",
    errors: {
      config: "The assistant is not available right now.",
      "rate-limit":
        "You've made several requests in a row. Please wait a moment and try again.",
      "invalid-session":
        "The conversation has expired. Start a new one to continue.",
      validation: "That message isn't valid. Shorten it and try again.",
      network:
        "I couldn't reach the assistant. Check your connection and try again.",
      server: "Something went wrong. Please try again in a few seconds.",
      "not-configured": "The assistant isn't configured yet.",
      empty: "I couldn't generate a reply. Please rephrase your question.",
    },
  },
};
