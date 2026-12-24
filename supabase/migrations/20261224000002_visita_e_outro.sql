-- 24/12/2026, pedido do Fernando: a visita técnica sozinha e a opção "Outro" na lista do agendamento.
-- "Visita técnica R$ 90" no price_label aparece no site com o R$ 120 riscado enquanto a promoção existir.
insert into public.services (site_id, code, name, description, price_label, duration_minutes, sort) values
  ('br', 'visita-tecnica', 'Visita técnica', 'Vou até você, avalio o problema ou o serviço que você quer fazer e faço uma vistoria de segurança da instalação. Depois passo o orçamento.', 'Visita técnica R$ 90, descontada se fechar o serviço', 60, 80),
  ('br', 'outro', 'Outro serviço (descrever)', 'Não achou o que precisa? Descreva o serviço no pedido e eu confirmo pelo WhatsApp se consigo fazer e o valor estimado.', 'Valor estimado depois que eu entender o pedido', 60, 998)
on conflict (site_id, code) do nothing;
