import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SITE_ID, T } from "@/site";
import { backendReady, supabase, type Service, type SitePublic } from "@/lib/supabase";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Services } from "@/components/Services";
import { Assistant } from "@/components/Assistant";
import { Gallery } from "@/components/Gallery";
import { Booking } from "@/components/Booking";
import { Footer } from "@/components/Footer";

export function Home() {
  const [site, setSite] = useState<SitePublic | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [prefill, setPrefill] = useState("");

  useEffect(() => {
    if (!backendReady) return;
    void supabase.rpc("site_public", { p_site: SITE_ID }).then(({ data }) => setSite((data as SitePublic) ?? null));
    void supabase
      .from("services")
      .select("id, code, name, description, price_label, duration_minutes, sort, active")
      .eq("site_id", SITE_ID)
      .eq("active", true)
      .order("sort")
      .then(({ data }) => setServices((data as Service[]) ?? []));
  }, []);

  function pick(id: string) {
    setServiceId(id);
    document.getElementById("agendar")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <>
      <Header />
      <main id="main-content">
        <Hero whatsapp={site?.whatsapp ?? null} />
        <Services services={services} onPick={pick} />
        <Gallery />
        <Assistant services={services} whatsapp={site?.whatsapp ?? null} onSummary={setPrefill} onPick={pick} />
        <Booking site={site} services={services} serviceId={serviceId} onServiceChange={setServiceId} prefill={prefill} />
      </main>
      <Footer whatsapp={site?.whatsapp ?? null} />
    </>
  );
}

export function Privacy() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-2xl px-4 py-16">
        <h1 className="text-3xl font-bold text-marinho">{T.privacy.title}</h1>
        {T.privacy.paragraphs.map((p) => <p key={p} className="mt-4 text-cinza">{p}</p>)}
        <Link to="/" className="btn-line mt-8">←</Link>
      </main>
    </>
  );
}
