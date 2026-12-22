import { T } from "@/site";

// Preço da visita técnica: riscado durante a promoção (T.visitPromo), normal fora dela.
export function VisitPrice({ compact = false }: { compact?: boolean }) {
  const p = T.visitPromo;
  if (!p) return <>R$ 90</>;
  return (
    <>
      <s className="font-normal text-cinza" aria-label={`de ${p.old}`}>{p.old}</s>{" "}
      <strong className="text-laranja-escuro" aria-label={`por ${p.now}`}>{p.now}</strong>
      {!compact && (
        <span className="ml-1 inline-block rounded-full bg-laranja/20 px-2 py-0.5 align-middle text-xs font-semibold text-marinho">{p.label}</span>
      )}
    </>
  );
}

// Troca "{visita}" (textos do site) e "Visita técnica R$ 90" (serviços do banco) pelo preço da visita.
export function PromoText({ text, compact = false }: { text: string; compact?: boolean }) {
  const parts = text.split(/(\{visita\}|Visita técnica R\$ 90)/);
  return (
    <>
      {parts.map((s, i) =>
        s === "{visita}" ? (
          <VisitPrice key={i} compact={compact} />
        ) : s === "Visita técnica R$ 90" ? (
          <span key={i}>Visita técnica <VisitPrice compact={compact} /></span>
        ) : (
          s
        ),
      )}
    </>
  );
}

export function hasVisitPromo(text: string) {
  return !!T.visitPromo && /\{visita\}|Visita técnica R\$ 90/.test(text);
}

// Aviso de pagamento em destaque.
export function PaymentNotice({ dark = false }: { dark?: boolean }) {
  if (!T.payment) return null;
  return (
    <p
      className={
        dark
          ? "mt-6 max-w-xl rounded-2xl border border-laranja/60 bg-laranja/15 px-4 py-3 text-sm text-white"
          : "mt-5 max-w-3xl rounded-2xl border border-laranja/60 bg-laranja/10 px-4 py-3 text-sm text-marinho"
      }
    >
      <strong>{T.payment.title}</strong> {T.payment.text}
    </p>
  );
}
