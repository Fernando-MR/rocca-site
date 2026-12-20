// Feed da agenda (.ics) para assinar no Google Agenda ou no iPhone.
// Endereço: /functions/v1/agenda?site=br&token=<token da tabela site_secrets>
// Mostra pedidos pendentes e confirmados dos últimos 30 dias em diante, e os bloqueios.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (c) => `\\${c}`);
// Linhas de no máximo 75 caracteres, como pede o formato iCalendar.
const fold = (line: string) => line.match(/.{1,73}/gu)?.join("\r\n ") ?? line;

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const site = url.searchParams.get("site") === "es" ? "es" : "br";
  const token = url.searchParams.get("token") ?? "";
  if (token.length < 32) return new Response("not found", { status: 404 });

  const { data: secret } = await db.from("site_secrets").select("ics_token").eq("site_id", site).single();
  if (!secret || secret.ics_token !== token) return new Response("not found", { status: 404 });

  const since = new Date(Date.now() - 30 * 86400000).toISOString();
  const [{ data: bookings }, { data: blocks }, { data: s }] = await Promise.all([
    db.from("bookings").select("id, code, service_name, starts_at, ends_at, customer_name, phone, address, details, status")
      .eq("site_id", site).in("status", ["pendente", "confirmado", "concluido"]).gte("starts_at", since).order("starts_at"),
    db.from("blocks").select("id, starts_at, ends_at, reason").eq("site_id", site).gte("ends_at", since),
    db.from("sites").select("name").eq("id", site).single(),
  ]);

  const now = stamp(new Date().toISOString());
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rocca//Agenda//PT", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(`${s?.name ?? "Rocca"} · pedidos`)}`, "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H"];
  for (const b of bookings ?? []) {
    const tag = b.status === "pendente" ? "[A CONFIRMAR] " : "";
    lines.push("BEGIN:VEVENT", `UID:${b.id}@rocca`, `DTSTAMP:${now}`, `DTSTART:${stamp(b.starts_at)}`, `DTEND:${stamp(b.ends_at)}`,
      `SUMMARY:${esc(`${tag}${b.service_name} · ${b.customer_name}`)}`,
      `LOCATION:${esc(b.address)}`,
      `DESCRIPTION:${esc(`${b.phone}\n${b.details}\n#${b.code}`)}`,
      `STATUS:${b.status === "pendente" ? "TENTATIVE" : "CONFIRMED"}`, "END:VEVENT");
  }
  for (const k of blocks ?? []) {
    lines.push("BEGIN:VEVENT", `UID:${k.id}@rocca-bloqueio`, `DTSTAMP:${now}`, `DTSTART:${stamp(k.starts_at)}`, `DTEND:${stamp(k.ends_at)}`,
      `SUMMARY:${esc(`Bloqueado${k.reason ? ` · ${k.reason}` : ""}`)}`, "TRANSP:OPAQUE", "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return new Response(lines.map(fold).join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-store" },
  });
});
