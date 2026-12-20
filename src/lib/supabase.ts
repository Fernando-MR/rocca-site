import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { demoClient } from "./demo";

// Endereço e chave PÚBLICA do projeto Supabase (podem ficar no navegador).
// Nunca coloque a service role key aqui nem em nenhum arquivo do site.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? "";
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "";

export const DEMO = import.meta.env.VITE_DEMO === "1";
export const backendReady = DEMO || Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

export const supabase: SupabaseClient = DEMO
  ? (demoClient as unknown as SupabaseClient)
  : createClient(SUPABASE_URL || "http://localhost:54321", SUPABASE_PUBLISHABLE_KEY || "public-key", {
      auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });

export type Service = {
  id: string;
  code: string;
  name: string;
  description: string;
  price_label: string;
  duration_minutes: number;
  sort: number;
  active: boolean;
};

export type SitePublic = {
  id: string;
  name: string;
  timezone: string;
  opens_on: string | null;
  whatsapp: string | null;
  accepting: boolean;
  max_days_ahead: number;
};

export type Slot = { starts_at: string; ends_at: string };

export type Booking = {
  id: string;
  code: string;
  site_id: string;
  service_name: string;
  starts_at: string;
  ends_at: string;
  busy_until: string;
  customer_name: string;
  phone: string;
  address: string;
  details: string;
  status: "pendente" | "confirmado" | "concluido" | "cancelado";
  admin_note: string;
  created_at: string;
};

export type Block = { id: string; site_id: string; starts_at: string; ends_at: string; reason: string };
