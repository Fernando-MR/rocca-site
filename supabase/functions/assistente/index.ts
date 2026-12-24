// Chat de atendimento do site. Recebe a conversa e responde com o Google Gemini.
// Precisa do segredo GEMINI_API_KEY (Edge Functions → Secrets). Sem ele, responde 503
// e o site mostra que o assistente está fora do ar.
// Não registra o conteúdo das conversas nos logs.
import { createClient } from "npm:@supabase/supabase-js@2";
import { cleanMessages, plainText, splitService, systemPrompt, toGemini, type ServiceInfo, type SiteInfo } from "../_shared/prompt.ts";

const MODEL = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.5-flash-lite";
const PER_VISITOR_PER_DAY = 40;
const TOTAL_PER_DAY = 800;

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

async function sha(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) return json({ error: "offline" }, 503);

  let body: { site?: unknown; mode?: unknown; messages?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "body" }, 400);
  }
  const siteId = body.site === "es" ? "es" : "br";
  const mode = body.mode === "resumo" ? "resumo" : "chat";
  const messages = cleanMessages(body.messages);
  if (!messages) return json({ error: "messages" }, 400);

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "sem-ip";
  const visitor = `v:${await sha(ip + (Deno.env.get("SUPABASE_URL") ?? ""))}`;
  const [{ data: okVisitor }, { data: okTotal }] = await Promise.all([
    db.rpc("chat_hit", { p_bucket: visitor, p_limit: PER_VISITOR_PER_DAY }),
    db.rpc("chat_hit", { p_bucket: "total", p_limit: TOTAL_PER_DAY }),
  ]);
  if (okVisitor !== true || okTotal !== true) return json({ error: "limite" }, 429);

  const [{ data: site }, { data: services }] = await Promise.all([
    db.from("sites").select("id, name, opens_on").eq("id", siteId).single(),
    db.from("services").select("name, description, price_label").eq("site_id", siteId).eq("active", true).order("sort"),
  ]);
  if (!site) return json({ error: "site" }, 400);

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt(site as SiteInfo, (services ?? []) as ServiceInfo[], mode) }] },
      contents: toGemini(messages),
      generationConfig: { temperature: mode === "resumo" ? 0.1 : 0.4, maxOutputTokens: mode === "resumo" ? 220 : 520 },
    }),
  });
  if (!res.ok) {
    console.error("gemini", res.status);
    return json({ error: res.status === 429 ? "limite" : "ia" }, res.status === 429 ? 429 : 502);
  }
  const out = await res.json();
  const text = plainText(
    (out?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join(""),
  );
  if (!text) return json({ error: "vazio" }, 502);
  if (mode === "resumo") return json({ summary: text.slice(0, 1400) });
  const { text: reply, service } = splitService(text, ((services ?? []) as ServiceInfo[]).map((s) => s.name));
  if (!reply) return json({ error: "vazio" }, 502);
  return json({ reply: reply.slice(0, 2000), service });
});
