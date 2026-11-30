import { createContext, useContext } from "react";

export interface AssistantPanelContextValue {
  open: boolean;
  openAssistant: () => void;
  closeAssistant: () => void;
  toggleAssistant: () => void;
}

export const AssistantPanelContext =
  createContext<AssistantPanelContextValue | null>(null);

export const useAssistantPanel = (): AssistantPanelContextValue => {
  const context = useContext(AssistantPanelContext);
  if (!context) {
    throw new Error(
      "useAssistantPanel debe usarse dentro de AssistantProvider",
    );
  }
  return context;
};
