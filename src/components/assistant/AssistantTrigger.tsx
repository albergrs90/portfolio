import { useAssistantPanel } from "./AssistantPanelContext";

const AssistantChatIcon = () => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="h-[18px] w-[18px] shrink-0 lg:h-5 lg:w-5"
  >
    <path
      d="M5.5 3.5h13A2.5 2.5 0 0 1 21 6v8a2.5 2.5 0 0 1-2.5 2.5H11l-3.8 2.6c-.4.27-.95-.01-.95-.5v-2.1H5.5A2.5 2.5 0 0 1 3 14V6a2.5 2.5 0 0 1 2.5-2.5Z"
      fill="currentColor"
    />
    <path
      d="M9 6.9l.55 1.45L11 8.9l-1.45.55L9 10.9l-.55-1.45L7 8.9l1.45-.55L9 6.9Z"
      fill="#6d28d9"
    />
    <path
      d="M15.1 8.1l.42 1.1 1.1.42-1.1.42-.42 1.1-.42-1.1-1.1-.42 1.1-.42.42-1.1Z"
      fill="#c026d3"
    />
    <path
      d="M8.7 12.4c.9.72 1.95 1.08 3.3 1.08s2.4-.36 3.3-1.08"
      fill="none"
      stroke="#7c3aed"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

interface AssistantTriggerProps {
  className?: string;
  onActivate?: () => void;
}

/**
 * Disparador del asistente. Vive en la barra de navegación para estar siempre
 * visible y comparte el estado de apertura con la ventana del chat mediante
 * AssistantPanelContext.
 */
export const AssistantTrigger = ({
  className = "",
  onActivate,
}: AssistantTriggerProps) => {
  const { open, toggleAssistant } = useAssistantPanel();

  return (
    <button
      type="button"
      onClick={() => {
        onActivate?.();
        toggleAssistant();
      }}
      aria-label="Alberto AI"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-controls="assistant-dialog"
      className={`group relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full bg-gradient-to-r from-[#6d28d9] via-[#7c3aed] to-[#d946ef] px-3.5 py-2 text-xs font-semibold tracking-wide text-white shadow-[0_14px_34px_-14px_rgba(124,58,237,0.85),0_6px_16px_-10px_rgba(217,70,239,0.6)] ring-1 ring-white/20 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_42px_-12px_rgba(192,38,211,0.8),0_8px_20px_-12px_rgba(124,58,237,0.7)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas lg:gap-2.5 lg:px-5 lg:py-2.5 lg:text-[13px] ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(255,255,255,0.32),transparent_50%)] opacity-80"
      />
      <AssistantChatIcon />
      <span className="relative whitespace-nowrap">Alberto AI</span>
    </button>
  );
};
