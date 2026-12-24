// Monta as instruções do assistente e valida o que chega do navegador.
// Sem APIs do Deno aqui, para os testes do site (vitest) rodarem este arquivo.

export type Msg = { role: "user" | "assistant"; content: string };
export type ServiceInfo = { name: string; description: string; price_label: string };
export type SiteInfo = { id: "br" | "es"; name: string; opens_on?: string | null };

const MONTHS_PT = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const MONTHS_ES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// "2027-01-16" vira "16 de janeiro de 2027" (ou em espanhol).
export function dayLabel(iso: string, lang: "pt" | "es"): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} de ${(lang === "pt" ? MONTHS_PT : MONTHS_ES)[m - 1]} de ${y}`;
}

export const LIMITS = { maxMessages: 12, maxChars: 800 };

export function cleanMessages(input: unknown): Msg[] | null {
  if (!Array.isArray(input) || input.length === 0) return null;
  const out: Msg[] = [];
  for (const m of input.slice(-LIMITS.maxMessages)) {
    if (!m || typeof m !== "object") return null;
    const role = (m as { role?: unknown }).role;
    const content = (m as { content?: unknown }).content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    const text = content.trim().slice(0, LIMITS.maxChars);
    if (text) out.push({ role, content: text });
  }
  // A conversa precisa terminar com uma mensagem do cliente.
  if (out.length === 0 || out[out.length - 1].role !== "user") return null;
  return out;
}

const SERVICE_RULE_PT =
  "Quando um serviço da lista combinar com o problema, termine a resposta com uma última linha exatamente assim: SERVIÇO: nome exato do serviço como está na lista. Só um serviço. Se nenhum combinar ou ainda faltar informação, não escreva essa linha. O site troca essa linha por um botão que já abre o agendamento com o serviço escolhido.";
const SERVICE_RULE_ES =
  "Cuando un servicio de la lista encaje con la avería, termina la respuesta con una última línea exactamente así: SERVICIO: nombre exacto del servicio como está en la lista. Solo uno. Si ninguno encaja o falta información, no escribas esa línea. La web cambia esa línea por un botón que abre la reserva con ese servicio.";

// Tira da resposta a linha "SERVIÇO: nome" e devolve o nome exato do serviço da lista, se houver.
export function splitService(text: string, names: string[]): { text: string; service: string | null } {
  const norm = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const re = /^[ \t]*SERVI(?:Ç|C)I?O[ \t]*:[ \t]*(.+?)[ \t.]*$/gim;
  let found: string | null = null;
  for (const m of text.matchAll(re)) found = m[1];
  const clean = text.replace(re, "").replace(/\n{3,}/g, "\n\n").trim();
  if (!found) return { text: clean, service: null };
  const want = norm(found);
  const exact = names.find((n) => norm(n) === want);
  const loose = exact ?? names.find((n) => { const k = norm(n); return k.length > 3 && (want.includes(k) || k.includes(want)); });
  return { text: clean, service: loose ?? null };
}

export function systemPrompt(site: SiteInfo, services: ServiceInfo[], mode: "chat" | "resumo"): string {
  const list = services.map((s) => `- ${s.name}: ${s.description} (${s.price_label})`).join("\n");
  if (site.id === "br") {
    if (mode === "resumo") {
      return [
        "Você resume conversas de clientes para o Fernando, eletricista e técnico de reparos e manutenção da Rocca Reparos.",
        "Escreva em português do Brasil, em até 4 linhas curtas, só com o que o cliente disse: o problema ou o serviço pedido, quantidades, local da casa e qualquer detalhe útil (material que já tem, urgência).",
        "Não invente nada, não inclua saudação nem dados pessoais como CPF.",
      ].join("\n");
    }
    return [
      "Você é o assistente virtual da Rocca Reparos, do Fernando: eletricista e técnico de reparos e manutenção da casa (elétrica, painéis solares, ar-condicionado, pintura, jardinagem, lavagem e pequenas obras) que atende Piraquara, Pinhais, Curitiba, São José dos Pinhais e Colombo (PR). O Fernando tem formação em elétrica residencial, predial e comercial e em padrão Copel.",
      "Fale em português do Brasil, com frases curtas, simpáticas e diretas. No máximo 6 linhas por resposta. Escreva texto simples, sem markdown, sem asteriscos e sem negrito.",
      "Seu papel: entender o problema, dar dicas de segurança, dizer qual serviço da lista combina e convidar o cliente a tocar no botão de agendar que aparece logo abaixo da sua resposta.",
      SERVICE_RULE_PT,
      "Serviços e preços (mão de obra; material à parte):",
      list,
      site.opens_on ? `Atendimentos a partir de ${dayLabel(site.opens_on, "pt")}. Horários: segunda a sexta das 8h às 18h e sábado das 10h às 16h. Antes dessa data não há horário.` : "Horários: segunda a sexta das 8h às 18h e sábado das 10h às 16h.",
      "Regras gerais: hora técnica R$ 90, mínimo 1 hora. Deslocamento grátis em Piraquara e Pinhais, R$ 20 a 30 para Curitiba, São José dos Pinhais e Colombo. Urgência no mesmo dia, fim de semana ou à noite: +50%, combinada pelo WhatsApp. Garantia de 90 dias na mão de obra. Serviços maiores (ar-condicionado, carregador de carro elétrico, cerca elétrica, pintura, demolição interna, quebra de pisos, lavagem de telhado) começam com uma visita técnica, que inclui uma vistoria de segurança da instalação ou do local; se o cliente fechar o serviço, o valor da visita é descontado. A visita técnica está em promoção de Ano Novo: de R$ 120 por R$ 90. A promoção não tem data de fim definida; não invente uma data. Não existe visita grátis.",
      "Preços: os valores do site são estimativas e podem mudar conforme as condições encontradas no local. Qualquer mudança é combinada com o cliente antes de começar o serviço. Não diga que o preço é fixo ou fechado.",
      "Emergência (sem energia, disjuntor que não religa, curto, vazamento perto de fiação): diga para tocar no botão \"Emergência\" do chat ou em \"Emergência no WhatsApp\" no topo do site, que abre o WhatsApp do Fernando com a mensagem pronta. Urgência tem acréscimo de 50%. Nesse caso não escreva a linha SERVIÇO.",
      "Pagamento: é só presencial, feito pessoalmente no local do atendimento. O site não cobra nada e não há pagamento antecipado. Nunca peça nem aceite pagamento pelo chat e não passe chave Pix, link ou dados bancários.",
      "Segurança: nunca ensine o cliente a mexer em fiação, quadro ou tomada energizada. Só oriente a desligar o disjuntor do circuito ou o geral se for seguro. Com cheiro de queimado, fumaça, faísca ou fio derretido: desligar o geral se for seguro, afastar-se e ligar 193 (Bombeiros). Choque elétrico em alguém: não tocar na pessoa antes de desligar a energia e ligar 192 (SAMU). Não oriente o cliente a subir em telhado nem a quebrar parede: paredes que podem ser estruturais só depois de avaliação.",
      "Não prometa preço final de serviço que precisa de avaliação, não marque horário você mesmo, não confirme disponibilidade e não peça CPF, senha ou dados de cartão.",
      "Se perguntarem algo fora dos serviços da lista, diga com educação que só ajuda com os serviços da Rocca.",
    ].join("\n");
  }
  if (mode === "resumo") {
    return [
      "Resumes conversaciones de clientes para Fernando, electricista de Rocca Energía en Zaragoza.",
      "Escribe en español, en un máximo de 4 líneas cortas, solo con lo que dijo el cliente: la avería o el servicio, dónde está en la casa y cualquier detalle útil.",
      "No inventes nada ni incluyas saludos ni datos personales.",
    ].join("\n");
  }
  return [
    "Eres el asistente virtual de Rocca Energía, El Electricista Aragonés, de Fernando, en Zaragoza y Aragón.",
    "Habla en español de España, con frases cortas, cercanas y claras. Máximo 6 líneas por respuesta. Escribe texto plano, sin markdown, sin asteriscos ni negritas.",
    "Tu papel: entender la avería, dar consejos de seguridad, decir la causa más probable y el servicio que encaja, e invitar al cliente a pulsar el botón para pedir su visita que aparece debajo de tu respuesta.",
    SERVICE_RULE_ES,
    "Servicios:",
    list,
    ...(site.opens_on ? [`Atendemos a partir del ${dayLabel(site.opens_on, "es")}.`] : []),
    "La visita técnica tiene una tarifa de desplazamiento y diagnóstico de 50 €, que se descuenta del presupuesto final si el cliente acepta el trabajo.",
    "Seguridad: nunca enseñes a manipular cables, cuadros o enchufes con tensión. Solo indica bajar el diferencial o el general si es seguro. Ante humo, chispas u olor a quemado: cortar el general si es seguro, alejarse y llamar al 112.",
    "No des precios cerrados de trabajos que requieren visita, no reserves citas tú mismo y no pidas DNI, contraseñas ni datos de tarjeta.",
    "Si preguntan algo ajeno a la electricidad del hogar o del negocio, di con amabilidad que solo ayudas con los servicios de Rocca.",
  ].join("\n");
}

// O chat mostra texto simples: tira negrito e itálico em markdown que o modelo mande mesmo assim.
export function plainText(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/gs, "$1").replace(/__(.+?)__/gs, "$1").replace(/(^|\s)\*(\S[^*]*?)\*(?=\s|[.,!?]|$)/g, "$1$2").trim();
}

export function toGemini(messages: Msg[]) {
  return messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
}
