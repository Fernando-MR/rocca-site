import { describe, expect, it } from "vitest";
import { addDays, dayKey, formatTime, googleCalendarLink, groupByDay, whatsappLink } from "@/lib/time";

describe("datas no fuso do site", () => {
  it("usa o dia de Brasília mesmo quando em UTC já é outro dia", () => {
    expect(dayKey("2027-01-19T01:30:00Z", "America/Sao_Paulo")).toBe("2027-01-18");
    expect(formatTime("2027-01-18T12:00:00Z", "America/Sao_Paulo", "pt-BR")).toBe("09:00");
  });
  it("agrupa horários por dia", () => {
    const g = groupByDay(
      [{ starts_at: "2027-01-18T11:00:00Z" }, { starts_at: "2027-01-18T20:00:00Z" }, { starts_at: "2027-01-19T11:00:00Z" }],
      "America/Sao_Paulo",
    );
    expect([...g.keys()]).toEqual(["2027-01-18", "2027-01-19"]);
    expect(g.get("2027-01-18")).toHaveLength(2);
  });
  it("soma dias atravessando o mês", () => {
    expect(addDays("2027-01-31", 1)).toBe("2027-02-01");
  });
  it("monta links de WhatsApp e Google Agenda", () => {
    expect(whatsappLink("+55 (41) 99999-0000", "oi")).toBe("https://wa.me/5541999990000?text=oi");
    expect(googleCalendarLink({ title: "x", startIso: "2027-01-18T12:00:00Z", endIso: "2027-01-18T13:00:00Z", details: "", location: "" }))
      .toContain("dates=20270118T120000Z%2F20270118T130000Z");
  });
});
