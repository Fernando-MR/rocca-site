import { useCallback, useEffect, useMemo, useState } from "react";
import { SITE_ID, T } from "@/site";
import { backendReady, supabase, type Service, type SitePublic, type Slot } from "@/lib/supabase";
import { addDays, formatDayLong, formatDayShort, formatTime, formatWhen, googleCalendarLink, groupByDay, todayKey, whatsappLink } from "@/lib/time";
import { durationLabel } from "./Services";
import { PromoText } from "./Promo";

type Done = { code: string; starts_at: string; ends_at: string; service: string; name: string };
type BookError = keyof typeof T.booking.errors;

const WINDOW_DAYS = 21;

export function Booking(props: {
  site: SitePublic | null;
  services: Service[];
  serviceId: string | null;
  onServiceChange: (id: string) => void;
  prefill: string;
}) {
  const { site, services, serviceId, onServiceChange, prefill } = props;
  const tz = site?.timezone ?? (SITE_ID === "es" ? "Europe/Madrid" : "America/Sao_Paulo");
  const [days, setDays] = useState(WINDOW_DAYS);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [details, setDetails] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<BookError | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  useEffect(() => { if (prefill) setDetails(prefill); }, [prefill]);

  const service = services.find((s) => s.id === serviceId) ?? null;
  // "Outro serviço": a descrição vira o campo principal e é obrigatória.
  const isOther = service?.code === "outro";
  const [picking, setPicking] = useState(false);
  const start = useMemo(() => {
    const today = todayKey(tz);
    return site?.opens_on && site.opens_on > today ? site.opens_on : today;
  }, [site, tz]);

  const load = useCallback(async () => {
    if (!serviceId || !backendReady || !site?.accepting) return;
    setSlots(null);
    const { data, error: e } = await supabase.rpc("available_slots", {
      p_site: SITE_ID, p_service: serviceId, p_from: start, p_to: addDays(start, days - 1),
    });
    if (e) { setSlots([]); setError("rede"); return; }
    setSlots((data as Slot[]) ?? []);
  }, [serviceId, site, start, days]);

  useEffect(() => { setDay(null); setSlot(null); void load(); }, [load]);

  const byDay = useMemo(() => groupByDay(slots ?? [], tz), [slots, tz]);
  const dayKeys = [...byDay.keys()];
  const canLoadMore = site ? days < site.max_days_ahead : false;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!service || !slot) return;
    if (isOther && details.trim().length < 5) { setError("descricao"); return; }
    if (!accepted) { setError("aceite"); return; }
    setSending(true);
    setError(null);
    const { data, error: rpcError } = await supabase.rpc("book_slot", {
      p_site: SITE_ID, p_service: service.id, p_starts_at: slot.starts_at,
      p_name: name, p_phone: phone, p_address: address, p_details: details,
    });
    setSending(false);
    if (rpcError || !data) { setError("rede"); return; }
    const r = data as { ok: boolean; error?: BookError; code?: string; starts_at?: string; ends_at?: string; service?: string };
    if (!r.ok) {
      setError(r.error ?? "rede");
      if (r.error === "ocupado") { setSlot(null); void load(); }
      return;
    }
    setDone({ code: r.code!, starts_at: r.starts_at!, ends_at: r.ends_at!, service: r.service!, name: name.trim() });
  }

  function reset() {
    setDone(null); setSlot(null); setDay(null); setDetails(""); setAccepted(false); void load();
  }

  return (
    <section id="agendar" className="mx-auto max-w-4xl px-4 py-16">
      <p className="eyebrow">{T.booking.eyebrow}</p>
      <h2 className="mt-2 text-3xl font-bold text-marinho md:text-4xl">{T.booking.title}</h2>
      <p className="mt-3 text-cinza">{T.booking.intro}</p>
      {site?.opens_on && site.opens_on > todayKey(tz) && (
        <p className="mt-3 inline-block rounded-xl bg-laranja/15 px-3 py-1.5 text-sm font-medium text-marinho">
          {T.booking.opensOn(formatDayLong(site.opens_on, T.locale))}
        </p>
      )}

      <div className="mt-8 rounded-3xl border border-borda bg-white p-5 shadow-sm md:p-8">
        {done ? (
          <DoneView done={done} site={site} tz={tz} address={address} onAnother={reset} />
        ) : !backendReady || (site && !site.accepting) ? (
          <p className="text-cinza">{T.booking.closed}</p>
        ) : (
          <>
            <Step title={T.booking.stepService}>
              {service && !picking ? (
                <div className="flex items-start gap-3 rounded-2xl border-2 border-laranja bg-laranja/10 p-4">
                  <div className="flex-1">
                    <p className="font-bold text-marinho">{service.name}</p>
                    <p className="mt-0.5 text-sm text-cinza"><PromoText text={service.price_label} compact /> · {durationLabel(service.duration_minutes, T.locale)}</p>
                  </div>
                  <button type="button" className="shrink-0 text-sm font-medium text-marinho underline" onClick={() => setPicking(true)}>
                    {T.booking.changeService}
                  </button>
                </div>
              ) : (
                <div role="radiogroup" aria-label={T.booking.stepService} className="max-h-[26rem] space-y-2 overflow-y-auto pr-1">
                  {services.map((s) => {
                    const on = s.id === serviceId;
                    return (
                      <button key={s.id} type="button" role="radio" aria-checked={on}
                        onClick={() => { onServiceChange(s.id); setPicking(false); }}
                        className={`block w-full rounded-xl border px-4 py-3 text-left transition ${on ? "border-laranja bg-laranja/10" : "border-borda hover:border-laranja"}`}>
                        <span className="block font-bold text-marinho">{s.name}</span>
                        <span className="mt-0.5 block text-sm text-cinza"><PromoText text={s.price_label} compact /> · {durationLabel(s.duration_minutes, T.locale)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
              {isOther && !picking && (
                <div className="mt-4">
                  <label className="label" htmlFor="b-other">{T.booking.otherLabel}</label>
                  <textarea id="b-other" className="input min-h-28" maxLength={1500} placeholder={T.booking.otherPlaceholder} value={details} onChange={(e) => setDetails(e.target.value)} />
                </div>
              )}
            </Step>

            {service && !picking && (
              <Step title={T.booking.stepDay}>
                {slots === null ? (
                  <p className="text-sm text-cinza">{T.booking.loading}</p>
                ) : dayKeys.length === 0 ? (
                  <p className="text-sm text-cinza">{T.booking.noSlots}</p>
                ) : (
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {dayKeys.map((k) => {
                      const f = formatDayShort(k, T.locale);
                      const on = k === day;
                      return (
                        <button key={k} type="button" aria-pressed={on} onClick={() => { setDay(k); setSlot(null); }}
                          className={`min-w-[72px] rounded-xl border px-3 py-2 text-center text-sm transition ${on ? "border-marinho bg-marinho text-white" : "border-borda hover:border-marinho/40"}`}>
                          <span className="block capitalize">{f.weekday}</span>
                          <span className="block font-semibold">{f.day}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {slots !== null && canLoadMore && (
                  <button type="button" className="mt-2 text-sm text-marinho underline" onClick={() => setDays((d) => Math.min(d + WINDOW_DAYS, site!.max_days_ahead))}>
                    {SITE_ID === "br" ? "Ver mais dias" : "Ver más días"}
                  </button>
                )}
              </Step>
            )}

            {service && !picking && day && (
              <Step title={T.booking.stepTime}>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {(byDay.get(day) ?? []).map((s) => {
                    const on = slot?.starts_at === s.starts_at;
                    return (
                      <button key={s.starts_at} type="button" aria-pressed={on} onClick={() => setSlot(s)}
                        className={`rounded-xl border px-2 py-2 text-sm font-medium transition ${on ? "border-laranja bg-laranja text-marinho" : "border-borda hover:border-laranja"}`}>
                        {formatTime(s.starts_at, tz, T.locale)}
                      </button>
                    );
                  })}
                </div>
              </Step>
            )}

            {service && !picking && slot && (
              <Step title={T.booking.stepData}>
                <p className="mb-4 rounded-xl bg-creme px-4 py-3 text-sm">
                  <strong>{service.name}</strong> · {formatWhen(slot.starts_at, tz, T.locale)}–{formatTime(slot.ends_at, tz, T.locale)}
                </p>
                <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="b-name">{T.booking.name}</label>
                    <input id="b-name" className="input" required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div>
                    <label className="label" htmlFor="b-phone">{T.booking.phone}</label>
                    <input id="b-phone" className="input" required inputMode="tel" autoComplete="tel" maxLength={25} placeholder={T.booking.phonePlaceholder} value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label" htmlFor="b-addr">{T.booking.address}</label>
                    <input id="b-addr" className="input" required minLength={3} maxLength={160} autoComplete="street-address" placeholder={T.booking.addressPlaceholder} value={address} onChange={(e) => setAddress(e.target.value)} />
                  </div>
                  {!isOther && <div className="sm:col-span-2">
                    <label className="label" htmlFor="b-det">{T.booking.details}</label>
                    <textarea id="b-det" className="input min-h-24" maxLength={1500} placeholder={T.booking.detailsPlaceholder} value={details} onChange={(e) => setDetails(e.target.value)} />
                  </div>}
                  <div className="rounded-2xl border border-laranja/50 bg-laranja/10 p-4 text-sm sm:col-span-2">
                    <p>{T.booking.feeTitle && <strong>{T.booking.feeTitle} </strong>}{T.booking.feeText}</p>
                    <label className="mt-3 flex items-start gap-2">
                      <input type="checkbox" className="mt-1 size-4 accent-laranja" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
                      <span>{T.booking.accept}</span>
                    </label>
                  </div>
                  {error && <p role="alert" className="text-sm font-medium text-red-700 sm:col-span-2">{T.booking.errors[error]}</p>}
                  <button type="submit" className="btn-primary sm:col-span-2" disabled={sending}>
                    {sending ? T.booking.sending : T.booking.submit}
                  </button>
                </form>
              </Step>
            )}
            {error && !slot && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{T.booking.errors[error]}</p>}
          </>
        )}
      </div>
    </section>
  );
}

function Step({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-borda py-5 first:pt-0 last:border-0 last:pb-0">
      <h3 className="mb-3 font-bold text-marinho">{title}</h3>
      {children}
    </div>
  );
}

function DoneView({ done, site, tz, address, onAnother }: { done: Done; site: SitePublic | null; tz: string; address: string; onAnother: () => void }) {
  const when = formatWhen(done.starts_at, tz, T.locale);
  const msg = T.booking.done.whatsappMessage({ code: done.code, when, service: done.service, name: done.name });
  return (
    <div className="text-center">
      <h3 className="text-2xl font-bold text-marinho">{T.booking.done.title}</h3>
      <p className="mt-2 text-cinza">{T.booking.done.text(when)}</p>
      <p className="mt-4 text-sm text-cinza">{T.booking.done.code}</p>
      <p className="font-display text-3xl font-bold tracking-widest text-marinho">{done.code}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {site?.whatsapp && (
          <a className="btn-primary" href={whatsappLink(site.whatsapp, msg)} target="_blank" rel="noreferrer">{T.booking.done.whatsapp}</a>
        )}
        <a className="btn-line" target="_blank" rel="noreferrer" href={googleCalendarLink({
          title: `${T.brand.first} ${T.brand.second}: ${done.service}`, startIso: done.starts_at, endIso: done.ends_at,
          details: `${T.booking.done.code}: ${done.code}`, location: address,
        })}>{T.booking.done.calendar}</a>
        <button type="button" className="btn-line" onClick={onAnother}>{T.booking.done.another}</button>
      </div>
    </div>
  );
}
