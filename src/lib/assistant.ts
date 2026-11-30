// Cliente mínimo del AI Portfolio Assistant.
//
// Igual que el formulario de contacto, NO usa @supabase/supabase-js: el
// navegador solo llama a la Edge Function `portfolio-assistant`. La función
// habla con Gemini y con la base de datos con service_role. La API key de
// Gemini nunca llega al bundle.
//
// La sesión anónima se guarda en sessionStorage. El servidor solo almacena el
// SHA-256 del token, de modo que conocer el identificador de la conversación no
// permite leerla.

import type { AssistantLocale } from "../components/assistant/i18n";

export type AssistantRole = "user" | "assistant";

export interface AssistantSession {
  id: string;
  token: string;
}

export interface AssistantMessage {
  id: string;
  role: AssistantRole;
  content: string;
  createdAt: string;
}

export type AssistantErrorReason =
  | "config"
  | "rate-limit"
  | "invalid-session"
  | "validation"
  | "network"
  | "server"
  | "not-configured"
  | "empty";

export type AssistantResult<T> =
  | ({ ok: true } & T)
  | { ok: false; reason: AssistantErrorReason; retryAfter?: number };

interface ChatResponse {
  conversationId: string;
  token?: string;
  reply: string;
  locale: string;
  createdAt: string;
}

interface HistoryResponse {
  conversationId: string;
  locale: string;
  messages: Array<{
    role: AssistantRole;
    content: string;
    created_at: string;
  }>;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const TIMEOUT_MS = 30_000;

const ENDPOINT = SUPABASE_URL
  ? `${SUPABASE_URL.replace(/\/+$/, "")}/functions/v1/portfolio-assistant`
  : null;

const SESSION_KEY = "portfolio-assistant-session";
const MESSAGES_KEY = "portfolio-assistant-messages";
const MAX_CACHED_MESSAGES = 50;

export const MAX_MESSAGE_LENGTH = 1_500;

export const isAssistantConfigured = Boolean(ENDPOINT);

/** sessionStorage puede fallar en modo privado o con cookies bloqueadas. */
function readStorage(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Sin sessionStorage el chat sigue funcionando, pero no recuerda la sesión.
  }
}

function removeStorage(key: string): void {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // Nada que hacer.
  }
}

function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function isLocale(value: unknown): value is AssistantLocale {
  return value === "es" || value === "en";
}

function isSession(value: unknown): value is AssistantSession {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.length > 0 &&
    typeof candidate.token === "string" &&
    candidate.token.length >= 40
  );
}

export function detectLocale(): AssistantLocale {
  const languages =
    typeof navigator === "undefined"
      ? []
      : (navigator.languages ?? [navigator.language]);

  for (const language of languages) {
    if (!language) continue;
    const normalized = language.toLowerCase();
    if (normalized.startsWith("es")) return "es";
    if (normalized.startsWith("en")) return "en";
  }

  return "es";
}

export function loadSession(): AssistantSession | null {
  const raw = readStorage(SESSION_KEY);
  if (!raw) return null;

  try {
    const parsed: unknown = JSON.parse(raw);
    return isSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSession(session: AssistantSession): void {
  writeStorage(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  removeStorage(SESSION_KEY);
}

export function loadCachedMessages(): AssistantMessage[] {
  const raw = readStorage(MESSAGES_KEY);
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item): item is AssistantMessage => {
        if (!item || typeof item !== "object") return false;
        const candidate = item as Record<string, unknown>;
        return (
          typeof candidate.id === "string" &&
          (candidate.role === "user" || candidate.role === "assistant") &&
          typeof candidate.content === "string" &&
          typeof candidate.createdAt === "string"
        );
      })
      .slice(-MAX_CACHED_MESSAGES);
  } catch {
    return [];
  }
}

export function persistCachedMessages(messages: AssistantMessage[]): void {
  try {
    writeStorage(
      MESSAGES_KEY,
      JSON.stringify(messages.slice(-MAX_CACHED_MESSAGES)),
    );
  } catch {
    // Si falla el almacenamiento, la conversación sigue en Supabase.
  }
}

export function clearCachedMessages(): void {
  removeStorage(MESSAGES_KEY);
}

export function createMessage(
  role: AssistantRole,
  content: string,
): AssistantMessage {
  return {
    id: createId(),
    role,
    content,
    createdAt: new Date().toISOString(),
  };
}

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (SUPABASE_ANON_KEY) {
    headers.apikey = SUPABASE_ANON_KEY;
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
  }

  return headers;
}

function mapError(status: number, code: unknown): AssistantErrorReason {
  switch (code) {
    case "rate_limit":
      return "rate-limit";
    case "invalid_session":
      return "invalid-session";
    case "validation":
      return "validation";
    case "not_configured":
      return "not-configured";
    case "empty_response":
      return "empty";
    case "server":
      return "server";
  }

  if (status === 429) return "rate-limit";
  if (status === 401) return "invalid-session";
  if (status === 400 || status === 413) return "validation";
  if (status === 503) return "not-configured";
  return "server";
}

async function post<T>(
  body: Record<string, unknown>,
): Promise<AssistantResult<{ data: T }>> {
  if (!ENDPOINT) {
    return { ok: false, reason: "config" };
  }

  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: buildHeaders(),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    const data = (await response.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;

    if (!response.ok) {
      return {
        ok: false,
        reason: mapError(response.status, data.code),
        retryAfter:
          typeof data.retryAfter === "number" ? data.retryAfter : undefined,
      };
    }

    return { ok: true, data: data as T };
  } catch {
    return { ok: false, reason: "network" };
  }
}

export async function sendAssistantMessage(input: {
  message: string;
  locale: AssistantLocale;
  session: AssistantSession | null;
}): Promise<AssistantResult<{ conversationId: string; token?: string; reply: string; locale: AssistantLocale }>> {
  const result = await post<ChatResponse>({
    action: "chat",
    message: input.message,
    locale: input.locale,
    ...(input.session ? { session: input.session } : {}),
  });

  if (!result.ok) return result;

  return {
    ok: true,
    conversationId: result.data.conversationId,
    token: result.data.token,
    reply: result.data.reply,
    locale: isLocale(result.data.locale) ? result.data.locale : input.locale,
  };
}

export async function fetchAssistantHistory(
  session: AssistantSession,
): Promise<AssistantResult<{ messages: AssistantMessage[] }>> {
  const result = await post<HistoryResponse>({ action: "history", session });
  if (!result.ok) return result;

  return {
    ok: true,
    messages: result.data.messages.map((message) => ({
      id: createId(),
      role: message.role,
      content: message.content,
      createdAt: message.created_at,
    })),
  };
}

export async function resetAssistantConversation(
  session: AssistantSession,
): Promise<AssistantResult<{ reset: true }>> {
  const result = await post<{ ok?: boolean }>({
    action: "reset",
    session,
  });
  return result.ok ? { ok: true, reset: true } : result;
}
