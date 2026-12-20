import { Link } from "react-router-dom";
import { T } from "@/site";
import { whatsappLink } from "@/lib/time";

export function Footer({ whatsapp }: { whatsapp: string | null }) {
  return (
    <footer className="bg-marinho py-8 text-sm text-white/70">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4">
        <p>{T.footer}</p>
        <div className="flex flex-wrap gap-5">
          {whatsapp && <a className="hover:text-white" href={whatsappLink(whatsapp, "")} target="_blank" rel="noreferrer">WhatsApp</a>}
          <a className="hover:text-white" href="https://instagram.com/rocca.energia" target="_blank" rel="noreferrer">@rocca.energia</a>
          <Link className="hover:text-white" to="/privacidade">{T.privacy.link}</Link>
        </div>
      </div>
    </footer>
  );
}
