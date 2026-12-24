import { afterEach, describe, expect, it, vi, beforeEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
afterEach(cleanup);

const rpc = vi.fn();
vi.mock("@/lib/supabase", () => ({
  backendReady: true,
  SUPABASE_URL: "https://x.supabase.co",
  supabase: { rpc: (...a: unknown[]) => rpc(...a) },
}));

import { Booking } from "@/components/Booking";

const site = { id: "br", name: "Rocca Reparos", timezone: "America/Sao_Paulo", opens_on: null, whatsapp: "5541999990000", accepting: true, max_days_ahead: 60 };
const services = [{ id: "s1", code: "hora", name: "Pequenos reparos (por hora)", description: "", price_label: "R$ 90 por hora", duration_minutes: 60, sort: 1, active: true }];
const slots = [
  { starts_at: "2030-03-04T11:00:00Z", ends_at: "2030-03-04T12:00:00Z" },
  { starts_at: "2030-03-04T12:00:00Z", ends_at: "2030-03-04T13:00:00Z" },
];

describe("agendamento", () => {
  beforeEach(() => rpc.mockReset());

  it("mostra horários livres, envia o pedido e trata horário ocupado", async () => {
    rpc.mockImplementation((fn: string) => {
      if (fn === "available_slots") return Promise.resolve({ data: slots, error: null });
      return Promise.resolve({ data: { ok: false, error: "ocupado" }, error: null });
    });
    render(<Booking site={site} services={services} serviceId="s1" onServiceChange={() => {}} prefill="Chuveiro não esquenta" />);

    const day = await screen.findByRole("button", { name: /04\/03/ });
    fireEvent.click(day);
    fireEvent.click(screen.getByRole("button", { name: "08:00" }));

    expect((screen.getByLabelText(/O que precisa/) as HTMLTextAreaElement).value).toBe("Chuveiro não esquenta");
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Maria" } });
    fireEvent.change(screen.getByLabelText("WhatsApp"), { target: { value: "41999990000" } });
    fireEvent.change(screen.getByLabelText(/Endereço/), { target: { value: "Rua A, 1" } });

    fireEvent.click(screen.getByRole("button", { name: "Pedir este horário" }));
    expect((await screen.findByRole("alert")).textContent).toContain("concorda");

    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Pedir este horário" }));
    await waitFor(() => expect(rpc).toHaveBeenCalledWith("book_slot", expect.objectContaining({ p_starts_at: slots[0].starts_at, p_name: "Maria" })));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("acabou de ser ocupado"));
  });

  it("confirma o pedido com código e botão de WhatsApp", async () => {
    rpc.mockImplementation((fn: string) => {
      if (fn === "available_slots") return Promise.resolve({ data: slots, error: null });
      return Promise.resolve({ data: { ok: true, code: "AB12CD", starts_at: slots[1].starts_at, ends_at: slots[1].ends_at, service: "Pequenos reparos (por hora)" }, error: null });
    });
    render(<Booking site={site} services={services} serviceId="s1" onServiceChange={() => {}} prefill="" />);
    fireEvent.click(await screen.findByRole("button", { name: /04\/03/ }));
    fireEvent.click(screen.getByRole("button", { name: "09:00" }));
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Maria" } });
    fireEvent.change(screen.getByLabelText("WhatsApp"), { target: { value: "41999990000" } });
    fireEvent.change(screen.getByLabelText(/Endereço/), { target: { value: "Rua A, 1" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Pedir este horário" }));
    expect(await screen.findByText("AB12CD")).toBeTruthy();
    const wa = screen.getByRole("link", { name: /Avisar o Fernando/ }) as HTMLAnchorElement;
    expect(wa.href).toContain("wa.me/5541999990000");
    expect(decodeURIComponent(wa.href)).toContain("Código AB12CD");
  });

  it("Outro serviço pede a descrição antes de enviar", async () => {
    rpc.mockImplementation((fn: string) => {
      if (fn === "available_slots") return Promise.resolve({ data: slots, error: null });
      return Promise.resolve({ data: { ok: false, error: "ocupado" }, error: null });
    });
    const outro = [{ id: "s9", code: "outro", name: "Outro serviço (descrever)", description: "", price_label: "Valor estimado", duration_minutes: 60, sort: 998, active: true }];
    render(<Booking site={site} services={outro} serviceId="s9" onServiceChange={() => {}} prefill="" />);
    expect(screen.getByText("Outro serviço (descrever)").tagName).toBe("P");
    expect(screen.getByLabelText(/Descreva o serviço/)).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: /04\/03/ }));
    fireEvent.click(screen.getByRole("button", { name: "08:00" }));
    expect(screen.queryByLabelText(/O que precisa/)).toBeNull();
    fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Maria" } });
    fireEvent.change(screen.getByLabelText("WhatsApp"), { target: { value: "41999990000" } });
    fireEvent.change(screen.getByLabelText(/Endereço/), { target: { value: "Rua A, 1" } });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Pedir este horário" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Descreva o serviço");
    expect(rpc).not.toHaveBeenCalledWith("book_slot", expect.anything());
  });

  it("lista os serviços com o nome em negrito quando nenhum foi escolhido", () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const pick = vi.fn();
    render(<Booking site={site} services={services} serviceId={null} onServiceChange={pick} prefill="" />);
    const opt = screen.getByRole("radio", { name: /Pequenos reparos/ });
    fireEvent.click(opt);
    expect(pick).toHaveBeenCalledWith("s1");
  });
});
