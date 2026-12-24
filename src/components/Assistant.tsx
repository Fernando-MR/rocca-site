import { useEffect, useRef, useState } from "react";
import { SITE_ID, T } from "@/site";
import { backendReady, supabase, type Service } from "@/lib/supabase";
import { whatsappLink } from "@/lib/time";
import { clearChat, loadChat, saveChat, type ChatMessage } from "@/lib/chatStore";
import { Chat, Send } from "./icons";

type Reply = { reply?: string; service?: string | null; summary?: string; error?: string };

async function ask(messages: ChatMessage[], mode: "chat" | "resumo"): Promise<Reply> {
  if (!backendReady) return { error: "offline" };
  const { data, error } = await supabase.functions.invoke<Reply>("assistente", {
    body: { site: SITE_ID, mode, messages: messages.map(({ role, content }) => ({ role, content })) },
  });
  if (error) {
    const status = (error as { context?: { status?: number } }).context?.status;
    return { error: status === 429 ? "limite" : status === 503 ? "offline" : "erro" };
  }
  return data ?? { error: "erro" };
}

export function Assistant({ services, whatsapp, onSummary, onPick }: {
  services: Service[];
  whatsapp: string | null;
  onSummary: (text: string) => void;
  onPick: (serviceId: string) => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadChat(SITE_ID));
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    saveChat(SITE_ID, messages);
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function send(text: string) {
    const content = text.trim().slice(0, 800);
    if (!content || busy) return;
    const next: ChatMessage[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setBusy(true);
    setNotice(null);
    const r = await ask(next.slice(-12), "chat");
    setBusy(false);
    if (r.reply) setMessages([...next, { role: "assistant", content: r.reply, service: r.service ?? null }]);
    else setNotice(r.error === "offline" ? T.assistant.unavailable : T.assistant.error);
  }

  async function useInBooking(serviceId?: string) {
    if (busy) return;
    if (serviceId) onPick(serviceId);
    setBusy(true);
    setNotice(T.assistant.preparing);
    const r = await ask(messages.slice(-12), "resumo");
    setBusy(false);
    setNotice(null);
    const fallback = messages.filter((m) => m.role === "user").map((m) => m.content).join(" ").slice(0, 600);
    onSummary(r.summary ?? fallback);
    document.getElementById("agendar")?.scrollIntoView({ behavior: "smooth" });
  }

  const hasUserText = messages.some((m) => m.role === "user");
  // Botão de agendar só na última resposta, e só se o serviço sugerido existe na lista.
  const last = messages[messages.length - 1];
  const suggested = last?.role === "assistant" && last.service ? services.find((s) => s.name === last.service) ?? null : null;
  const emergency = T.urgent && whatsapp ? whatsappLink(whatsapp, T.urgent.message) : null;

  return (
    <section id="assistente" className="bg-marinho py-16 text-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 md:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-laranja">{T.assistant.eyebrow}</p>
          <h2 className="mt-2 text-3xl font-bold md:text-4xl">{T.assistant.title}</h2>
          <p className="mt-4 text-white/80">{T.assistant.intro}</p>
          <p className="mt-3 text-sm text-white/60">{T.assistant.storageNote}</p>
        </div>

        <div className="flex h-[520px] flex-col overflow-hidden rounded-3xl bg-white text-tinta shadow-xl">
          <div className="flex items-center gap-3 border-b border-borda px-5 py-3">
            <span className="grid size-9 place-items-center rounded-full bg-laranja text-marinho"><Chat className="size-5" /></span>
            <div className="flex-1">
              <p className="font-semibold text-marinho">{T.assistant.name}</p>
              <p className="text-xs text-cinza">{T.assistant.tagline}</p>
            </div>
            {emergency && (
              <a href={emergency} target="_blank" rel="noreferrer" className="rounded-full bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700">
                {T.urgent!.short}
              </a>
            )}
            {hasUserText && (
              <button type="button" className="text-xs text-cinza underline" onClick={() => { clearChat(SITE_ID); setMessages([]); }}>
                {SITE_ID === "br" ? "Limpar" : "Borrar"}
              </button>
            )}
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-5 py-4" aria-live="polite">
            <Bubble role="assistant" text={T.assistant.greeting} />
            {!hasUserText && (
              <div className="flex flex-wrap gap-2 pt-1">
                {T.assistant.suggestions.map((s) => (
                  <button key={s} type="button" className="rounded-full border border-borda px-3 py-1.5 text-sm hover:border-laranja" onClick={() => send(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m, i) => <Bubble key={i} role={m.role} text={m.content} />)}
            {suggested && !busy && (
              <button type="button" className="btn-primary w-full py-2.5 text-sm" onClick={() => useInBooking(suggested.id)}>
                {T.assistant.bookService(suggested.name)}
              </button>
            )}
            {busy && <p className="text-sm text-cinza">…</p>}
            {notice && <p className="rounded-xl bg-laranja/15 px-3 py-2 text-sm text-marinho">{notice}</p>}
          </div>

          {hasUserText && (
            <div className="border-t border-borda px-5 pt-3">
              <button type="button" className={`${suggested ? "btn-line" : "btn-primary"} w-full py-2 text-sm`} onClick={() => useInBooking()} disabled={busy}>
                {T.assistant.useInBooking}
              </button>
            </div>
          )}

          <form className="flex gap-2 px-5 py-3" onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <label className="sr-only" htmlFor="chat-input">{T.assistant.placeholder}</label>
            <input id="chat-input" className="input" value={input} maxLength={800} placeholder={T.assistant.placeholder} onChange={(e) => setInput(e.target.value)} />
            <button type="submit" className="btn-primary px-3" disabled={busy || !input.trim()} aria-label={T.assistant.send}>
              <Send className="size-5" />
            </button>
          </form>
          <p className="px-5 pb-3 text-xs text-cinza">{T.assistant.disclaimer}</p>
        </div>
      </div>
    </section>
  );
}

function Bubble({ role, text }: { role: ChatMessage["role"]; text: string }) {
  const mine = role === "user";
  return (
    <div className={mine ? "flex justify-end" : "flex"}>
      <p className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-2 text-sm ${mine ? "bg-marinho text-white" : "bg-creme text-tinta"}`}>{text}</p>
    </div>
  );
}
