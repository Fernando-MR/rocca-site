// Conversa do assistente guardada no navegador por 24 horas.
// service: nome do serviço que o assistente sugeriu nessa resposta (vira o botão de agendar).
export type ChatMessage = { role: "user" | "assistant"; content: string; service?: string | null };

const KEY = "rocca-chat-v1";
const TTL = 24 * 60 * 60 * 1000;

export function loadChat(site: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(`${KEY}-${site}`);
    if (!raw) return [];
    const data = JSON.parse(raw) as { at: number; messages: ChatMessage[] };
    if (Date.now() - data.at > TTL) {
      localStorage.removeItem(`${KEY}-${site}`);
      return [];
    }
    return Array.isArray(data.messages) ? data.messages.slice(-30) : [];
  } catch {
    return [];
  }
}

export function saveChat(site: string, messages: ChatMessage[]) {
  try {
    localStorage.setItem(`${KEY}-${site}`, JSON.stringify({ at: Date.now(), messages: messages.slice(-30) }));
  } catch {
    /* navegador sem espaço ou modo privado: segue sem guardar */
  }
}

export function clearChat(site: string) {
  try {
    localStorage.removeItem(`${KEY}-${site}`);
  } catch {
    /* ignora */
  }
}
