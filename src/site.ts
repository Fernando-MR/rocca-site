// Textos de cada site. O build escolhe um com VITE_SITE ("br" ou "es").
// Preços, serviços e horários de trabalho ficam no banco (tabelas services e work_hours).

export type SiteId = "br" | "es";

export type SiteText = {
  id: SiteId;
  locale: string;
  currencyNote: string;
  brand: { first: string; second: string };
  owner: string;
  area: string;
  hero: { title: string; highlight: string; subtitle: string; ctaBook: string; ctaChat: string; badges: string[]; photoCaption: string };
  nav: { services: string; assistant: string; book: string };
  servicesSection: { eyebrow: string; title: string; intro: string };
  gallery: { eyebrow: string; title: string; intro: string; aboutTitle: string; about: string; items: { file: string; caption: string }[] };
  priceTable?: { title: string; rows: [string, string][]; notes: string[] };
  offer?: string;
  // Aviso de pagamento, mostrado no topo, nos serviços e no formulário.
  payment?: { title: string; text: string };
  // Promoção da visita técnica. "{visita}" nos textos e "Visita técnica R$ 90" nos serviços do banco viram o preço riscado.
  visitPromo?: { label: string; old: string; now: string };
  // Atendimento de emergência: botão que abre o WhatsApp com a mensagem pronta.
  urgent?: { title: string; text: string; button: string; short: string; message: string };
  // Aviso de que os valores do site são estimativas.
  estimateNote?: string;
  assistant: {
    eyebrow: string;
    title: string;
    intro: string;
    storageNote: string;
    name: string;
    tagline: string;
    greeting: string;
    suggestions: string[];
    placeholder: string;
    send: string;
    disclaimer: string;
    useInBooking: string;
    bookService: (service: string) => string;
    preparing: string;
    unavailable: string;
    error: string;
  };
  booking: {
    eyebrow: string;
    title: string;
    intro: string;
    stepService: string;
    stepDay: string;
    stepTime: string;
    stepData: string;
    noSlots: string;
    loading: string;
    closed: string;
    opensOn: (date: string) => string;
    name: string;
    phone: string;
    phonePlaceholder: string;
    address: string;
    addressPlaceholder: string;
    details: string;
    detailsPlaceholder: string;
    feeTitle?: string;
    feeText: string;
    accept: string;
    submit: string;
    sending: string;
    change: string;
    errors: Record<"ocupado" | "dados" | "limite" | "fechado" | "servico" | "rede" | "aceite" | "descricao", string>;
    changeService: string;
    otherLabel: string;
    otherPlaceholder: string;
    done: {
      title: string;
      text: (when: string) => string;
      code: string;
      whatsapp: string;
      whatsappMessage: (p: { code: string; when: string; service: string; name: string }) => string;
      calendar: string;
      another: string;
    };
  };
  privacy: { link: string; title: string; paragraphs: string[] };
  footer: string;
  emergency: string;
};

const br: SiteText = {
  id: "br",
  locale: "pt-BR",
  currencyNote: "Mão de obra. Material à parte.",
  payment: {
    title: "Pagamento só presencial.",
    text: "Você paga pessoalmente, no local do atendimento. O site não cobra nada e eu não peço pagamento antecipado.",
  },
  // Para encerrar a promoção, apague visitPromo: os textos voltam a mostrar só R$ 90.
  visitPromo: { label: "Promoção de Ano Novo", old: "R$ 120", now: "R$ 90" },
  urgent: {
    title: "Emergência?",
    text: "Chame direto no WhatsApp que eu vejo o mais rápido possível. Urgência tem acréscimo de 50%. Com fumaça, faísca ou cheiro de queimado, desligue o disjuntor geral se for seguro e ligue 193.",
    button: "Emergência no WhatsApp",
    short: "Emergência",
    message: "Olá, Fernando! Preciso de um atendimento de emergência. O problema é: ",
  },
  estimateNote: "Os valores do site são estimativas e podem mudar conforme as condições encontradas no local. Qualquer mudança é combinada com você antes de começar o serviço.",
  brand: { first: "ROCCA", second: "REPAROS" },
  owner: "Fernando",
  area: "Piraquara, Pinhais, Curitiba, São José dos Pinhais e Colombo",
  hero: {
    title: "Eletricista, reparos e manutenção",
    highlight: "com hora marcada",
    subtitle:
      "Elétrica, painéis solares, ar-condicionado, pintura, jardinagem, lavagem e pequenas obras. Valores estimados, sempre combinados antes, e garantia de 90 dias na mão de obra.",
    ctaBook: "Agendar horário",
    ctaChat: "Descrever meu problema",
    badges: ["Formação em elétrica e padrão Copel", "Valores estimados, combinados antes", "Garantia de 90 dias", "Atendimento com hora marcada"],
    photoCaption: "Segurança em primeiro lugar",
  },
  nav: { services: "Serviços", assistant: "Assistente", book: "Agendar" },
  servicesSection: {
    eyebrow: "Serviços",
    title: "O que eu faço na sua casa",
    intro: "Escolha um serviço para ver os horários livres. Nos serviços maiores, começo com uma visita técnica de {visita}, que já inclui uma vistoria de segurança, e o valor é descontado se você fechar o serviço. Material à parte: você compra, ou eu compro e cobro pela nota da loja.",
  },
  gallery: {
    eyebrow: "Trabalhos",
    title: "Alguns serviços que eu fiz",
    intro: "Elétrica, painéis solares e iluminação, do jeito que ficou na casa do cliente.",
    aboutTitle: "Quem vai na sua casa",
    about: "Sou o Fernando, da Rocca, com formação em elétrica residencial, predial e comercial e em padrão Copel. Quem agenda pelo site fala comigo e é atendido por mim, com hora marcada e qualquer mudança de valor combinada antes.",
    items: [
      { file: "paineis-solares-1", caption: "Painéis solares no telhado" },
      { file: "inversor-solar", caption: "Inversor solar com proteção e eletrodutos" },
      { file: "quadro-disjuntores", caption: "Disjuntores no quadro" },
      { file: "iluminacao-jardim", caption: "Iluminação de muro e jardim" },
      { file: "paineis-solares-2", caption: "Sistema solar em telhado cerâmico" },
      { file: "arandelas-fachada", caption: "Arandelas na área externa" },
      { file: "torneira-eletrica", caption: "Torneira elétrica instalada" },
      { file: "tomada-industrial", caption: "Tomada industrial" },
    ],
  },
  priceTable: {
    title: "Tabela de mão de obra",
    rows: [
      ["Tomada ou interruptor", "R$ 50 o primeiro, R$ 25 cada adicional"],
      ["Luminária ou plafon", "R$ 70"],
      ["Chuveiro elétrico (ponto pronto)", "R$ 150"],
      ["Troca de resistência de chuveiro", "R$ 60"],
      ["Ventilador de teto", "R$ 160"],
      ["Troca de disjuntor", "R$ 70"],
      ["Suporte de TV até 55\"", "R$ 150"],
      ["Prateleira ou nicho", "R$ 70 a primeira, R$ 35 cada adicional"],
      ["Cortina, persiana ou varão", "R$ 80"],
      ["Varal de teto", "R$ 150"],
      ["Fechadura", "R$ 80"],
      ["Torneira, sifão ou filtro", "R$ 70 a 80"],
      ["Revisão elétrica até 70 m²", "R$ 250"],
      ["Limpeza de painéis solares", "R$ 20 por placa, mínimo R$ 180"],
      ["Revisão de sistema solar até 20 placas", "R$ 280"],
      ["Jardinagem (até 2 horas)", "R$ 150"],
      ["Lavagem externa", "R$ 8 por m², mínimo R$ 180"],
      ["Visita técnica com vistoria de segurança (ar-condicionado, carregador, cerca elétrica, pintura, demolição, quebra de piso e telhado)", "{visita}, descontado se fechar o serviço"],
      ["Diária (8 horas)", "R$ 450"],
    ],
    notes: [
      "Os valores são estimativas e podem mudar conforme as condições encontradas no local. Qualquer mudança é combinada com você antes de começar o serviço.",
      "Hora técnica: R$ 90, mínimo de 1 hora.",
      "Deslocamento grátis em Piraquara e Pinhais. R$ 20 a 30 para Curitiba, São José dos Pinhais e Colombo.",
      "Urgência no mesmo dia, fim de semana ou à noite: +50%, só pelo WhatsApp.",
    ],
  },
  assistant: {
    eyebrow: "Assistente",
    title: "O que está acontecendo aí?",
    intro:
      "Conte com suas palavras. O assistente dá dicas de segurança, diz o serviço mais provável e prepara um resumo para o seu agendamento.",
    storageNote: "A conversa fica guardada por 24 horas só no seu navegador.",
    name: "Assistente Rocca",
    tagline: "Orientação inicial · não substitui a visita",
    greeting: "Oi! Me conta o que está acontecendo que eu te ajudo a escolher o serviço e já preparo o seu pedido.",
    suggestions: [
      "O chuveiro parou de esquentar",
      "O disjuntor desarma sozinho",
      "Quero limpar meus painéis solares",
      "Tenho uma lista de pequenos reparos",
    ],
    placeholder: "Descreva o problema...",
    send: "Enviar",
    disclaimer: "Orientação preliminar. Com cheiro de queimado, fumaça ou faísca, desligue o disjuntor geral se for seguro e ligue 193.",
    useInBooking: "Usar no agendamento",
    bookService: (service) => `Agendar: ${service}`,
    preparing: "Preparando o resumo...",
    unavailable: "O assistente está fora do ar agora. Você pode agendar direto abaixo ou chamar no WhatsApp.",
    error: "Não consegui responder agora. Tente de novo em instantes.",
  },
  booking: {
    eyebrow: "Agendamento",
    title: "Escolha o serviço e um horário livre",
    intro: "A agenda mostra só horários livres. Depois do pedido, eu confirmo pelo WhatsApp.",
    stepService: "1. Serviço",
    stepDay: "2. Dia",
    stepTime: "3. Horário",
    stepData: "4. Seus dados",
    noSlots: "Sem horários livres nesses dias. Chame no WhatsApp que eu tento encaixar.",
    loading: "Buscando horários livres...",
    closed: "A agenda online está fechada no momento. Chame no WhatsApp.",
    opensOn: (d) => `Agenda aberta a partir de ${d}.`,
    name: "Nome",
    phone: "WhatsApp",
    phonePlaceholder: "(41) 99999-9999",
    address: "Endereço ou bairro e cidade",
    addressPlaceholder: "Ex.: Rua das Flores, 100, Centro, Piraquara",
    details: "O que precisa ser feito (opcional)",
    detailsPlaceholder: "Ex.: trocar 3 tomadas e instalar uma luminária na sala",
    feeTitle: "Pagamento só presencial, no local do atendimento. O site não cobra nada.",
    feeText:
      "Os valores do site são estimativas e podem mudar conforme as condições encontradas no local. Qualquer mudança é combinada com você antes de começar o serviço. Material à parte. Deslocamento grátis em Piraquara e Pinhais, R$ 20 a 30 para Curitiba, São José dos Pinhais e Colombo.",
    accept: "Li e concordo com as condições acima.",
    submit: "Pedir este horário",
    sending: "Enviando...",
    change: "Trocar",
    errors: {
      ocupado: "Esse horário acabou de ser ocupado. Escolha outro, por favor.",
      dados: "Confira nome, WhatsApp e endereço.",
      limite: "Você já tem 3 pedidos em aberto. Chame no WhatsApp para mudar algum.",
      fechado: "A agenda online está fechada no momento.",
      servico: "Escolha um serviço.",
      rede: "Não consegui enviar. Verifique a internet e tente de novo.",
      aceite: "Marque que concorda com as condições.",
      descricao: "Descreva o serviço que você precisa.",
    },
    changeService: "Trocar serviço",
    otherLabel: "Descreva o serviço que você precisa",
    otherPlaceholder: "Ex.: instalar uma campainha e trocar o portão eletrônico de lugar",
    done: {
      title: "Pedido recebido!",
      text: (when) => `Seu horário ficou reservado para ${when}. Eu confirmo pelo WhatsApp.`,
      code: "Código do pedido",
      whatsapp: "Avisar o Fernando no WhatsApp",
      whatsappMessage: ({ code, when, service, name }) =>
        `Oi, Fernando! Sou ${name} e acabei de agendar pelo site: ${service}, ${when}. Código ${code}.`,
      calendar: "Adicionar à minha agenda",
      another: "Fazer outro pedido",
    },
  },
  privacy: {
    link: "Privacidade",
    title: "Como uso os seus dados",
    paragraphs: [
      "Uso o seu nome, WhatsApp, endereço e a descrição do serviço só para confirmar e fazer o atendimento. Não vendo nem passo esses dados para ninguém.",
      "O assistente usa o Google Gemini para responder. Não escreva no chat dados pessoais como CPF ou senhas. A conversa fica guardada por 24 horas só no seu navegador.",
      "Para pedir a correção ou a exclusão dos seus dados, chame no WhatsApp.",
    ],
  },
  footer: "Rocca Reparos · Fernando · Piraquara, PR",
  emergency: "193",
};

const es: SiteText = {
  id: "es",
  locale: "es-ES",
  currencyNote: "",
  brand: { first: "ROCCA", second: "ENERGÍA" },
  owner: "Fernando",
  area: "Zaragoza y toda Aragón",
  hero: {
    title: "El Electricista",
    highlight: "Aragonés",
    subtitle:
      "Soluciones eléctricas seguras para hogares y pequeños comercios: averías urgentes, cuadros, iluminación, placas solares y boletines.",
    ctaBook: "Pedir visita técnica",
    ctaChat: "Describir mi avería",
    badges: ["Trabajo certificado", "Presupuesto claro", "Atención cercana"],
    photoCaption: "Seguridad ante todo",
  },
  nav: { services: "Servicios", assistant: "Asistente", book: "Pedir visita" },
  servicesSection: {
    eyebrow: "Servicios",
    title: "Lo que hacemos por tu casa o negocio",
    intro: "Elige un servicio para ver los huecos libres.",
  },
  gallery: {
    eyebrow: "Trabajos",
    title: "Algunos trabajos hechos",
    intro: "Electricidad, placas solares e iluminación, tal como quedaron en casa del cliente.",
    aboutTitle: "Quién va a tu casa",
    about: "Soy Fernando, de Rocca. Quien pide visita por la web habla conmigo y le atiendo yo.",
    items: [
      { file: "paineis-solares-1", caption: "Placas solares en tejado" },
      { file: "inversor-solar", caption: "Inversor solar con protecciones" },
      { file: "quadro-disjuntores", caption: "Magnetotérmicos en el cuadro" },
      { file: "iluminacao-jardim", caption: "Iluminación de muro y jardín" },
      { file: "paineis-solares-2", caption: "Instalación solar en tejado" },
      { file: "arandelas-fachada", caption: "Apliques de exterior" },
      { file: "torneira-eletrica", caption: "Grifo eléctrico instalado" },
      { file: "tomada-industrial", caption: "Toma industrial" },
    ],
  },
  assistant: {
    eyebrow: "Asistente de averías",
    title: "¿Qué le pasa a tu instalación?",
    intro:
      "Explícalo con tus palabras. El asistente te dará consejos de seguridad, te dirá la causa más probable y preparará el resumen técnico para tu visita.",
    storageNote: "La conversación se guarda 24 horas en tu navegador.",
    name: "Asistente Rocca",
    tagline: "Triaje de averías · orientativo",
    greeting: "Cuéntame qué está pasando y te doy consejos de seguridad, la causa probable y, si quieres, preparo tu visita.",
    suggestions: [
      "Se ha ido la luz en parte de la casa",
      "El diferencial salta y no sube",
      "Unos enchufes no tienen corriente",
      "Me interesan las placas solares",
    ],
    placeholder: "Describe tu problema eléctrico...",
    send: "Enviar",
    disclaimer: "Orientación preliminar. Ante humo, chispas o peligro, corta el general si es seguro y llama al 112.",
    useInBooking: "Usar en mi visita",
    bookService: (service) => `Pedir: ${service}`,
    preparing: "Preparando el resumen...",
    unavailable: "El asistente no está disponible ahora. Puedes pedir tu visita abajo o escribir por WhatsApp.",
    error: "No he podido responder. Inténtalo de nuevo en un momento.",
  },
  booking: {
    eyebrow: "Visita técnica",
    title: "Consulta disponibilidad y pide tu visita",
    intro: "Solo se muestran huecos libres. Te confirmamos por teléfono o WhatsApp.",
    stepService: "1. Servicio",
    stepDay: "2. Día",
    stepTime: "3. Hora",
    stepData: "4. Tus datos",
    noSlots: "No hay huecos libres esos días. Escríbenos por WhatsApp.",
    loading: "Buscando huecos libres...",
    closed: "La agenda online está cerrada por ahora. Escríbenos por WhatsApp.",
    opensOn: (d) => `Agenda abierta a partir del ${d}.`,
    name: "Nombre",
    phone: "Teléfono / WhatsApp",
    phonePlaceholder: "+34 600 000 000",
    address: "Dirección o barrio (Zaragoza y alrededores)",
    addressPlaceholder: "Ej.: Delicias, calle...",
    details: "Describe el problema (opcional)",
    detailsPlaceholder: "Ej.: el diferencial salta al encender el horno",
    feeTitle: "Tarifa de desplazamiento y diagnóstico: 50 €.",
    feeText: "Este importe se descuenta del presupuesto final si aceptas el trabajo.",
    accept: "He leído y acepto la tarifa de 50 € por desplazamiento y diagnóstico técnico.",
    submit: "Solicitar visita técnica",
    sending: "Enviando...",
    change: "Cambiar",
    errors: {
      ocupado: "Ese hueco se acaba de ocupar. Elige otro, por favor.",
      dados: "Revisa nombre, teléfono y dirección.",
      limite: "Ya tienes 3 visitas pendientes. Escríbenos por WhatsApp para cambiar alguna.",
      fechado: "La agenda online está cerrada por ahora.",
      servico: "Elige un servicio.",
      rede: "No se ha podido enviar. Revisa la conexión e inténtalo de nuevo.",
      aceite: "Marca que aceptas la tarifa.",
      descricao: "Describe el trabajo que necesitas.",
    },
    changeService: "Cambiar servicio",
    otherLabel: "Describe el trabajo que necesitas",
    otherPlaceholder: "Ej.: cambiar un enchufe de sitio y poner un timbre",
    done: {
      title: "¡Solicitud recibida!",
      text: (when) => `Tu hueco queda reservado para el ${when}. Te confirmamos por WhatsApp.`,
      code: "Código de la visita",
      whatsapp: "Avisar por WhatsApp",
      whatsappMessage: ({ code, when, service, name }) =>
        `Hola, soy ${name}. Acabo de pedir una visita en la web: ${service}, ${when}. Código ${code}.`,
      calendar: "Añadir a mi calendario",
      another: "Pedir otra visita",
    },
  },
  privacy: {
    link: "Privacidad",
    title: "Cómo usamos tus datos",
    paragraphs: [
      "Usamos tu nombre, teléfono, dirección y la descripción del problema solo para confirmar y realizar la visita. No los vendemos ni los cedemos a terceros.",
      "El asistente usa Google Gemini para responder. No escribas en el chat datos como tu DNI o contraseñas. La conversación se guarda 24 horas solo en tu navegador.",
      "Para corregir o borrar tus datos, escríbenos por WhatsApp.",
    ],
  },
  footer: "© Rocca Energía · El Electricista Aragonés · Zaragoza",
  emergency: "112",
};

export const SITES: Record<SiteId, SiteText> = { br, es };
export const SITE_ID: SiteId = import.meta.env.VITE_SITE === "es" ? "es" : "br";
export const T: SiteText = SITES[SITE_ID];
