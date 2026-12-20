# Rocca: site de pedidos e agenda

Um código, dois sites: `VITE_SITE=br` (Rocca Reparos, Piraquara e região, abre em 18/01/2027) e `VITE_SITE=es` (Rocca Energía, Zaragoza, pronto mas fechado).
Um banco só no Supabase, separado pela coluna `site_id`.

## O que tem
- Página com serviços e preços, assistente com IA (Gemini Flash-Lite) e agendamento por horário livre.
- Agenda sem conflito: o banco recusa dois pedidos no mesmo horário (regra `bookings_no_overlap`), com 30 min de folga para deslocamento.
- Painel em `/painel` (login por link no e-mail): pedidos por dia, confirmar, concluir, cancelar, bloquear dias e horários, abrir e fechar a agenda.
- Link de agenda (ICS) para assinar no Google Agenda ou no iPhone; cada pedido também tem o botão "Google Agenda".
- Depois de agendar, o cliente toca em "Avisar no WhatsApp" e a mensagem chega pronta para você.

## Como está montado
- Banco: projeto Supabase "Rocca Site" (org Rocca, São Paulo), tabelas e funções já criadas.
- Funções do servidor `assistente` (chat) e `agenda` (link ICS) já publicadas.
- Site: GitHub Pages, publicado a cada push em `main`. Tarefa a cada 3 dias mantém o banco acordado.

## Passos que só você faz
1. Chave do Gemini: Google AI Studio > Get API key. Depois, no Supabase: Edge Functions > Secrets > `GEMINI_API_KEY`.
2. No Supabase: Authentication > URL Configuration > Site URL = `https://fernando-mr.github.io/rocca-site/`, e adicionar `https://fernando-mr.github.io/rocca-site/**` em Redirect URLs.
3. Abrir `/painel`, pedir o link com seu e-mail e entrar uma vez. Depois disso o Claude te coloca como administrador:
   `insert into admins (user_id) select id from auth.users where email = 'SEU_EMAIL';`
4. No painel > Configuração: seu WhatsApp (só números, com 55).
5. Foto opcional: `public/fernando.jpg`.

## Testar sem banco
`VITE_DEMO=1 npm run dev` mostra o site com dados de exemplo.

## Comandos
`npm test` · `npm run build` · `VITE_SITE=es npm run build`
