import { useCallback, useMemo, useState, type ReactNode } from "react";
import { AssistantPanelContext } from "./AssistantPanelContext";

interface AssistantProviderProps {
  children: ReactNode;
}

/**
 * Estado compartido del panel del asistente. El disparador vive en el Hero y
 * la ventana se monta de forma perezosa en App, así que ambos necesitan el
 * mismo estado de apertura.
 */
export const AssistantProvider = ({ children }: AssistantProviderProps) => {
  const [open, setOpen] = useState(false);

  const openAssistant = useCallback(() => setOpen(true), []);
  const closeAssistant = useCallback(() => setOpen(false), []);
  const toggleAssistant = useCallback(() => setOpen((value) => !value), []);

  const value = useMemo(
    () => ({ open, openAssistant, closeAssistant, toggleAssistant }),
    [open, openAssistant, closeAssistant, toggleAssistant],
  );

  return (
    <AssistantPanelContext.Provider value={value}>
      {children}
    </AssistantPanelContext.Provider>
  );
};
