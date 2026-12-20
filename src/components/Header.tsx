import { Link } from "react-router-dom";
import { T } from "@/site";
import { Bolt } from "./icons";

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-marinho/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold text-white">
          <span className="grid size-9 place-items-center rounded-lg bg-laranja text-marinho">
            <Bolt className="size-5" />
          </span>
          {T.brand.first} <span className="text-laranja">{T.brand.second}</span>
        </Link>
        <nav className="hidden gap-6 text-sm text-white/85 md:flex" aria-label="Menu">
          <a href={`${import.meta.env.BASE_URL}#servicos`} className="hover:text-white">{T.nav.services}</a>
          <a href={`${import.meta.env.BASE_URL}#assistente`} className="hover:text-white">{T.nav.assistant}</a>
          <a href={`${import.meta.env.BASE_URL}#agendar`} className="hover:text-white">{T.nav.book}</a>
        </nav>
        <a href={`${import.meta.env.BASE_URL}#agendar`} className="btn-primary px-4 py-2 text-sm">{T.nav.book}</a>
      </div>
    </header>
  );
}
