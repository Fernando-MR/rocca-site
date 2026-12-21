import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

// VITE_SITE escolhe qual site sai no build: "br" (Rocca Reparos) ou "es" (Rocca Energía).
const HTML = {
  br: {
    lang: "pt-BR",
    title: "Rocca Reparos · Eletricista, reparos e manutenção em Piraquara, Pinhais e Curitiba",
    description: "Elétrica, painéis solares, ar-condicionado, pintura, jardinagem e pequenas obras com hora marcada. Agende online.",
  },
  es: {
    lang: "es",
    title: "Rocca Energía · El Electricista Aragonés · Zaragoza",
    description: "Soluciones eléctricas seguras en Zaragoza y Aragón. Pide tu visita online.",
  },
} as const;

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const site = (env.VITE_SITE ?? process.env.VITE_SITE ?? "br") === "es" ? "es" : "br";
  process.env.VITE_SITE = site;
  process.env.VITE_HTML_LANG = HTML[site].lang;
  process.env.VITE_HTML_TITLE = HTML[site].title;
  process.env.VITE_HTML_DESCRIPTION = HTML[site].description;
  return {
    base: process.env.BASE_PATH ?? "/",
    plugins: [react(), tailwindcss()],
    resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
    test: { environment: "jsdom" },
  };
});
