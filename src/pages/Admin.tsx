import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { SITE_ID, SITES, type SiteId } from "@/site";
import { backendReady, supabase, SUPABASE_URL, type Block, type Booking } from "@/lib/supabase";
import { addDays, dayKey, formatDayLong, formatTime, googleCalendarLink, todayKey, whatsappLink } from "@/lib/time";
import { Header } from "@/components/Header";

// Painel do Fernando: sempre em português.
const STATUS: Record<Booking["status"], { label: string; cls: string }> = {
  pendente: { label: "Pendente", cls: "bg-amber-100 text-amber-900" },
  confirmado: { label: "Confirmado", cls: "bg-emerald-100 text-emerald-900" },
  concluido: { label: "Concluído", cls: "bg-slate-200 text-slate-800" },
  cancelado: { label: "Cancelado", cls: "bg-red-100 text-red-900" },
};

type SiteRow = { id: SiteId; name: string; timezone: string; accepting: boolean; whatsapp: string | null; opens_on: string | null; buffer_minutes: number; min_notice_hours: number };

export function Admin() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    if (!backendReady) { setReady(true); return; }
    void supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setIsAdmin(null); return; }
    void supabase.rpc("is_admin").then(({ data }) => setIsAdmin(data === true));
  }, [session]);

  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-3xl font-bold text-marinho">Painel de pedidos</h1>
        {!backendReady ? (
          <p className="mt-4 text-cinza">O site ainda não está ligado ao banco de dados.</p>
        ) : !ready ? null : !session ? (
          <Login />
        ) : isAdmin === false ? (
          <div className="mt-6 space-y-3 text-cinza">
            <p>Esta conta ainda não é administradora. Para liberar, rode no Supabase (SQL Editor):</p>
            <pre className="overflow-x-auto rounded-xl bg-white p-3 text-xs">insert into public.admins (user_id) values ('{session.user.id}');</pre>
            <button className="btn-line" onClick={() => supabase.auth.signOut()}>Sair</button>
          </div>
        ) : isAdmin ? (
          <Panel email={session.user.email ?? ""} />
        ) : null}
      </main>
    </>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  async function go(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}painel`, shouldCreateUser: true },
    });
    if (error) setErr("Não consegui enviar o link. Confira o e-mail e tente de novo em alguns minutos.");
    else setSent(true);
  }
  return sent ? (
    <p className="mt-6 text-cinza">Mandei um link de acesso para {email}. Abra no mesmo aparelho.</p>
  ) : (
    <form onSubmit={go} className="mt-6 flex max-w-md flex-col gap-3">
      <label className="label" htmlFor="adm-email">Seu e-mail de administrador</label>
      <input id="adm-email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button className="btn-primary" type="submit">Receber link de acesso</button>
      {err && <p className="text-sm text-red-700">{err}</p>}
    </form>
  );
}

function Panel({ email }: { email: string }) {
  const [siteId, setSiteId] = useState<SiteId>(SITE_ID);
  const [site, setSite] = useState<SiteRow | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [token, setToken] = useState("");
  const [showPast, setShowPast] = useState(false);
  const [msg, setMsg] = useState("");
  const tz = site?.timezone ?? "America/Sao_Paulo";
  const locale = SITES[siteId].locale;

  const load = useCallback(async () => {
    const since = showPast ? addDays(todayKey(tz), -30) : todayKey(tz);
    const [s, b, k, t] = await Promise.all([
      supabase.from("sites").select("id, name, timezone, accepting, whatsapp, opens_on, buffer_minutes, min_notice_hours").eq("id", siteId).single(),
      supabase.from("bookings").select("*").eq("site_id", siteId).gte("starts_at", `${since}T00:00:00Z`).order("starts_at").limit(300),
      supabase.from("blocks").select("*").eq("site_id", siteId).gte("ends_at", new Date().toISOString()).order("starts_at"),
      supabase.from("site_secrets").select("ics_token").eq("site_id", siteId).single(),
    ]);
    setSite((s.data as SiteRow) ?? null);
    setBookings((b.data as Booking[]) ?? []);
    setBlocks((k.data as Block[]) ?? []);
    setToken((t.data as { ics_token: string } | null)?.ics_token ?? "");
  }, [siteId, showPast, tz]);

  useEffect(() => { void load(); }, [load]);

  async function setStatus(b: Booking, status: Booking["status"]) {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", b.id);
    setMsg(error ? (error.message.includes("bookings_no_overlap") ? "Esse horário já foi ocupado por outro pedido." : "Não consegui salvar.") : "");
    void load();
  }

  async function saveSite(patch: Partial<SiteRow>) {
    const { error } = await supabase.from("sites").update(patch).eq("id", siteId);
    setMsg(error ? "Não consegui salvar a configuração." : "Configuração salva.");
    void load();
  }

  const grouped = useMemo(() => {
    const m = new Map<string, Booking[]>();
    for (const b of bookings) {
      const k = dayKey(b.starts_at, tz);
      m.set(k, [...(m.get(k) ?? []), b]);
    }
    return [...m.entries()];
  }, [bookings, tz]);

  const pending = bookings.filter((b) => b.status === "pendente").length;
  const icsUrl = token ? `${SUPABASE_URL}/functions/v1/agenda?site=${siteId}&token=${token}` : "";

  return (
    <div className="mt-6 space-y-10">
      <div className="flex flex-wrap items-center gap-3 text-sm text-cinza">
        <span>Entrou como {email}</span>
        <select className="input w-auto" value={siteId} onChange={(e) => setSiteId(e.target.value as SiteId)} aria-label="Site">
          <option value="br">Brasil (Rocca Reparos)</option>
          <option value="es">Zaragoza (Rocca Energía)</option>
        </select>
        <button className="btn-line" onClick={() => supabase.auth.signOut()}>Sair</button>
      </div>
      {msg && <p role="status" className="rounded-xl bg-laranja/15 px-4 py-2 text-sm text-marinho">{msg}</p>}

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-2xl font-bold text-marinho">Pedidos {pending > 0 && <span className="text-laranja-escuro">· {pending} pendente{pending > 1 ? "s" : ""}</span>}</h2>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} /> Mostrar últimos 30 dias</label>
        </div>
        {grouped.length === 0 && <p className="mt-4 text-cinza">Nenhum pedido.</p>}
        <div className="mt-4 space-y-6">
          {grouped.map(([k, list]) => (
            <div key={k}>
              <h3 className="mb-2 font-semibold capitalize text-marinho">{formatDayLong(k, locale)}</h3>
              <ul className="space-y-3">
                {list.map((b) => (
                  <li key={b.id} className="rounded-2xl border border-borda bg-white p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-lg font-bold text-marinho">{formatTime(b.starts_at, tz, locale)}–{formatTime(b.ends_at, tz, locale)}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS[b.status].cls}`}>{STATUS[b.status].label}</span>
                      <span className="text-xs text-cinza">#{b.code}</span>
                    </div>
                    <p className="mt-1 font-medium">{b.service_name} · {b.customer_name}</p>
                    <p className="text-sm text-cinza">{b.address} · {b.phone}</p>
                    {b.details && <p className="mt-2 whitespace-pre-line rounded-xl bg-creme p-3 text-sm">{b.details}</p>}
                    <div className="mt-3 flex flex-wrap gap-2 text-sm">
                      {b.status === "pendente" && <button className="btn-primary px-3 py-1.5" onClick={() => setStatus(b, "confirmado")}>Confirmar</button>}
                      {b.status === "confirmado" && <button className="btn-line" onClick={() => setStatus(b, "concluido")}>Marcar concluído</button>}
                      {b.status !== "cancelado" && b.status !== "concluido" && (
                        <button className="btn-line" onClick={() => { if (confirm("Cancelar este pedido e liberar o horário?")) void setStatus(b, "cancelado"); }}>Cancelar</button>
                      )}
                      {b.status === "cancelado" && <button className="btn-line" onClick={() => setStatus(b, "pendente")}>Reabrir</button>}
                      <a className="btn-line" target="_blank" rel="noreferrer" href={whatsappLink(b.phone, `Oi, ${b.customer_name}! Aqui é o Fernando, da Rocca. Sobre o seu pedido ${b.code} (${b.service_name}, ${formatDayLong(k, locale)} às ${formatTime(b.starts_at, tz, locale)}): `)}>WhatsApp</a>
                      <a className="btn-line" target="_blank" rel="noreferrer" href={googleCalendarLink({ title: `${b.service_name} · ${b.customer_name}`, startIso: b.starts_at, endIso: b.ends_at, details: `${b.phone}\n${b.details}\n#${b.code}`, location: b.address })}>Google Agenda</a>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <BlockForm siteId={siteId} tz={tz} locale={locale} blocks={blocks} onChange={load} setMsg={setMsg} />

      <section className="rounded-2xl border border-borda bg-white p-5">
        <h2 className="text-2xl font-bold text-marinho">Agenda no celular</h2>
        <p className="mt-2 text-sm text-cinza">
          Assine este endereço no Google Agenda (Outras agendas → Do URL) ou no iPhone (Ajustes → Calendário → Contas → Adicionar calendário assinado).
          Os pedidos aparecem lá sozinhos. O Google pode levar algumas horas para atualizar; o painel mostra na hora. Não compartilhe este endereço.
        </p>
        {icsUrl && (
          <div className="mt-3 flex gap-2">
            <input readOnly className="input text-xs" value={icsUrl} onFocus={(e) => e.currentTarget.select()} />
            <button className="btn-line" onClick={() => { void navigator.clipboard.writeText(icsUrl); setMsg("Endereço copiado."); }}>Copiar</button>
          </div>
        )}
      </section>

      {site && (
        <section className="rounded-2xl border border-borda bg-white p-5">
          <h2 className="text-2xl font-bold text-marinho">Configuração</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="flex items-center gap-2"><input type="checkbox" checked={site.accepting} onChange={(e) => saveSite({ accepting: e.target.checked })} /> Agenda online aberta</label>
            <SiteField label="WhatsApp (com DDI e DDD, ex.: 5541999999999)" value={site.whatsapp ?? ""} onSave={(v) => saveSite({ whatsapp: v.replace(/\D/g, "") || null })} />
            <SiteField label="Agenda abre em (AAAA-MM-DD)" value={site.opens_on ?? ""} onSave={(v) => saveSite({ opens_on: v || null })} />
            <SiteField label="Minutos de deslocamento entre serviços" value={String(site.buffer_minutes)} onSave={(v) => saveSite({ buffer_minutes: Number(v) || 0 })} />
            <SiteField label="Antecedência mínima (horas)" value={String(site.min_notice_hours)} onSave={(v) => saveSite({ min_notice_hours: Number(v) || 0 })} />
          </div>
          <p className="mt-3 text-xs text-cinza">Dias e horários de trabalho, serviços e preços ficam nas tabelas work_hours e services do Supabase (veja ADMIN.md).</p>
        </section>
      )}
    </div>
  );
}

function SiteField({ label, value, onSave }: { label: string; value: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return (
    <form className="flex flex-col gap-1" onSubmit={(e) => { e.preventDefault(); onSave(v.trim()); }}>
      <span className="label">{label}</span>
      <div className="flex gap-2">
        <input className="input" value={v} onChange={(e) => setV(e.target.value)} />
        <button className="btn-line" type="submit">Salvar</button>
      </div>
    </form>
  );
}

function BlockForm({ siteId, tz, locale, blocks, onChange, setMsg }: { siteId: SiteId; tz: string; locale: string; blocks: Block[]; onChange: () => void; setMsg: (m: string) => void }) {
  const [date, setDate] = useState("");
  const [dateEnd, setDateEnd] = useState("");
  const [from, setFrom] = useState("08:00");
  const [to, setTo] = useState("18:00");
  const [reason, setReason] = useState("");

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabase.rpc("add_block", { p_site: siteId, p_day: date, p_from: from, p_to: to, p_reason: reason, p_day_end: dateEnd || null });
    setMsg(error ? "Não consegui bloquear. Confira data e horas." : "Horário bloqueado.");
    if (!error) { setReason(""); setDateEnd(""); }
    onChange();
  }
  async function remove(id: string) {
    await supabase.from("blocks").delete().eq("id", id);
    onChange();
  }

  return (
    <section className="rounded-2xl border border-borda bg-white p-5">
      <h2 className="text-2xl font-bold text-marinho">Bloquear horário</h2>
      <p className="mt-1 text-sm text-cinza">Folga, viagem ou compromisso: o site deixa de oferecer esse período.</p>
      <form onSubmit={add} className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="text-sm">Do dia<input type="date" required className="input" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="text-sm">Até o dia (opcional)<input type="date" className="input" value={dateEnd} min={date} onChange={(e) => setDateEnd(e.target.value)} /></label>
        <label className="text-sm">Motivo (opcional)<input className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></label>
        <label className="text-sm">Das<input type="time" required className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-sm">Até<input type="time" required className="input" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <button className="btn-primary self-end" type="submit">Bloquear</button>
      </form>
      {blocks.length > 0 && (
        <ul className="mt-4 space-y-2 text-sm">
          {blocks.map((k) => (
            <li key={k.id} className="flex items-center justify-between gap-3 rounded-xl bg-creme px-3 py-2">
              <span className="capitalize">{formatDayLong(dayKey(k.starts_at, tz), locale)}, {formatTime(k.starts_at, tz, locale)}–{formatTime(k.ends_at, tz, locale)} {k.reason && `· ${k.reason}`}</span>
              <button className="text-red-700 underline" onClick={() => remove(k.id)}>Remover</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
