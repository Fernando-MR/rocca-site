import { T } from "@/site";
import type { Service } from "@/lib/supabase";
import { Clock, Tool } from "./icons";
import { PaymentNotice, PromoText, hasVisitPromo } from "./Promo";

export function durationLabel(min: number, locale: string) {
  const pt = locale.startsWith("pt");
  if (min >= 480) return pt ? "dia inteiro" : "jornada completa";
  if (min < 60) return `${min} min`;
  const h = min / 60;
  return Number.isInteger(h) ? `${h} h` : `${Math.floor(h)} h ${min % 60} min`;
}

export function Services({ services, onPick }: { services: Service[]; onPick: (id: string) => void }) {
  return (
    <section id="servicos" className="mx-auto max-w-6xl px-4 py-16">
      <p className="eyebrow">{T.servicesSection.eyebrow}</p>
      <h2 className="mt-2 text-3xl font-bold text-marinho md:text-4xl">{T.servicesSection.title}</h2>
      <p className="mt-3 max-w-2xl text-cinza"><PromoText text={T.servicesSection.intro} /></p>
      <PaymentNotice />
      {T.estimateNote && <p className="mt-3 max-w-2xl text-sm text-cinza">{T.estimateNote}</p>}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {services.map((s) => (
          <article key={s.id} className="flex flex-col rounded-2xl border border-borda bg-white p-5 shadow-sm">
            <span className="mb-3 grid size-10 place-items-center rounded-xl bg-laranja/15 text-laranja-escuro">
              <Tool className="size-5" />
            </span>
            <h3 className="text-lg font-bold text-marinho">{s.name}</h3>
            <p className="mt-1 flex-1 text-sm text-cinza">{s.description}</p>
            {hasVisitPromo(s.price_label) && T.visitPromo && (
              <p className="mt-3 w-fit rounded-full bg-laranja/20 px-2 py-0.5 text-xs font-semibold text-marinho">{T.visitPromo.label}</p>
            )}
            <p className="mt-3 text-sm font-semibold text-marinho"><PromoText text={s.price_label} compact /></p>
            <p className="mt-1 flex items-center gap-1 text-xs text-cinza">
              <Clock className="size-3.5" /> {durationLabel(s.duration_minutes, T.locale)}
            </p>
            <button type="button" className="btn-line mt-4 text-sm" onClick={() => onPick(s.id)}>
              {T.nav.book}
            </button>
          </article>
        ))}
      </div>

      {T.priceTable && (
        <div className="mt-12 grid gap-8 md:grid-cols-[1.4fr_1fr]">
          <div className="overflow-hidden rounded-2xl border border-borda bg-white">
            <h3 className="border-b border-borda px-5 py-3 font-bold text-marinho">{T.priceTable.title}</h3>
            <table className="w-full text-sm">
              <tbody>
                {T.priceTable.rows.map(([a, b]) => (
                  <tr key={a} className="border-b border-borda last:border-0">
                    <td className="px-5 py-2">{a}</td>
                    <td className="px-5 py-2 text-right font-medium text-marinho"><PromoText text={b} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-3">
            <ul className="space-y-2 text-sm text-cinza">
              {T.priceTable.notes.map((n) => <li key={n}>• {n}</li>)}
              <li>• {T.currencyNote}</li>
            </ul>
            {T.offer && <p className="rounded-2xl bg-laranja/15 p-4 text-sm font-medium text-marinho">{T.offer}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
