import { useState } from "react";
import { T } from "@/site";
import { Check, Pin, Shield, Bolt } from "./icons";
import { PaymentNotice } from "./Promo";
import { whatsappLink } from "@/lib/time";

export function Hero({ whatsapp }: { whatsapp: string | null }) {
  const [photoOk, setPhotoOk] = useState(true);
  return (
    <section className="relative overflow-hidden bg-marinho text-white">
      <div className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-laranja/20 blur-3xl" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
        <div>
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-laranja/40 px-3 py-1 text-sm text-laranja">
            <Pin className="size-4" /> {T.area}
          </p>
          <h1 className="text-4xl font-bold md:text-6xl">
            {T.hero.title} <span className="block text-laranja">{T.hero.highlight}</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/80">{T.hero.subtitle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#agendar" className="btn-primary">{T.hero.ctaBook}</a>
            <a href="#assistente" className="btn-ghost">{T.hero.ctaChat}</a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
            {T.hero.badges.map((b) => (
              <li key={b} className="flex items-center gap-2"><Check className="size-4 text-laranja" />{b}</li>
            ))}
          </ul>
          {T.urgent && whatsapp && (
            <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-red-400/60 bg-red-600/15 p-4 sm:flex-row sm:items-center">
              <p className="flex-1 text-sm text-white/90"><strong className="text-white">{T.urgent.title}</strong> {T.urgent.text}</p>
              <a href={whatsappLink(whatsapp, T.urgent.message)} target="_blank" rel="noreferrer" className="shrink-0 rounded-xl bg-red-600 px-4 py-3 text-center font-semibold text-white hover:bg-red-700">
                {T.urgent.button}
              </a>
            </div>
          )}
          <PaymentNotice dark />
        </div>
        <div className="relative mx-auto w-full max-w-sm">
          <div className="aspect-square overflow-hidden rounded-3xl border-2 border-laranja/60 bg-marinho-2 shadow-[0_0_60px_rgba(245,158,11,0.25)]">
            {photoOk ? (
              // Foto em public/fernando.webp (e .jpg de reserva). Sem ela, aparece o símbolo da marca.
              <picture>
                <source srcSet={`${import.meta.env.BASE_URL}fernando.webp`} type="image/webp" />
                <img src={`${import.meta.env.BASE_URL}fernando.jpg`} alt={`${T.owner}, ${T.brand.first}`} width={800} height={800} fetchPriority="high" className="size-full object-cover" onError={() => setPhotoOk(false)} />
              </picture>
            ) : (
              <div className="grid size-full place-items-center">
                <Bolt className="size-32 text-laranja" />
              </div>
            )}
          </div>
          <p className="absolute -bottom-4 left-6 flex items-center gap-2 rounded-xl bg-white px-4 py-2 font-semibold text-marinho shadow-lg">
            <Shield className="size-5 text-laranja-escuro" /> {T.hero.photoCaption}
          </p>
        </div>
      </div>
    </section>
  );
}
