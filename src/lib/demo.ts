// Modo demonstração (VITE_DEMO=1): o site funciona sem banco, com dados de exemplo na memória do navegador.
// Serve só para ver o visual e o fluxo antes de ligar o Supabase. Nada é enviado a lugar nenhum.
import { SITE_ID } from "@/site";

type Row = Record<string, unknown>;

const SERVICES_BR = [
  ["hora", "Pequenos reparos (por hora)", "Tomadas, luminárias, prateleiras, cortinas, fechaduras, torneiras e outros reparos rápidos.", "R$ 90 por hora (mínimo 1 hora)", 60],
  ["chuveiro", "Chuveiro elétrico", "Instalação com ponto e fiação prontos, ou troca de resistência.", "R$ 150 instalação · R$ 60 resistência", 60],
  ["ventilador", "Ventilador de teto", "Montagem e ligação de ventilador de teto.", "R$ 160", 120],
  ["suporte-tv", "Suporte de TV", "Fixação de suporte para TV de até 55 polegadas.", "R$ 150", 60],
  ["casa-em-dia", "Pacote Casa em Dia", "Você faz a lista e eu resolvo o que couber em 3 horas.", "R$ 240 (3 horas)", 180],
  ["mudanca", "Pacote Mudança Pronta", "Luminárias, cortinas, suporte de TV, prateleiras e chuveiro para quem acabou de mudar.", "R$ 330 (4 horas)", 240],
  ["checkup", "Check-up Elétrico", "Revisão de tomadas, quadro, disjuntores, chuveiro e aterramento visível, com relatório e fotos pelo WhatsApp.", "R$ 250 (até 70 m²)", 120],
  ["diaria", "Diária", "Dia inteiro para vários reparos ou vários imóveis.", "R$ 450", 600],
] as const;
const ES_FEE = "Visita y diagnóstico 50 € (se descuenta si aceptas el trabajo)";
const SERVICES_ES = [
  ["averia", "Reparación de averías", "Apagones parciales, diferenciales que saltan, enchufes sin corriente o cortocircuitos.", ES_FEE, 60],
  ["cuadros", "Cuadros eléctricos e iluminación", "Renovación y ampliación de cuadros, protecciones e iluminación LED.", ES_FEE, 60],
  ["solar", "Paneles solares fotovoltaicos", "Estudio de autoconsumo para reducir tu factura.", ES_FEE, 60],
  ["boletin", "Boletines y eficiencia energética", "Certificados de instalación para altas y cambios de potencia.", ES_FEE, 60],
] as const;

const services = (SITE_ID === "es" ? SERVICES_ES : SERVICES_BR).map(([code, name, description, price_label, duration_minutes], i) => ({
  id: `demo-${code}`, code, name, description, price_label, duration_minutes, sort: i, active: true,
}));
const tz = SITE_ID === "es" ? "Europe/Madrid" : "America/Sao_Paulo";
const offsetH = SITE_ID === "es" ? -1 : 3; // horas a somar ao horário local para chegar em UTC (inverno de Madri / Brasília)
const hours: Record<number, [number, number] | undefined> =
  SITE_ID === "es" ? { 1: [8, 19], 2: [8, 19], 3: [8, 19], 4: [8, 19], 5: [8, 19] } : { 1: [8, 18], 2: [8, 18], 3: [8, 18], 4: [8, 18], 5: [8, 18], 6: [8, 13] };
const taken: { start: number; busy: number }[] = [];

function slots(serviceId: string, from: string, to: string) {
  const svc = services.find((s) => s.id === serviceId);
  if (!svc) return [];
  const out: { starts_at: string; ends_at: string }[] = [];
  const earliest = Date.now() + 12 * 3600e3;
  for (let d = new Date(`${from}T00:00:00Z`); d <= new Date(`${to}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
    const dow = d.getUTCDay() || 7;
    const w = hours[dow];
    if (!w) continue;
    for (let m = w[0] * 60; m + svc.duration_minutes <= w[1] * 60; m += SITE_ID === "es" ? 60 : 30) {
      const start = d.getTime() + (m / 60 + offsetH) * 3600e3;
      const end = start + svc.duration_minutes * 60e3;
      const busy = end + 30 * 60e3;
      // Alguns horários de exemplo já ocupados, para mostrar que a agenda esconde o que está tomado.
      const fakeTaken = (d.getUTCDate() + m) % 7 === 0;
      if (start < earliest || fakeTaken || taken.some((t) => start < t.busy && t.start < busy)) continue;
      out.push({ starts_at: new Date(start).toISOString(), ends_at: new Date(end).toISOString() });
    }
  }
  return out;
}

function query(table: string) {
  const rows: Row[] = table === "services" ? services : [];
  const api = {
    select: () => api, eq: () => api, gte: () => api, order: () => api, limit: () => api, in: () => api,
    single: () => Promise.resolve({ data: rows[0] ?? null, error: null }),
    then: (cb: (r: { data: Row[]; error: null }) => unknown) => Promise.resolve(cb({ data: rows, error: null })),
  };
  return api;
}

export const demoClient = {
  rpc: async (fn: string, args: Record<string, string>) => {
    await new Promise((r) => setTimeout(r, 250));
    if (fn === "site_public")
      return { data: { id: SITE_ID, name: SITE_ID === "es" ? "Rocca Energía" : "Rocca Reparos", timezone: tz, opens_on: SITE_ID === "br" ? "2027-01-18" : null, whatsapp: null, accepting: true, max_days_ahead: 60 }, error: null };
    if (fn === "available_slots") return { data: slots(args.p_service, args.p_from, args.p_to), error: null };
    if (fn === "book_slot") {
      const svc = services.find((s) => s.id === args.p_service)!;
      const start = new Date(args.p_starts_at).getTime();
      const end = start + svc.duration_minutes * 60e3;
      if (taken.some((t) => start < t.busy && t.start < end + 30 * 60e3)) return { data: { ok: false, error: "ocupado" }, error: null };
      taken.push({ start, busy: end + 30 * 60e3 });
      return { data: { ok: true, code: Math.random().toString(36).slice(2, 8).toUpperCase(), starts_at: args.p_starts_at, ends_at: new Date(end).toISOString(), service: svc.name }, error: null };
    }
    if (fn === "is_admin") return { data: false, error: null };
    return { data: null, error: null };
  },
  from: query,
  functions: {
    invoke: async (_name: string, opts: { body: { mode: string; messages: { role: string; content: string }[] } }) => {
      await new Promise((r) => setTimeout(r, 500));
      const last = opts.body.messages.filter((m) => m.role === "user").map((m) => m.content).join(" ");
      if (opts.body.mode === "resumo") return { data: { summary: last.slice(0, 400) }, error: null };
      const reply = SITE_ID === "es"
        ? "Esto es una demostración: cuando la web esté conectada, aquí responderá el asistente con IA, con consejos de seguridad y el servicio que encaja. Ya puedes pulsar \"Usar en mi visita\" para probar el resumen."
        : "Isto é uma demonstração: quando o site estiver ligado, aqui o assistente com IA responde de verdade, com dicas de segurança e o serviço que combina. Já dá para tocar em \"Usar no agendamento\" e ver o resumo indo para o pedido.";
      return { data: { reply }, error: null };
    },
  },
  auth: {
    getSession: async () => ({ data: { session: null } }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    signInWithOtp: async () => ({ error: new Error("demo") }),
    signOut: async () => ({ error: null }),
  },
};
