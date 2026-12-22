import { describe, expect, it } from "vitest";
import { cleanMessages, dayLabel, plainText, systemPrompt, toGemini } from "../../supabase/functions/_shared/prompt";

describe("assistente: validação", () => {
  it("aceita conversa que termina com o cliente e corta textos longos", () => {
    const out = cleanMessages([{ role: "user", content: "a".repeat(2000) }]);
    expect(out?.[0].content.length).toBe(800);
  });
  it("recusa conversa vazia, papel estranho ou que termina com o assistente", () => {
    expect(cleanMessages([])).toBeNull();
    expect(cleanMessages([{ role: "system", content: "x" }])).toBeNull();
    expect(cleanMessages([{ role: "user", content: "oi" }, { role: "assistant", content: "olá" }])).toBeNull();
  });
  it("guarda só as últimas 12 mensagens", () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: `m${i}` }));
    many.push({ role: "user", content: "fim" });
    expect(cleanMessages(many)).toHaveLength(12);
  });
  it("converte para o formato do Gemini", () => {
    expect(toGemini([{ role: "assistant", content: "x" }])[0].role).toBe("model");
  });
});

describe("assistente: instruções", () => {
  const services = [{ name: "Chuveiro elétrico", description: "Instalação", price_label: "R$ 150" }];
  it("Brasil fala português, lista preços e dá o número dos bombeiros", () => {
    const p = systemPrompt({ id: "br", name: "Rocca Reparos" }, services, "chat");
    expect(p).toContain("português do Brasil");
    expect(p).toContain("Chuveiro elétrico");
    expect(p).toContain("193");
  });
  it("Zaragoza fala espanhol e cita a taxa de 50 €", () => {
    const p = systemPrompt({ id: "es", name: "Rocca Energía" }, services, "chat");
    expect(p).toContain("español");
    expect(p).toContain("50 €");
    expect(p).toContain("112");
  });
});

describe("plainText", () => {
  it("tira negrito e itálico em markdown", () => {
    expect(plainText("Para sua segurança, **não mexa na fiação** e veja a seção __Agendamento__.")).toBe(
      "Para sua segurança, não mexa na fiação e veja a seção Agendamento.",
    );
    expect(plainText("Desligue o *disjuntor* antes.")).toBe("Desligue o disjuntor antes.");
    expect(plainText("Custa R$ 20 * 3 placas")).toBe("Custa R$ 20 * 3 placas");
  });
});

describe("data de abertura no assistente", () => {
  it("diz a partir de quando atende", () => {
    expect(dayLabel("2027-01-16", "pt")).toBe("16 de janeiro de 2027");
    const p = systemPrompt({ id: "br", name: "Rocca Reparos", opens_on: "2027-01-16" }, [], "chat");
    expect(p).toContain("a partir de 16 de janeiro de 2027");
    expect(p).toContain("sábado das 8h às 13h");
  });
});

describe("promoção e pagamento", () => {
  it("o prompt BR fala da promoção e do pagamento presencial", () => {
    const p = systemPrompt({ id: "br", name: "Rocca Reparos", opens_on: "2027-01-16" }, [], "chat");
    expect(p).toContain("de R$ 120 por R$ 90");
    expect(p).toContain("só presencial");
  });
});
